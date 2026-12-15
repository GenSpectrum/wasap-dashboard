import { useMemo } from 'react';

import { ProportionRangeTabs } from './ProportionRangeTabs';
import { countByProportionRange, getProportionInterval } from './resistanceProportionRanges';
import { type OrganismConfigFor } from '../../../config/organismConfig';
import { useOverTimeMetadata } from '../../../dataLayer/hooks/analyses/mutationsOverTime';
import { type RhydbReadFilter } from '../../../dataLayer/queries';
import { type TemporalGranularity } from '../../../domain/temporal';
import { type ResistanceProportionRange, type ResistanceAnalysis } from '../../../pageState/analysisFilter';
import { MutationsResult } from '../../mutations/MutationsResult';
import { MutationsSwissModelStat } from '../../swissModel/MutationsSwissModelStat';
import { SwissModelLinksProvider } from '../../swissModel/SwissModelLinksContext';

/**
 * The mutations of a resistance set over time, with tabs above to only show those in a range
 * of the mean proportion. Every tab says how many mutations of the set are in its range.
 *
 * Below, with the organism's `swissModel` config, a button shows all the mutations of the set on
 * their 3D structures at SWISS-MODEL, whichever tab is open.
 */
export function ResistanceResult({
    displayMutations,
    analysis,
    filter,
    granularity,
    config,
    onProportionRangeChange,
}: {
    displayMutations: string[];
    analysis: ResistanceAnalysis;
    filter: RhydbReadFilter;
    granularity: TemporalGranularity;
    config: Pick<OrganismConfigFor<'resistance'>, 'swissModel' | 'publicUrlTemplate'>;
    onProportionRangeChange: (proportionRange: ResistanceProportionRange) => void;
}) {
    const sequenceType = analysis.sequenceType;
    // The same query as the one of the mutations over time below, so it is only fetched once.
    const { data: metadata } = useOverTimeMetadata(filter, granularity, sequenceType, displayMutations);
    const counts = useMemo(
        () =>
            metadata === undefined
                ? undefined
                : countByProportionRange(metadata.overallMutations.map((entry) => entry.proportion)),
        [metadata],
    );

    const meanProportionInterval = getProportionInterval(analysis.proportionRange);

    return (
        // The SWISS-MODEL stat links the mutations above it to its project.
        <SwissModelLinksProvider>
            {/* One block, so the tabs sit right on top of the mutations over time, without the gap
                that the results have between them otherwise. */}
            <div>
                {displayMutations.length !== 0 && (
                    <ProportionRangeTabs
                        value={analysis.proportionRange}
                        counts={counts}
                        onChange={onProportionRangeChange}
                    />
                )}
                <MutationsResult
                    displayMutations={displayMutations}
                    analysis={analysis}
                    filter={filter}
                    granularity={granularity}
                    sequenceType={sequenceType}
                    meanProportionInterval={meanProportionInterval}
                />
            </div>
            {config.swissModel !== undefined && (
                <div className='mt-4'>
                    <MutationsSwissModelStat
                        displayMutations={displayMutations}
                        filter={filter}
                        granularity={granularity}
                        proteins={config.swissModel.proteins}
                        projectTitle={`W-ASAP: ${analysis.resistanceSet} resistance mutations in wastewater`}
                        publicUrlTemplate={config.publicUrlTemplate}
                        includeUnseen
                    />
                </div>
            )}
        </SwissModelLinksProvider>
    );
}
