import { type FC, type ReactNode, useMemo } from 'react';

import { useProvideSwissModelLinks } from './SwissModelLinksContext';
import { useSwissModelProject } from './useSwissModelProject';
import { type SwissModelConfig } from '../../config/organismConfig';
import {
    swissModelMutationUrls,
    swissModelProjectUrl,
    swissModelProteinUrl,
    toSwissModelAnnotations,
    type SwissModelMutation,
} from '../../externalData/swissModel/swissModelAnnotation';
import { HelpButton } from '../ui/HelpButton';
import { SwissModelLogo } from '../ui/icons/SwissModelLogo';

type SwissModelStatProps = {
    /** The mutations to show on the structures; `undefined` while they load. */
    mutations: SwissModelMutation[] | undefined;
    /** Why the mutations couldn't be loaded; with it, the stat says so rather than that they load. */
    loadError?: Error | null;
    /** The UniProt protein of each gene, from the organism config. */
    proteins: SwissModelConfig['proteins'];
    /** The title of the annotation project at SWISS-MODEL. */
    projectTitle: string;
    /** What the colour of the mutations stands for, e.g. 'their mean proportion'. */
    colorMeaning: string;
    /** Shown on hover over an info icon next to the title. */
    info?: ReactNode;
    /** The public URL of the page, which the annotations link back to; without it, they don't. */
    sourceUrl?: string;
    /**
     * Why there is nothing to upload, when `mutations` is empty, e.g. that no read has them. Without
     * it, the stat says that none are on a protein of the config, as that is what leaves them out.
     */
    emptyMessage?: string;
};

/**
 * A stat, like the sequence counts, with a button that uploads `mutations` to SWISS-MODEL as an
 * annotation project, and then links to the 3D structures of their proteins with them on. The
 * upload only happens on the click, and the project is kept in local storage until shortly before
 * SWISS-MODEL deletes it (`swissModelProjectCache`): the same mutations again show it rather than make
 * another one. Once the mutations change, the button is back to upload them.
 *
 * Inside a `SwissModelLinksProvider`, the mutations on the page link to their rows of the project too.
 */
export const SwissModelStat: FC<SwissModelStatProps> = ({
    mutations,
    loadError,
    proteins,
    projectTitle,
    colorMeaning,
    info,
    sourceUrl,
    emptyMessage,
}) => {
    const { annotations, proteins: usedProteins } = useMemo(
        () => toSwissModelAnnotations(mutations ?? [], proteins),
        [mutations, proteins],
    );
    const { projectId, upload, isUploading, error } = useSwissModelProject(projectTitle, annotations, sourceUrl);
    useProvideSwissModelLinks(
        useMemo(
            () => (projectId === undefined ? undefined : swissModelMutationUrls(projectId, annotations)),
            [projectId, annotations],
        ),
    );

    const count = annotations.length;

    return (
        <div className='flex min-w-[180px] flex-col gap-4 border border-stone-300 bg-white sm:flex-row'>
            <div className='stat'>
                <div className='stat-title flex items-center justify-between gap-2'>
                    3D structure
                    {info !== undefined && <HelpButton info={info} ariaLabel='About the 3D structure' size='small' />}
                </div>
                <div className='stat-value text-base'>
                    {projectId !== undefined ? (
                        // The logo stays at the start, as on the button; the links wrap next to it.
                        <div className='flex items-start gap-2'>
                            <SwissModelLogo className='mt-1 size-4' />
                            <ul className='flex flex-wrap gap-x-3'>
                                {usedProteins.map(({ uniprot, genes }) => (
                                    <li key={uniprot}>
                                        <a
                                            className='link inline-flex items-center gap-1'
                                            href={swissModelProteinUrl(projectId, uniprot)}
                                            target='_blank'
                                            rel='noopener noreferrer'
                                            title={`${genes.join(' + ')} (UniProt ${uniprot}) at SWISS-MODEL`}
                                        >
                                            {genes.join(' + ')}
                                            <span className='iconify mdi--open-in-new size-4' />
                                        </a>
                                    </li>
                                ))}
                                {/* Set apart from the proteins: it has all of the mutations, as a table. */}
                                <li className='border-l border-stone-300 pl-3'>
                                    <a
                                        className='link inline-flex items-center gap-1'
                                        href={swissModelProjectUrl(projectId)}
                                        target='_blank'
                                        rel='noopener noreferrer'
                                        title='All the mutations and their proteins at SWISS-MODEL'
                                    >
                                        Project
                                        <span className='iconify mdi--open-in-new size-4' />
                                    </a>
                                </li>
                            </ul>
                        </div>
                    ) : (
                        <button
                            type='button'
                            className='btn btn-sm'
                            disabled={mutations === undefined || count === 0 || isUploading}
                            onClick={upload}
                        >
                            {isUploading ? (
                                <span className='loading loading-spinner loading-xs' />
                            ) : (
                                <SwissModelLogo className='size-4' />
                            )}
                            View on SWISS-MODEL
                        </button>
                    )}
                </div>
                <div className='stat-desc text-wrap'>
                    {describe({
                        isLoading: mutations === undefined,
                        loadError,
                        isEmpty: mutations?.length === 0,
                        emptyMessage,
                        count,
                        error,
                        projectId,
                        colorMeaning,
                    })}
                </div>
            </div>
        </div>
    );
};

function describe({
    isLoading,
    loadError,
    isEmpty,
    emptyMessage,
    count,
    error,
    projectId,
    colorMeaning,
}: {
    isLoading: boolean;
    loadError: Error | null | undefined;
    isEmpty: boolean;
    emptyMessage: string | undefined;
    count: number;
    error: Error | null;
    projectId: string | undefined;
    colorMeaning: string;
}): string {
    if (loadError) {
        return `The mutations could not be loaded: ${loadError.message}`;
    }
    if (isLoading) {
        return 'Loading …';
    }
    if (isEmpty && emptyMessage !== undefined) {
        return emptyMessage;
    }
    if (count === 0) {
        return 'None of the mutations are on a protein SWISS-MODEL has structures of.';
    }
    if (error !== null) {
        return `The upload failed: ${error.message}`;
    }
    const mutations = count === 1 ? '1 mutation' : `${count.toLocaleString('en-us')} mutations`;
    if (projectId !== undefined) {
        return `The ${mutations} on the 3D structures, coloured by ${colorMeaning}.`;
    }
    return `Uploads the ${mutations} to SWISS-MODEL to show them on the 3D structures, coloured by ${colorMeaning}.`;
}
