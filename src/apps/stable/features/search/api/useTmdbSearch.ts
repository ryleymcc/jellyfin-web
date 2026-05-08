import { useQuery } from '@tanstack/react-query';
import type { ApiClient } from 'jellyfin-apiclient';

import { useApi } from 'hooks/useApi';
import { getPluginErrorMessage } from './useTorrentSearch';

export interface TmdbSearchResult {
    tmdbId: number;
    title: string;
    displayTitle: string;
    searchTitle: string;
    mediaType?: string;
    releaseYear?: number;
    posterUrl?: string;
    overview?: string;
}

export interface TmdbSearchResponse {
    query: string;
    configured: boolean;
    returnedCount: number;
    results: TmdbSearchResult[];
}

export interface TmdbSeasonSummary {
    seasonNumber: number;
    name: string;
    episodeCount: number;
    posterUrl?: string;
}

export interface TmdbSeriesDetailsResponse {
    tmdbId: number;
    title: string;
    seasons: TmdbSeasonSummary[];
}

export interface TmdbEpisodeSummary {
    episodeNumber: number;
    name: string;
    displayTitle: string;
}

export interface TmdbSeasonDetailsResponse {
    tmdbId: number;
    seasonNumber: number;
    episodes: TmdbEpisodeSummary[];
}

type JsonRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is JsonRecord => (
    typeof value === 'object' && value !== null && !Array.isArray(value)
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

const readInteger = (source: JsonRecord, ...keys: string[]) => {
    const rawValue = readString(source, ...keys);
    if (rawValue === undefined) {
        return undefined;
    }

    const parsedValue = Number.parseInt(rawValue, 10);
    return Number.isNaN(parsedValue) ? undefined : parsedValue;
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

const normalizeTmdbResponse = (payload: unknown): TmdbSearchResponse => {
    const response = isRecord(payload) ? payload : {};
    const rawResults = response.results ?? response.Results;
    const results = Array.isArray(rawResults)
        ? rawResults.filter(isRecord).map(result => ({
            tmdbId: readInteger(result, 'tmdbId', 'TmdbId', 'id', 'Id') ?? 0,
            title: readString(result, 'title', 'Title') ?? '',
            displayTitle: readString(result, 'displayTitle', 'DisplayTitle') ?? '',
            searchTitle: readString(result, 'searchTitle', 'SearchTitle') ?? '',
            mediaType: readString(result, 'mediaType', 'MediaType'),
            releaseYear: readInteger(result, 'releaseYear', 'ReleaseYear'),
            posterUrl: readString(result, 'posterUrl', 'PosterUrl'),
            overview: readString(result, 'overview', 'Overview')
        }))
        : [];

    return {
        query: readString(response, 'query', 'Query') ?? '',
        configured: readBoolean(response, 'configured', 'Configured') ?? false,
        returnedCount: readInteger(response, 'returnedCount', 'ReturnedCount') ?? results.length,
        results
    };
};

const normalizeTmdbSeriesDetailsResponse = (payload: unknown): TmdbSeriesDetailsResponse => {
    const response = isRecord(payload) ? payload : {};
    const rawSeasons = response.seasons ?? response.Seasons;
    const seasons = Array.isArray(rawSeasons)
        ? rawSeasons.filter(isRecord).map(season => ({
            seasonNumber: readInteger(season, 'seasonNumber', 'SeasonNumber') ?? 0,
            name: readString(season, 'name', 'Name') ?? '',
            episodeCount: readInteger(season, 'episodeCount', 'EpisodeCount') ?? 0,
            posterUrl: readString(season, 'posterUrl', 'PosterUrl')
        }))
        : [];

    return {
        tmdbId: readInteger(response, 'tmdbId', 'TmdbId', 'id', 'Id') ?? 0,
        title: readString(response, 'title', 'Title') ?? '',
        seasons
    };
};

const normalizeTmdbSeasonDetailsResponse = (payload: unknown): TmdbSeasonDetailsResponse => {
    const response = isRecord(payload) ? payload : {};
    const rawEpisodes = response.episodes ?? response.Episodes;
    const episodes = Array.isArray(rawEpisodes)
        ? rawEpisodes.filter(isRecord).map(episode => ({
            episodeNumber: readInteger(episode, 'episodeNumber', 'EpisodeNumber') ?? 0,
            name: readString(episode, 'name', 'Name') ?? '',
            displayTitle: readString(episode, 'displayTitle', 'DisplayTitle') ?? ''
        }))
        : [];

    return {
        tmdbId: readInteger(response, 'tmdbId', 'TmdbId', 'id', 'Id') ?? 0,
        seasonNumber: readInteger(response, 'seasonNumber', 'SeasonNumber') ?? 0,
        episodes
    };
};

const fetchTmdbSearch = async (apiClient: ApiClient, searchTerm: string) => {
    const response = await apiClient.getJSON(
        apiClient.getUrl('MyJellyfinPlugin/Tmdb/Search', {
            q: searchTerm
        })
    );

    return normalizeTmdbResponse(response);
};

const fetchTmdbSeriesDetails = async (apiClient: ApiClient, tmdbId: number) => {
    const response = await apiClient.getJSON(
        apiClient.getUrl(`MyJellyfinPlugin/Tmdb/Series/${tmdbId}`)
    );

    return normalizeTmdbSeriesDetailsResponse(response);
};

const fetchTmdbSeasonDetails = async (apiClient: ApiClient, tmdbId: number, seasonNumber: number) => {
    const response = await apiClient.getJSON(
        apiClient.getUrl(`MyJellyfinPlugin/Tmdb/Series/${tmdbId}/Seasons/${seasonNumber}`)
    );

    return normalizeTmdbSeasonDetailsResponse(response);
};

export const getTmdbSearchErrorMessage = (error: unknown) => getPluginErrorMessage(error);

export const useTmdbSearch = (searchTerm?: string, enabled = false) => {
    const { __legacyApiClient__: apiClient } = useApi();
    const trimmedSearchTerm = searchTerm?.trim();

    return useQuery({
        queryKey: ['Search', 'Tmdb', trimmedSearchTerm],
        queryFn: () => fetchTmdbSearch(apiClient!, trimmedSearchTerm!),
        enabled: !!apiClient && !!trimmedSearchTerm && enabled,
        refetchOnWindowFocus: false
    });
};

export const useTmdbSeriesDetails = (tmdbId?: number, enabled = false) => {
    const { __legacyApiClient__: apiClient } = useApi();

    return useQuery({
        queryKey: ['Search', 'Tmdb', 'Series', tmdbId],
        queryFn: () => fetchTmdbSeriesDetails(apiClient!, tmdbId!),
        enabled: !!apiClient && !!tmdbId && enabled,
        refetchOnWindowFocus: false
    });
};

export const useTmdbSeasonDetails = (tmdbId?: number, seasonNumber?: number, enabled = false) => {
    const { __legacyApiClient__: apiClient } = useApi();

    return useQuery({
        queryKey: ['Search', 'Tmdb', 'Series', tmdbId, 'Season', seasonNumber],
        queryFn: () => fetchTmdbSeasonDetails(apiClient!, tmdbId!, seasonNumber!),
        enabled: !!apiClient && !!tmdbId && seasonNumber !== undefined && enabled,
        refetchOnWindowFocus: false
    });
};