import React, { type FC } from 'react';
import { useSearchItems } from '../api/useSearchItems';
import { useTmdbSearch } from '../api/useTmdbSearch';
import { useTorrentSearch } from '../api/useTorrentSearch';
import globalize from 'lib/globalize';
import Loading from 'components/loading/LoadingComponent';
import SearchResultsRow from './SearchResultsRow';
import TmdbSearchResults from './TmdbSearchResults';
import TorrentSearchResults from './TorrentSearchResults';
import { CardShape } from 'utils/card';
import { CollectionType } from '@jellyfin/sdk/lib/generated-client/models/collection-type';
import { Section } from '../types';
import { Link } from 'react-router-dom';

interface SearchResultsProps {
    parentId?: string;
    collectionType?: CollectionType;
    query?: string;
    includeTorrentSearch?: boolean;
    onTmdbQuerySelect?: (query: string) => void;
}

/*
 * React component to display search result rows for global search and library view search
 */
const SearchResults: FC<SearchResultsProps> = ({
    parentId,
    collectionType,
    query,
    includeTorrentSearch = false,
    onTmdbQuerySelect = () => { /* no-op */ }
}) => {
    const trimmedQuery = query?.trim();
    const { data, isPending } = useSearchItems(parentId, collectionType, trimmedQuery);
    const {
        data: tmdbData,
        isPending: isTmdbPending,
        error: tmdbError
    } = useTmdbSearch(trimmedQuery, true);
    const {
        data: torrentData,
        isPending: isTorrentPending,
        error: torrentError
    } = useTorrentSearch(trimmedQuery, includeTorrentSearch);

    const hasLibraryResults = !!data?.length;
    const hasTmdbResults = (tmdbData?.results.length || 0) > 0;
    const hasTorrentResults = (torrentData?.results.length || 0) > 0;
    const shouldShowEmptyState = !hasLibraryResults
        && !hasTmdbResults
        && !hasTorrentResults
        && !isPending
        && !torrentError
        && !tmdbError
        && !isTmdbPending
        && !(includeTorrentSearch && isTorrentPending);

    const renderSection = (section: Section, index: number) => {
        return (
            <SearchResultsRow
                key={`${section.title}-${index}`}
                title={globalize.translate(section.title)}
                items={section.items}
                cardOptions={{
                    shape: CardShape.AutoOverflow,
                    scalable: true,
                    showTitle: true,
                    overlayText: false,
                    centerText: true,
                    allowBottomPadding: false,
                    ...section.cardOptions
                }}
            />
        );
    };

    return (
        <div className={'searchResults padded-top padded-bottom-page'}>
            <TmdbSearchResults
                query={trimmedQuery}
                enabled
                response={tmdbData}
                isPending={isTmdbPending}
                error={tmdbError}
                onSelectQuery={onTmdbQuerySelect}
            />
            {shouldShowEmptyState && (
                <div className='noItemsMessage centerMessage'>
                    {globalize.translate('SearchResultsEmpty', query)}
                    {collectionType && (
                        <div>
                            <Link
                                className='emby-button'
                                to={`/search?query=${encodeURIComponent(query || '')}`}
                            >{globalize.translate('RetryWithGlobalSearch')}</Link>
                        </div>
                    )}
                </div>
            )}
            <TorrentSearchResults
                query={trimmedQuery}
                enabled={includeTorrentSearch}
                response={torrentData}
                isPending={isTorrentPending}
                error={torrentError}
            />
            {isPending && <Loading />}
            {data?.map((section, index) => renderSection(section, index))}
        </div>
    );
};

export default SearchResults;
