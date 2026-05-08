import { useMutation } from '@tanstack/react-query';
import React, { type FC, useCallback } from 'react';

import toast from 'components/toast/toast';
import Button from 'elements/emby-button/Button';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';

import {
    addTorrentToClient,
    getTorrentLink,
    getTorrentSearchErrorMessage,
    type TorrentSearchResponse,
    type TorrentSearchResult
} from '../api/useTorrentSearch';

import './torrentSearchResults.scss';

interface TorrentSearchResultsProps {
    query?: string;
    enabled: boolean;
    response?: TorrentSearchResponse;
    isPending?: boolean;
    error?: unknown;
}

const getMetadataText = (result: TorrentSearchResult) => {
    const metadataParts: string[] = [];

    if (result.source) {
        metadataParts.push(`Source: ${result.source}`);
    }

    if (result.size) {
        metadataParts.push(`Size: ${result.size}`);
    }

    if (result.seeders || result.leechers) {
        metadataParts.push(`S/L: ${result.seeders ?? '-'} / ${result.leechers ?? '-'}`);
    }

    return metadataParts.join(' | ');
};

const TorrentSearchResults: FC<TorrentSearchResultsProps> = ({
    query,
    enabled,
    response,
    isPending = false,
    error
}) => {
    const { __legacyApiClient__: apiClient } = useApi();
    const results = response?.results ?? [];

    const addTorrentMutation = useMutation({
        mutationFn: async (result: TorrentSearchResult) => {
            if (!apiClient) {
                throw new Error('API client is unavailable.');
            }

            const torrentLink = getTorrentLink(result);
            if (!torrentLink) {
                throw new Error('No magnet or torrent URL available for this result.');
            }

            await addTorrentToClient(apiClient, torrentLink);
            return result;
        },
        onSuccess: (result) => {
            toast(`Added "${result.name}" to qBittorrent.`);
        },
        onError: mutationError => {
            toast(`Failed to add torrent: ${getTorrentSearchErrorMessage(mutationError)}`);
        }
    });

    const handleAddClick = useCallback((result: TorrentSearchResult) => {
        const torrentLink = getTorrentLink(result);

        if (!torrentLink) {
            toast('No magnet or torrent URL available for this result.');
            return;
        }

        addTorrentMutation.mutate(result);
    }, [addTorrentMutation]);

    if (!enabled || !query) {
        return null;
    }

    return (
        <div className='verticalSection torrentSearchSection'>
            <div>
                <h2 className='sectionTitle padded-left padded-right'>
                    {globalize.translate('SearchTorrentsResults')}
                </h2>
            </div>
            <div className='paperList'>
                {isPending && (
                    <div className='listItem listItem-border torrentSearchState' data-action='none'>
                        <div className='listItemBody'>
                            <div className='listItemBodyText'>
                                {globalize.translate('SearchTorrentsLoading')}
                            </div>
                        </div>
                    </div>
                )}
                {!isPending && !!error && (
                    <div className='listItem listItem-border torrentSearchState' data-action='none'>
                        <div className='listItemBody'>
                            <div className='listItemBodyText'>
                                {globalize.translate('HeaderError')}
                            </div>
                            <div className='secondary listItemBodyText'>
                                {getTorrentSearchErrorMessage(error)}
                            </div>
                        </div>
                    </div>
                )}
                {!isPending && !error && results.length === 0 && (
                    <div className='listItem listItem-border torrentSearchState' data-action='none'>
                        <div className='listItemBody'>
                            <div className='listItemBodyText'>
                                {globalize.translate('SearchTorrentsNoResults')}
                            </div>
                        </div>
                    </div>
                )}
                {!isPending && !error && results.map(result => {
                    const torrentLink = getTorrentLink(result);
                    const metadataText = getMetadataText(result);

                    return (
                        <div
                            key={`${result.name}-${torrentLink ?? result.url ?? metadataText}`}
                            className='listItem listItem-border torrentSearchItem'
                            data-action='none'
                        >
                            <div className='listItemBody'>
                                <div className='listItemBodyText'>
                                    {result.name}
                                </div>
                                {metadataText && (
                                    <div className='secondary listItemBodyText torrentSearchMeta'>
                                        {metadataText}
                                    </div>
                                )}
                            </div>
                            <div className='torrentSearchActions'>
                                <Button
                                    type='button'
                                    className='raised button-submit'
                                    title={globalize.translate('Add')}
                                    disabled={!torrentLink || addTorrentMutation.isPending}
                                    onClick={() => handleAddClick(result)}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default TorrentSearchResults;