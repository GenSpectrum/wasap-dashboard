import { useMemo } from 'react';
import { type To } from 'react-router-dom';

import { ClinicalSequenceCountStat } from './ClinicalSequenceCountStat';
import { ExcludedMutations } from './ExcludedMutations';
import { VariantExplorerFilter } from './VariantExplorerFilter';
import { AmpliconCooccurrenceSection } from './ampliconCooccurrence/AmpliconCooccurrenceSection';
import { isModeEnabled, type OrganismConfigFor } from '../../../config/organismConfig';
import {
    useSignatureWithoutBackground,
    type BackgroundLineage,
} from '../../../dataLayer/hooks/analyses/backgroundMutations';
import { ampliconNumbersByMutation } from '../../../externalData/fileBased/amplicons/mutationsByAmplicon';
import { useAmplicons } from '../../../externalData/fileBased/amplicons/useAmplicons';
import { getLineageSignature } from '../../../externalData/fileBased/lineageTree/lineageTree';
import {
    getFromDateForTimeFrame,
    isVariantSelected,
    useVariantSignature,
} from '../../../externalData/lapis/useVariantSignature';
import { predefinedLineage } from '../../../pageState/analysisFilter';
import { CooccurrencePageStateHandler } from '../../../pageState/handlers/CooccurrencePageStateHandler';
import { VariantExplorerPageStateHandler } from '../../../pageState/handlers/VariantExplorerPageStateHandler';
import { usePageState } from '../../../pageState/usePageState';
import { FilterSidebar } from '../../filterSidebar/FilterSidebar';
import { ModePageLayout } from '../../layout/ModePageLayout';
import { NothingSelected } from '../../layout/NothingSelected';
import { useOrganismLayoutContext } from '../../layout/OrganismLayout';
import { useRhydbReadFilter } from '../../layout/useRhydbReadFilter';
import { MutationsResult } from '../../mutations/MutationsResult';
import { MutationsSwissModelStat } from '../../swissModel/MutationsSwissModelStat';
import { SwissModelLinksProvider } from '../../swissModel/SwissModelLinksContext';
import { ErrorDisplay } from '../../ui/ErrorDisplay';
import { LoadingDisplay } from '../../ui/LoadingDisplay';
import { TitledPanel } from '../../ui/TitledPanel';

/** No mutations are left out by their mean proportion here: the sidebar has the mutations to exclude instead. */
const ALL_MEAN_PROPORTIONS = { min: 0, max: 1 };

