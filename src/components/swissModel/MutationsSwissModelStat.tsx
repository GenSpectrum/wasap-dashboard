import { type FC, useMemo } from 'react';

import { SwissModelStat } from './SwissModelStat';
import { type SwissModelConfig } from '../../config/organismConfig';
import { useOverTimeMetadata } from '../../dataLayer/hooks/analyses/mutationsOverTime';
import { type RhydbReadFilter } from '../../dataLayer/queries/filter';
import { type TemporalGranularity } from '../../domain/temporal';
import { type SwissModelMutation } from '../../externalData/swissModel/swissModelAnnotation';
import { setPinnedSamplingDateSearchParam } from '../../pageState/baseFilter';
import { usePinnedSamplingDate } from '../../pageState/usePinnedSamplingDate';
import { usePublicUrl } from '../../publicUrl';
import { getHexColorWithinScale } from '../overTime/ColorScaleSelector';
import { useBandViewSettings } from '../overTime/bandViewSettings';

type MutationsSwissModelStatProps = {
    /**
     * The amino acid mutations to show, as the mutations over time show them; `undefined` while they
     * load or if that failed, which the page shows instead. Without any, no stat.
     */
    displayMutations: string[] | undefined;
    filter: RhydbReadFilter;
    granularity: TemporalGranularity;
    proteins: SwissModelConfig['proteins'];
    /** The title of the annotation project at SWISS-MODEL. */
    projectTitle: string;
    /** The organism's `publicUrlTemplate`, for the annotations to link back to this page, with its dates. */
    publicUrlTemplate: string | undefined;
    /** Also the mutations no read has, at 0%. Without, they are left out. */
    includeUnseen?: boolean;
};

/**
 * Amino acid mutations on their 3D structures at SWISS-MODEL, coloured by their mean proportion in
 * the wastewater like the mutations over time are.
 */
export const MutationsSwissModelStat: FC<MutationsSwissModelStatProps> = ({
    displayMutations,
    filter,
    granularity,
    proteins,
    projectTitle,
    publicUrlTemplate,
    includeUnseen = false,
}) => {
    const hasMutations = displayMutations !== undefined && displayMutations.length > 0;
    // The same query as the mutations over time on the page make, so it comes from the cache.
    const { data, error } = useOverTimeMetadata(filter, granularity, 'amino acid', displayMutations, hasMutations);
    // The colours follow the root of the grid's colour scale. A project's colours are fixed at the
    // upload, so moving the root slider takes the stat back to the upload button (or to the project
    // kept for that root) right away; see `uploadKeyOf`.
    const [{ colorScale }] = useBandViewSettings();
    // With the dates the page shows now, as a preset's move on with new samples.
    const pinnedSamplingDate = usePinnedSamplingDate(filter);
    const sourceUrl = usePublicUrl(publicUrlTemplate, (search) =>
        setPinnedSamplingDateSearchParam(search, pinnedSamplingDate),
    );

    const mutations = useMemo(
        () =>
            data?.overallMutations
                .filter((entry) => includeUnseen || entry.count > 0)
                .map((entry): SwissModelMutation => {
                    // Rounded, so that new reads that hardly change it still find the kept project
                    // (see `uploadKeyOf`); the colour is of the rounded proportion too, to match.
                    const proportion = roundToSignificantDigits(entry.proportion, 2);
                    return {
                        mutation: entry.mutation,
                        color: getHexColorWithinScale(proportion, colorScale),
                        note: `${roundToSignificantDigits(proportion * 100, 2)}%`,
                    };
                }),
        [data, colorScale, includeUnseen],
    );

    if (!hasMutations) {
        return null;
    }

    return (
        <SwissModelStat
            mutations={mutations}
            loadError={error}
            proteins={proteins}
            projectTitle={projectTitle}
            colorMeaning='their mean proportion'
            info={<SwissModelInfo />}
            sourceUrl={sourceUrl}
        />
    );
};

function SwissModelInfo() {
    return (
        <div className='w-96 max-w-full space-y-2 text-sm font-normal text-gray-700'>
            <p className='text-gray-500 italic'>
                Create a SWISS-MODEL annotated visualization of the virus proteins. Mutations are colored in the same
                key used in the tables on this page; using the mean proportion number.
            </p>
            <p>Inspect protein visualizations in 3D.</p>
            <p>SWISS-MODEL annotations stay online for ~7 days.</p>
        </div>
    );
}

/** E.g. 0.03149 to 0.031 with 2 digits; as a number, so that 0.95 shows as 95, not 95.0. */
export function roundToSignificantDigits(value: number, digits: number): number {
    return Number(value.toPrecision(digits));
}
