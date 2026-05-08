import { useQuery } from '@tanstack/react-query';
import type { ApiClient } from 'jellyfin-apiclient';

import { useApi } from 'hooks/useApi';

type JsonRecord = Record<string, unknown>;

interface PluginErrorPayload {
    error?: string;
    Error?: string;
    message?: string;
    Message?: string;
}

interface PluginErrorLike {
    responseJSON?: PluginErrorPayload;
    response?: PluginErrorPayload;
    jqXHR?: {
        responseJSON?: PluginErrorPayload;
        responseText?: string;
        status?: number;
        statusText?: string;
    };
    xhr?: {
        responseJSON?: PluginErrorPayload;
        responseText?: string;
        status?: number;
        statusText?: string;
    };
    responseText?: string;
    error?: string;
    message?: string;
    status?: number;
    statusText?: string;
}

export interface TorrentSearchResult {
    name: string;
    source?: string;
    size?: string;
    seeders?: string;
    leechers?: string;
    magnetLink?: string;
    url?: string;
}

export interface TorrentSearchResponse {
    query: string;
    source?: string;
    page: number;
    returnedCount: number;
    hasPreviousPage: boolean;
    hasNextPage: boolean;
    results: TorrentSearchResult[];
}

const isRecord = (value: unknown): value is JsonRecord => (
    typeof value === 'object' && value !== null && !Array.isArray(value)
);

const readPayloadMessage = (payload?: PluginErrorPayload | null) => (
    payload?.error ?? payload?.Error ?? payload?.message ?? payload?.Message
);

const readString = (source: JsonRecord, ...keys: string[]) => {
    for (const key of keys) {
        const value = source[key];

        if (typeof value === 'string') {
            return value;
        }

        if (typeof value === 'number' || typeof value === 'boolean') {
            return String(value);
        }
    }

    return undefined;
};

const readBoolean = (source: JsonRecord, ...keys: string[]) => {
    for (const key of keys) {
        const value = source[key];

        if (typeof value === 'boolean') {
            return value;
        }

        if (typeof value === 'string') {
            const normalized = value.trim().toLowerCase();
            if (normalized === 'true') {
                return true;
            }

            if (normalized === 'false') {
                return false;
            }
        }
    }

    return undefined;
};

const readInteger = (source: JsonRecord, ...keys: string[]) => {
    const rawValue = readString(source, ...keys);
    if (rawValue === undefined) {
        return undefined;
    }

    const parsedValue = Number.parseInt(rawValue, 10);
    return Number.isNaN(parsedValue) ? undefined : parsedValue;
};

const getResultArray = (payload: unknown) => {
    if (Array.isArray(payload)) {
        return payload.filter(isRecord);
    }

    if (!isRecord(payload)) {
        return [];
    }

    const nestedResults = payload.results ?? payload.Results;
    return Array.isArray(nestedResults) ? nestedResults.filter(isRecord) : [];
};

const normalizeTorrentSearchResponse = (payload: unknown): TorrentSearchResponse => {
    const response = isRecord(payload) ? payload : {};
    const fallbackSource = readString(response, 'source', 'Source');
    const results = getResultArray(payload).map(result => ({
        name: readString(result, 'name', 'Name', 'title', 'Title') ?? 'Unknown',
        source: readString(result, 'source', 'Source') ?? fallbackSource,
        size: readString(result, 'size', 'Size'),
        seeders: readString(result, 'seeders', 'Seeders'),
        leechers: readString(result, 'leechers', 'Leechers'),
        magnetLink: readString(result, 'magnet', 'Magnet', 'torrent', 'Torrent'),
        url: readString(result, 'url', 'Url')
    }));

    return {
        query: readString(response, 'query', 'Query') ?? '',
        source: fallbackSource,
        page: readInteger(response, 'page', 'Page') ?? 1,
        returnedCount: readInteger(response, 'returnedCount', 'ReturnedCount') ?? results.length,
        hasPreviousPage: readBoolean(response, 'hasPreviousPage', 'HasPreviousPage') ?? false,
        hasNextPage: readBoolean(response, 'hasNextPage', 'HasNextPage') ?? false,
        results
    };
};

const fetchTorrentSearch = async (apiClient: ApiClient, searchTerm: string) => {
    const response = await apiClient.getJSON(
        apiClient.getUrl('MyJellyfinPlugin/Search', {
            q: searchTerm,
            page: 1
        })
    );

    return normalizeTorrentSearchResponse(response);
};

export const getTorrentLink = (result: TorrentSearchResult) => {
    const magnetLink = result.magnetLink?.trim();
    return magnetLink ? magnetLink : undefined;
};

export const addTorrentToClient = async (apiClient: ApiClient, magnetLink: string) => {
    const trimmedMagnetLink = magnetLink.trim();

    if (!trimmedMagnetLink) {
        throw new Error('No magnet or torrent URL available for this result.');
    }

    await apiClient.ajax({
        type: 'POST',
        url: apiClient.getUrl('MyJellyfinPlugin/Torrents/Add'),
        data: JSON.stringify({
            magnetLink: trimmedMagnetLink
        }),
        contentType: 'application/json'
    });
};

export const getPluginErrorMessage = (error: unknown) => {
    if (!error) {
        return 'Unknown error';
    }

    if (typeof error === 'string') {
        return error;
    }

    const errorLike = error as PluginErrorLike;
    const payloadError = readPayloadMessage(errorLike.responseJSON)
        ?? readPayloadMessage(errorLike.response)
        ?? readPayloadMessage(errorLike.jqXHR?.responseJSON)
        ?? readPayloadMessage(errorLike.xhr?.responseJSON);

    if (payloadError) {
        return payloadError;
    }

    const responseText = errorLike.responseText
        ?? errorLike.jqXHR?.responseText
        ?? errorLike.xhr?.responseText;

    if (typeof responseText === 'string' && responseText.length > 0) {
        try {
            const parsedPayload = JSON.parse(responseText) as PluginErrorPayload;
            const parsedMessage = readPayloadMessage(parsedPayload);

            if (parsedMessage) {
                return parsedMessage;
            }
        } catch {
            return responseText;
        }
    }

    if (errorLike.error) {
        return errorLike.error;
    }

    if (errorLike.message) {
        return errorLike.message;
    }

    const status = errorLike.status ?? errorLike.jqXHR?.status ?? errorLike.xhr?.status;
    const statusText = errorLike.statusText ?? errorLike.jqXHR?.statusText ?? errorLike.xhr?.statusText;

    if (status || statusText) {
        return `${status ? `${status} ` : ''}${statusText ?? 'Request failed'}`.trim();
    }

    return 'Unknown error';
};

export const getTorrentSearchErrorMessage = (error: unknown) => getPluginErrorMessage(error);

export const useTorrentSearch = (searchTerm?: string, enabled = false) => {
    const { __legacyApiClient__: apiClient } = useApi();
    const trimmedSearchTerm = searchTerm?.trim();

    return useQuery({
        queryKey: ['Search', 'Torrents', trimmedSearchTerm],
        queryFn: () => fetchTorrentSearch(apiClient!, trimmedSearchTerm!),
        enabled: !!apiClient && !!trimmedSearchTerm && enabled,
        refetchOnWindowFocus: false
    });
};