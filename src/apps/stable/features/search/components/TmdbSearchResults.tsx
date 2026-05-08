import React, { type FC, useCallback, useState } from 'react';

import Button from 'elements/emby-button/Button';
import globalize from 'lib/globalize';

import {
    getTmdbSearchErrorMessage,
    useTmdbSeasonDetails,
    useTmdbSeriesDetails,
    type TmdbEpisodeSummary,
    type TmdbSearchResponse,
    type TmdbSearchResult,
    type TmdbSeasonSummary
} from '../api/useTmdbSearch';

import './tmdbSearchResults.scss';

interface TmdbSearchResultsProps {
    query?: string;
    enabled: boolean;
    response?: TmdbSearchResponse;
    isPending?: boolean;
    error?: unknown;
    onSelectQuery?: (query: string) => void;
}

const isSeriesResult = (result: TmdbSearchResult) => result.mediaType === 'series';

const padNumber = (value: number) => value.toString().padStart(2, '0');

const getSeriesBaseTitle = (result: TmdbSearchResult) => (
    result.title || result.searchTitle || result.displayTitle
);

const buildSeasonSearchQuery = (result: TmdbSearchResult, seasonNumber: number) => {
    if (seasonNumber < 0) {
        return '';
    }

    const baseTitle = getSeriesBaseTitle(result);
    if (!baseTitle) {
        return '';
    }

    return `${baseTitle} S${padNumber(seasonNumber)}`;
};

const buildEpisodeSearchQuery = (result: TmdbSearchResult, seasonNumber: number, episodeNumber: number) => {
    if (seasonNumber < 0 || episodeNumber < 1) {
        return '';
    }

    const baseTitle = getSeriesBaseTitle(result);
    if (!baseTitle) {
        return '';
    }

    return `${baseTitle} S${padNumber(seasonNumber)}E${padNumber(episodeNumber)}`;
};

const getMediaLabel = (mediaType?: string) => {
    if (mediaType === 'series') {
        return globalize.translate('Series');
    }

    if (mediaType === 'movie') {
        return globalize.translate('Movies');
    }

    return '';
};

const getSeasonDisplayName = (season: TmdbSeasonSummary) => {
    if (season.seasonNumber === 0 && season.name) {
        return season.name;
    }

    if (season.name) {
        return `${globalize.translate('Season')} ${season.seasonNumber} - ${season.name}`;
    }

    return `${globalize.translate('Season')} ${season.seasonNumber}`;
};

const getEpisodeDisplayName = (episode: TmdbEpisodeSummary) => {
    if (episode.displayTitle) {
        return episode.displayTitle;
    }

    if (episode.name) {
        return `${globalize.translate('Episode')} ${episode.episodeNumber}: ${episode.name}`;
    }

    return `${globalize.translate('Episode')} ${episode.episodeNumber}`;
};

interface TmdbSeasonEpisodesProps {
    result: TmdbSearchResult;
    seasonNumber: number;
    isOpen: boolean;
    onSelectQuery: (query: string) => void;
}

const TmdbSeasonEpisodes: FC<TmdbSeasonEpisodesProps> = ({
    result,
    seasonNumber,
    isOpen,
    onSelectQuery
}) => {
    const {
        data,
        isPending,
        error
    } = useTmdbSeasonDetails(result.tmdbId, seasonNumber, isOpen);

    const handleEpisodeSelect = useCallback((episodeNumber: number) => {
        const nextQuery = buildEpisodeSearchQuery(result, seasonNumber, episodeNumber);
        if (!nextQuery) {
            return;
        }

        onSelectQuery(nextQuery);
    }, [onSelectQuery, result, seasonNumber]);

    if (!isOpen) {
        return null;
    }

    const episodes = data?.episodes ?? [];

    return (
        <div className='tmdbEpisodesList'>
            {isPending && (
                <div className='fieldDescription tmdbEpisodeState'>
                    {globalize.translate('SearchTmdbEpisodesLoading')}
                </div>
            )}
            {!isPending && !!error && (
                <div className='fieldDescription tmdbEpisodeState'>
                    {getTmdbSearchErrorMessage(error)}
                </div>
            )}
            {!isPending && !error && episodes.length === 0 && (
                <div className='fieldDescription tmdbEpisodeState'>
                    {globalize.translate('SearchTmdbEpisodesEmpty')}
                </div>
            )}
            {!isPending && !error && episodes.map(episode => (
                <button
                    key={`${seasonNumber}-${episode.episodeNumber}`}
                    type='button'
                    className='tmdbEpisodeButton'
                    onClick={() => handleEpisodeSelect(episode.episodeNumber)}
                >
                    <div className='listItemBodyText'>
                        {getEpisodeDisplayName(episode)}
                    </div>
                </button>
            ))}
        </div>
    );
};

