import { useMutation } from '@tanstack/react-query';
import { useCallback, useMemo, useSyncExternalStore } from 'react';

import {
    createSwissModelAnnotationProject,
    toAnnotationData,
    type SwissModelAnnotation,
} from '../../externalData/swissModel/swissModelAnnotation';
import {
    cacheSwissModelProject,
    getCachedSwissModelProject,
    subscribeToSwissModelProjects,
    swissModelUploadKey,
} from '../../externalData/swissModel/swissModelProjectCache';

type Upload = { key: string; annotations: SwissModelAnnotation[]; sourceUrl: string | undefined };

export type SwissModelProject = {
    /** The project the annotations are in, from this upload or a kept one; none before. */
    projectId: string | undefined;
    upload: () => void;
    isUploading: boolean;
    /** Why the upload of these annotations failed. */
    error: Error | null;
};

/**
 * The SWISS-MODEL annotation project of `annotations`: one kept in local storage from an earlier
 * upload of the same, or else one made with `upload`, which is then kept too.
 *
 * Which annotations are the same goes by `uploadKeyOf`.
 *
 * Each annotation links to `sourceUrl`, the page it was made on, as it is at the upload. It is not
 * part of the key: the page's URL also changes with settings that don't change the annotations, and
 * a kept project's link goes to a page with the same annotations, so the same is shown again.
 */
export function useSwissModelProject(
    projectTitle: string,
    annotations: SwissModelAnnotation[],
    sourceUrl?: string,
): SwissModelProject {
    const key = useMemo(() => uploadKeyOf(projectTitle, annotations), [projectTitle, annotations]);

    const getSnapshot = useCallback(() => getCachedSwissModelProject(key), [key]);
    const cachedProjectId = useSyncExternalStore(subscribeToSwissModelProjects, getSnapshot);

    const mutation = useMutation({
        mutationFn: (upload: Upload) =>
            createSwissModelAnnotationProject(projectTitle, toAnnotationData(upload.annotations, upload.sourceUrl)),
        onSuccess: (projectId, upload) => cacheSwissModelProject(upload.key, projectId),
    });
    // What the last upload did only counts for these annotations, not ones shown before.
    const isCurrent = mutation.variables?.key === key;

    const { mutate } = mutation;
    const upload = useCallback(() => mutate({ key, annotations, sourceUrl }), [mutate, key, annotations, sourceUrl]);

    return {
        // The upload's own result too, for when local storage can't keep it.
        projectId: cachedProjectId ?? (isCurrent ? mutation.data : undefined),
        upload,
        isUploading: isCurrent && mutation.isPending,
        error: isCurrent ? mutation.error : null,
    };
}

/**
 * The same title and annotations, colours included, make the same key.
 *
 * The colours are part of it because a project's colours can't change after the upload: with other
 * colours, its structures would no longer match what the page shows. Note that this is live: when the
 * colours follow a setting, e.g. the root of the colour scale (see `SignatureSwissModelStat`), changing
 * it swaps the links for the upload button at once, or for the project kept for the new colours.
 */
export function uploadKeyOf(projectTitle: string, annotations: SwissModelAnnotation[]): string {
    return swissModelUploadKey(
        JSON.stringify({
            projectTitle,
            annotations: annotations.map(({ uniprot, start, end, color, comment }) => [
                uniprot,
                start,
                end,
                color,
                comment,
            ]),
        }),
    );
}
