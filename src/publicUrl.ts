import { useHref, useLocation } from 'react-router-dom';

/**
 * The public URL of the page at `path` (path, search and hash, base path included), by an organism's
 * `publicUrlTemplate`. The path goes in as it is: it is already a URL's, and an embedding site like
 * WISE reads it back from its own URL's hash as it is.
 */
export function toPublicUrl(template: string, path: string): string {
    // A function, so that `$` in the path isn't taken for a replacement pattern.
    return template.replace('{{path}}', () => path);
}

/**
 * The public URL of the current page, filters included, by the organism's `publicUrlTemplate`;
 * `undefined` without one. `adjustSearch` can change the page's search params for it first, e.g. to
 * pin a relative date range to its dates.
 */
export function usePublicUrl(
    template: string | undefined,
    adjustSearch?: (search: URLSearchParams) => void,
): string | undefined {
    const { pathname, search, hash } = useLocation();
    const params = new URLSearchParams(search);
    adjustSearch?.(params);
    const adjustedSearch = params.size === 0 ? '' : `?${params.toString()}`;
    // The same path that `reportLocationToEmbeddingPage` tells the embedding site.
    const path = useHref({ pathname, search: adjustedSearch, hash });
    return template === undefined ? undefined : toPublicUrl(template, path);
}