interface TmdbSeriesBrowserProps {
    result: TmdbSearchResult;
    onSelectQuery: (query: string) => void;
}

const TmdbSeriesBrowser: FC<TmdbSeriesBrowserProps> = ({ result, onSelectQuery }) => {
    const [ expandedSeasonNumber, setExpandedSeasonNumber ] = useState<number | null>(null);
    const {
        data,
        isPending,
        error
    } = useTmdbSeriesDetails(result.tmdbId, true);

    const handleSeasonSelect = useCallback((seasonNumber: number) => {
        const nextQuery = buildSeasonSearchQuery(result, seasonNumber);
        if (!nextQuery) {
            return;
        }

        onSelectQuery(nextQuery);
    }, [onSelectQuery, result]);

    const handleSeasonToggle = useCallback((seasonNumber: number) => {
        setExpandedSeasonNumber(currentSeason => currentSeason === seasonNumber ? null : seasonNumber);
    }, []);

    const seasons = data?.seasons ?? [];

    return (
        <div className='tmdbSeriesBrowser'>
            <div className='fieldDescription tmdbSeriesHelp'>
                {globalize.translate('SearchTmdbSeriesHelp')}
            </div>
            {isPending && (
                <div className='fieldDescription tmdbSeriesState'>
                    {globalize.translate('SearchTmdbSeriesLoading')}
                </div>
            )}
            {!isPending && !!error && (
                <div className='fieldDescription tmdbSeriesState'>
                    {getTmdbSearchErrorMessage(error)}
                </div>
            )}
            {!isPending && !error && seasons.length === 0 && (
                <div className='fieldDescription tmdbSeriesState'>
                    {globalize.translate('SearchTmdbSeriesEmpty')}
                </div>
            )}
            {!isPending && !error && seasons.map(season => {
                const isSeasonOpen = expandedSeasonNumber === season.seasonNumber;

                return (
                    <div key={`${result.tmdbId}-${season.seasonNumber}`} className='tmdbSeasonEntry'>
                        <div className='tmdbSeasonRow'>
                            <button
                                type='button'
                                className='tmdbSeasonSearchButton'
                                onClick={() => handleSeasonSelect(season.seasonNumber)}
                            >
                                <div className='tmdbSeasonText'>
                                    <div className='listItemBodyText'>
                                        {getSeasonDisplayName(season)}
                                    </div>
                                    <div className='secondary listItemBodyText tmdbSeasonMeta'>
                                        {season.episodeCount} {globalize.translate('Episodes')}
                                    </div>
                                </div>
                            </button>
                            <button
                                type='button'
                                className='tmdbSeasonExpandButton'
                                aria-expanded={isSeasonOpen}
                                title={globalize.translate('Browse')}
                                onClick={() => handleSeasonToggle(season.seasonNumber)}
                            >
                                <span className='material-icons' aria-hidden='true'>
                                    {isSeasonOpen ? 'expand_less' : 'expand_more'}
                                </span>
                            </button>
                        </div>
                        <TmdbSeasonEpisodes
                            result={result}
                            seasonNumber={season.seasonNumber}
                            isOpen={isSeasonOpen}
                            onSelectQuery={onSelectQuery}
                        />
                    </div>
                );
            })}
        </div>
    );
};