export function VariantExplorerPage({ config }: { config: OrganismConfigFor<'variant'> }) {
    const pageStateHandler = useMemo(() => new VariantExplorerPageStateHandler(config), [config]);
    const {
        pageState: { base, analysis },
        setPageState,
    } = usePageState(pageStateHandler);
    const { lineageTree } = useOrganismLayoutContext();
    const amplicons = useAmplicons(config.amplicons);
    const { filter, isPending: isFilterPending } = useRhydbReadFilter(base.locationNames);
    const signature = useVariantSignature(config, analysis, lineageTree);

    // Opens an amplicon in the co-occurrence mode, to see all of its variable positions there, with
    // the variant added to the mode's default panel, to tell which patterns are the variant's.
    const variantName = analysis.signatureType === 'computed' ? analysis.variant : predefinedLineage(analysis.variant);
    const cooccurrenceModeLink = isModeEnabled(config, 'cooccurrence')
        ? (anchorPosition: string): To => {
              const defaultPanel = config.filterDefaults.cooccurrence.panel ?? [];
              const panel =
                  variantName === undefined || defaultPanel.includes(variantName)
                      ? defaultPanel
                      : [...defaultPanel, variantName];
              return new CooccurrencePageStateHandler(config).linkTo(base, {
                  sequenceType: 'nucleotide',
                  anchorPosition,
                  panel,
              });
          }
        : undefined;
    const backgroundLineages = useMemo(
        () =>
            (analysis.backgroundLineages ?? []).flatMap((name): BackgroundLineage[] => {
                const lineage = lineageTree?.lineages.get(name);
                if (lineage === undefined) {
                    return [];
                }
                const { nucleotide, aminoAcid } = getLineageSignature(lineage);
                return [{ name, mutations: analysis.sequenceType === 'nucleotide' ? nucleotide : aminoAcid }];
            }),
        [analysis.backgroundLineages, analysis.sequenceType, lineageTree],
    );
    const exclusionOptions = useMemo(
        () => ({
            excludeNearlyFixed: analysis.excludeNearlyFixed !== false,
            excludeDeletions: analysis.excludeDeletions !== false,
        }),
        [analysis.excludeNearlyFixed, analysis.excludeDeletions],
    );
    const { data, isPending, error } = useSignatureWithoutBackground(
        signature.data,
        backgroundLineages,
        exclusionOptions,
        filter,
        base.granularity,
        analysis.sequenceType,
    );
    const { clinicalLapis, swissModel } = config;

    // Each section shows its own placeholder until what it needs is in: the signature, from the
    // clinical sequences, comes first; the mutations left after the background ones are taken out
    // of it, which need its mean proportions in the wastewater data, later.
    const resultError = signature.error ?? error;
    const isResultPending = signature.isPending || isPending || isFilterPending;
    const lineageForJaccard = signature.data?.lineageForJaccard;
    const jaccardLineage = analysis.signatureType === 'computed' ? analysis.variant : lineageForJaccard;

    const clinicalLapisProps = {
        analysis,
        clinicalLapisBaseUrl: clinicalLapis.lapisBaseUrl,
        clinicalLapisLineageField: clinicalLapis.lineageField,
        clinicalLapisDateField: clinicalLapis.dateField,
        warningThreshold: config.clinicalSequenceCountWarningThreshold,
    };

    return (
        <ModePageLayout
            mode='variant'
            sidebar={
                <FilterSidebar
                    withMeanProportion={false}
                    pageStateHandler={pageStateHandler}
                    base={base}
                    analysis={analysis}
                    setPageState={setPageState}
                >
                    {(draft, setDraft) => (
                        <VariantExplorerFilter
                            pageState={draft}
                            setPageState={setDraft}
                            clinicalSequenceLapisBaseUrl={clinicalLapis.lapisBaseUrl}
                            clinicalSequenceLapisLineageField={clinicalLapis.lineageField}
                            lineageTree={lineageTree}
                        />
                    )}
                </FilterSidebar>
            }
        >
            {!isVariantSelected(analysis) ? (
                <NothingSelected title='No variant selected'>
                    Please select a variant from the filter panel.
                </NothingSelected>
            ) : (
                // The SWISS-MODEL stat links the mutations above it to its project.
                <SwissModelLinksProvider>
                    <div className='space-y-4'>
                        {resultError !== null ? (
                            <ErrorDisplay error={resultError} />
                        ) : isResultPending || data === undefined ? (
                            <TitledPanel title='Mutations' info={<MutationsInfo />} boxed={false}>
                                <div className='h-48'>
                                    <LoadingDisplay />
                                </div>
                            </TitledPanel>
                        ) : (
                            <MutationsResult
                                displayMutations={data.displayMutations}
                                jaccardIndices={data.jaccardIndices}
                                analysis={analysis}
                                filter={filter}
                                granularity={base.granularity}
                                sequenceType={analysis.sequenceType}
                                meanProportionInterval={ALL_MEAN_PROPORTIONS}
                                ampliconsByMutation={
                                    amplicons.data === undefined || analysis.sequenceType !== 'nucleotide'
                                        ? undefined
                                        : ampliconNumbersByMutation(data.displayMutations, amplicons.data)
                                }
                                title='Mutations'
                                info={<MutationsInfo />}
                            />
                        )}
                        {config.amplicons !== undefined &&
                            analysis.sequenceType === 'nucleotide' &&
                            resultError === null && (
                                <AmpliconCooccurrenceSection
                                    amplicons={config.amplicons}
                                    cooccurrenceModeLink={cooccurrenceModeLink}
                                    filter={filter}
                                    granularity={base.granularity}
                                    candidateMutations={isResultPending ? undefined : data?.candidateMutations}
                                    minJaccard={analysis.minJaccard}
                                    jaccardSource={
                                        jaccardLineage === undefined
                                            ? undefined
                                            : {
                                                  lapisBaseUrl: clinicalLapis.lapisBaseUrl,
                                                  lineageQuery: `${clinicalLapis.lineageField}=${jaccardLineage}`,
                                                  dateField: clinicalLapis.dateField,
                                                  dateFrom: getFromDateForTimeFrame(analysis.timeFrame),
                                              }
                                    }
                                />
                            )}
                        <div className='flex flex-wrap items-stretch gap-4'>
                            {analysis.signatureType === 'computed' && analysis.variant !== undefined && (
                                <ClinicalSequenceCountStat
                                    {...clinicalLapisProps}
                                    lineage={analysis.variant}
                                    title={`Clinical sequences for ${analysis.variant}`}
                                    descriptionStart={`The number of clinical sequences for ${analysis.variant}`}
                                    warningMessage='. Clinical signature calculation with this few sequences is not recommended.'
                                />
                            )}
                            {analysis.signatureType === 'predefined' && lineageForJaccard !== undefined && (
                                <ClinicalSequenceCountStat
                                    {...clinicalLapisProps}
                                    lineage={lineageForJaccard}
                                    title='Jaccard index'
                                    descriptionStart={`Clinical sequences for ${lineageForJaccard}`}
                                    warningMessage='. Low sequence count may lead to unreliable Jaccard scores.'
                                    zeroMessage='. No sequences found — min. Jaccard filter was not applied.'
                                />
                            )}
                            {swissModel !== undefined &&
                                analysis.sequenceType === 'amino acid' &&
                                variantName !== undefined && (
                                    <MutationsSwissModelStat
                                        displayMutations={
                                            resultError === null && !isResultPending
                                                ? data?.displayMutations
                                                : undefined
                                        }
                                        filter={filter}
                                        granularity={base.granularity}
                                        proteins={swissModel.proteins}
                                        projectTitle={`W-ASAP: ${variantName} in wastewater`}
                                        publicUrlTemplate={config.publicUrlTemplate}
                                    />
                                )}
                        </div>
                        {resultError === null && (
                            <ExcludedMutations
                                mutations={isResultPending ? undefined : data?.excludedMutations}
                                backgroundLineages={backgroundLineages.map(({ name }) => name)}
                                sequenceType={analysis.sequenceType}
                            />
                        )}
                    </div>
                </SwissModelLinksProvider>
            )}
        </ModePageLayout>
    );
}

function MutationsInfo() {
    return (
        <div className='w-96 max-w-full space-y-2 text-sm font-normal text-gray-700'>
            <p className='text-gray-500 italic'>
                Mutation proportion over time. The cells show whether the mutation position has coverage and how much,
                and then also how often the mutation occurs at that position.
            </p>
            <p>
                Shows whether the variant is in the wastewater and how its share changes: its mutations rise and fall
                together.
            </p>
        </div>
    );
}
