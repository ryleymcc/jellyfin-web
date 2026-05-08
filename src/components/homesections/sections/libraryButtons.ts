import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import escapeHtml from 'escape-html';

import imageLoader from 'components/images/imageLoader';
import { appRouter } from 'components/router/appRouter';
import globalize from 'lib/globalize';
import imageHelper from 'utils/image';

const DOWNLOAD_CONTENT_PLUGIN_PAGE_NAME = 'DownloadContent';
const DOWNLOAD_CONTENT_PLUGIN_LABEL = 'Download Content';
const DOWNLOAD_CONTENT_PLUGIN_ICON = 'download';
const getDownloadContentPluginHref = () => (
    '#/configurationpage?name=' + encodeURIComponent(DOWNLOAD_CONTENT_PLUGIN_PAGE_NAME)
);

function getLibraryButtonsHtml(items: BaseItemDto[]) {
    let html = '';

    html += '<div class="verticalSection verticalSection-extrabottompadding">';
    html += '<h2 class="sectionTitle sectionTitle-cards padded-left">' + globalize.translate('HeaderMyMedia') + '</h2>';

    html += '<div is="emby-itemscontainer" class="itemsContainer padded-left padded-right vertical-wrap focuscontainer-x" data-multiselect="false">';

    // library card background images
    for (let i = 0, length = items.length; i < length; i++) {
        const item = items[i];
        const icon = imageHelper.getLibraryIcon(item.CollectionType);
        html += '<a is="emby-linkbutton" href="' + appRouter.getRouteUrl(item) + '" class="raised homeLibraryButton"><span class="material-icons homeLibraryIcon ' + icon + '" aria-hidden="true"></span><span class="homeLibraryText">' + escapeHtml(item.Name) + '</span></a>';
    }

    html += '<a is="emby-linkbutton" href="' + getDownloadContentPluginHref() + '" class="raised homeLibraryButton"><span class="material-icons homeLibraryIcon ' + DOWNLOAD_CONTENT_PLUGIN_ICON + '" aria-hidden="true"></span><span class="homeLibraryText">' + DOWNLOAD_CONTENT_PLUGIN_LABEL + '</span></a>';

    html += '</div>';
    html += '</div>';

    return html;
}

export function loadLibraryButtons(elem: HTMLElement, userViews: BaseItemDto[]) {
    elem.classList.remove('verticalSection');
    const html = getLibraryButtonsHtml(userViews);

    elem.innerHTML = html;
    imageLoader.lazyChildren(elem);
}