const TmdbSearchResults: FC<TmdbSearchResultsProps> = ({
    query,
    enabled,
    response,
    isPending = false,
    error,
    onSelectQuery = () => { /* no-op */ }
}) => {
    const results = response?.results ?? [];
    const isConfigured = response?.configured ?? true;
    const [ expandedSeriesId, setExpandedSeriesId ] = useState<number | null>(null);
    const handleQuerySelect = useCallback((nextQuery: string) => {
        setExpandedSeriesId(null);
        onSelectQuery(nextQuery);
    }, [onSelectQuery]);

    const handleSelectResult = useCallback((result: TmdbSearchResult) => {
        const nextQuery = result.searchTitle || result.title;
        if (!nextQuery) {
            return;
        }

        handleQuerySelect(nextQuery);
    }, [handleQuerySelect]);

    const handleToggleSeriesSearch = useCallback((tmdbId: number) => {
        setExpandedSeriesId(currentId => currentId === tmdbId ? null : tmdbId);
    }, []);

    if (!enabled || !query || (!isPending && !error && !isConfigured)) {
        return null;
    }

    if (!isPending && !error && results.length === 0) {
        return null;
    }

    return (
        <div className='verticalSection tmdbSearchSection'>
            <div>
                <h2 className='sectionTitle padded-left padded-right'>
                    {globalize.translate('SearchTmdbResults')}
                </h2>
                <div className='fieldDescription padded-left padded-right'>
                    {globalize.translate('SearchTmdbHelp')}
                </div>
            </div>
            <div className='paperList'>
                {isPending && (
                    <div className='listItem listItem-border tmdbSearchState' data-action='none'>
                        <div className='listItemBody'>
                            <div className='listItemBodyText'>
                                {globalize.translate('SearchTmdbLoading')}
                            </div>
                        </div>
                    </div>
                )}
                {!isPending && !!error && (
                    <div className='listItem listItem-border tmdbSearchState' data-action='none'>
                        <div className='listItemBody'>
                            <div className='listItemBodyText'>
                                {globalize.translate('HeaderError')}
                            </div>
                            <div className='secondary listItemBodyText'>
                                {getTmdbSearchErrorMessage(error)}
                            </div>
                        </div>
                    </div>
                )}
                {!isPending && !error && results.map(result => {
                    const mediaLabel = getMediaLabel(result.mediaType);
                    const isSeries = isSeriesResult(result);
                    const isSeriesSearchOpen = expandedSeriesId === result.tmdbId;

                    return (
                        <div
                            key={`${result.tmdbId}-${result.displayTitle}`}
                            className='tmdbSearchEntry listItem-border'
                        >
                            <div className='listItem tmdbSearchItem' data-action='none'>
                                <button
                                    type='button'
                                    className='tmdbSearchPrimaryAction'
                                    onClick={() => handleSelectResult(result)}
                                >
                                    {result.posterUrl ? (
                                        <img
                                            className='tmdbSearchPoster'
                                            src={result.posterUrl}
                                            alt=''
                                            loading='lazy'
                                        />
                                    ) : (
                                        <div className='tmdbSearchPoster tmdbSearchPoster-placeholder' aria-hidden='true'>
                                            <span className='material-icons tmdbSearchPosterIcon'>movie</span>
                                        </div>
                                    )}
                                    <div className='listItemBody'>
                                        <div className='listItemBodyText'>
                                            {result.displayTitle || result.title}
                                        </div>
                                        {(mediaLabel || result.searchTitle) && (
                                            <div className='secondary listItemBodyText'>
                                                {mediaLabel}{mediaLabel && result.searchTitle ? ' | ' : ''}{result.searchTitle}
                                            </div>
                                        )}
                                        {result.overview && (
                                            <div className='secondary listItemBodyText tmdbSearchOverview'>
                                                {result.overview}
                                            </div>
                                        )}
                                    </div>
                                </button>
                                {isSeries && (
                                    <div className='tmdbSearchActions'>
                                        <Button
                                            type='button'
                                            className='raised'
                                            title={globalize.translate('SearchTmdbSeriesAction')}
                                            onClick={() => handleToggleSeriesSearch(result.tmdbId)}
                                        />
                                    </div>
                                )}
                            </div>
                            {isSeriesSearchOpen && (
                                <TmdbSeriesBrowser result={result} onSelectQuery={handleQuerySelect} />
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default TmdbSearchResults;