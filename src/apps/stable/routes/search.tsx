import type { CollectionType } from '@jellyfin/sdk/lib/generated-client/models/collection-type';
import React, { type FC, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDebounceValue } from 'usehooks-ts';

import SearchFields from 'apps/stable/features/search/components/SearchFields';
import SearchResults from 'apps/stable/features/search/components/SearchResults';
import SearchSuggestions from 'apps/stable/features/search/components/SearchSuggestions';
import Page from 'components/Page';
import useSearchParam from 'hooks/useSearchParam';
import globalize from 'lib/globalize';

const COLLECTION_TYPE_PARAM = 'collectionType';
const PARENT_ID_PARAM = 'parentId';
const QUERY_PARAM = 'query';
const TORRENT_SEARCH_PARAM = 'includeTorrentSearch';

const Search: FC = () => {
    const [searchParams] = useSearchParams();
    const parentIdQuery = searchParams.get(PARENT_ID_PARAM) || undefined;
    const collectionTypeQuery = (searchParams.get(COLLECTION_TYPE_PARAM) || undefined) as CollectionType | undefined;
    const [ query, setQuery ] = useSearchParam(QUERY_PARAM);
    const [ includeTorrentSearchParam, setIncludeTorrentSearchParam ] = useSearchParam(TORRENT_SEARCH_PARAM);
    const [debouncedQuery] = useDebounceValue(query, 500);
    const [ selectedQueryOverride, setSelectedQueryOverride ] = useState('');
    const includeTorrentSearch = includeTorrentSearchParam === '1';
    const effectiveQuery = selectedQueryOverride || debouncedQuery;

    const handleTorrentSearchChange = useCallback((enabled: boolean) => {
        setIncludeTorrentSearchParam(enabled ? '1' : '');
    }, [setIncludeTorrentSearchParam]);

    const handleTmdbQuerySelect = useCallback((nextQuery: string) => {
        setSelectedQueryOverride(nextQuery);
        setQuery(nextQuery);
    }, [setQuery]);

    useEffect(() => {
        if (selectedQueryOverride && query !== selectedQueryOverride) {
            setSelectedQueryOverride('');
        }
    }, [query, selectedQueryOverride]);

    useEffect(() => {
        if (selectedQueryOverride && debouncedQuery === selectedQueryOverride) {
            setSelectedQueryOverride('');
        }
    }, [debouncedQuery, selectedQueryOverride]);

    return (
        <Page
            id='searchPage'
            title={globalize.translate('Search')}
            className='mainAnimatedPage libraryPage allLibraryPage noSecondaryNavPage'
        >
            <SearchFields
                query={query}
                onSearch={setQuery}
                includeTorrentSearch={includeTorrentSearch}
                onIncludeTorrentSearchChange={handleTorrentSearchChange}
            />
            {!debouncedQuery ? (
                <SearchSuggestions
                    parentId={parentIdQuery}
                />
            ) : (
                <SearchResults
                    parentId={parentIdQuery}
                    collectionType={collectionTypeQuery}
                    query={effectiveQuery}
                    includeTorrentSearch={includeTorrentSearch}
                    onTmdbQuerySelect={handleTmdbQuerySelect}
                />
            )}
        </Page>
    );
};

export default Search;
