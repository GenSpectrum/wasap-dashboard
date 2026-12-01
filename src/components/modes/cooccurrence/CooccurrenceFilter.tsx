import { type FC, useState } from 'react';

import { type OrganismConfigFor } from '../../../config/organismConfig';
import { MAX_COOCCURRENCE_POSITIONS } from '../../../dataLayer/hooks/analyses/cooccurrence';
import { type SequenceType } from '../../../domain/mutations';
import {
    ampliconAnchorFor,
    ampliconWithAnchor,
    canPickAmplicons,
    translateAmpliconAnchor,
} from '../../../externalData/fileBased/amplicons/ampliconAnchors';
import { useAmpliconAnchors } from '../../../externalData/fileBased/amplicons/useAmpliconAnchors';
import { useAmplicons } from '../../../externalData/fileBased/amplicons/useAmplicons';
import { useGeneAnnotation } from '../../../externalData/fileBased/genome/useGeneAnnotation';
import { type LineageTree } from '../../../externalData/fileBased/lineageTree/lineageTree';
import {
    DEFAULT_ENTROPY_CUTOFF_BITS,
    POSITION_SOURCE,
    effectivePositionSource,
    type PositionSource,
    type CooccurrenceAnalysis,
} from '../../../pageState/analysisFilter';
import { FilterSection } from '../../filterSidebar/FilterSection';
import { LabeledField } from '../../inputs/LabeledField';
import { LineageTreeCombobox } from '../../inputs/LineageTreeCombobox';
import { NumericInput } from '../../inputs/NumericInput';
import { SegmentedSelect } from '../../inputs/SegmentedSelect';
import { SequenceTypeSelector } from '../../inputs/SequenceTypeSelector';
import { TabbedPanel } from '../../inputs/TabbedPanel';
import { PositionFilter } from '../../inputs/positionFilter/PositionFilter';
import { parsePositionToken } from '../../inputs/positionFilter/parsePositionToken';

const MIN_SHARE_OPTIONS = [
    { value: 0, label: '–', title: 'None' },
    { value: 0.001, label: '0.1%' },
    { value: 0.01, label: '1%' },
    { value: 0.1, label: '10%' },
];

export function CooccurrenceFilter({
    pageState,
    setPageState,
    config,
    lineageTree,
}: {
    pageState: CooccurrenceAnalysis;
    setPageState: (newState: CooccurrenceAnalysis) => void;
    config: OrganismConfigFor<'cooccurrence'>;
    /** For the panel-of-lineages match, when the organism has a lineage tree. */
    lineageTree?: LineageTree;
}) {
    const positionSource = effectivePositionSource(pageState);
    const defaultPanel = config.filterDefaults.cooccurrence.panel ?? [];
    const missingDefaultLineages = defaultPanel.filter((lineage) => !(pageState.panel ?? []).includes(lineage));
    // Both cached, so loading them here too costs nothing extra: they carry the picked amplicon over
    // when the sequence type changes.
    const { data: amplicons } = useAmplicons(config.amplicons);
    const genomeAnnotationUrl = config.lineageTree?.genomeAnnotationUrl;
    const { data: genes } = useGeneAnnotation(config.amplicons !== undefined ? genomeAnnotationUrl : undefined);

    return (
        <>
            <SequenceTypeSelector
                value={pageState.sequenceType}
                onChange={(sequenceType) => {
                    if (sequenceType === pageState.sequenceType) {
                        return;
                    }
                    setPageState({
                        ...pageState,
                        sequenceType,
                        positions: undefined,
                        anchorPosition: translateAmpliconAnchor(
                            pageState.anchorPosition,
                            ampliconAnchorFor(pageState.sequenceType, genes),
                            ampliconAnchorFor(sequenceType, genes),
                            amplicons,
                        ),
                    });
                }}
            />
            <FilterSection title='Positions'>
                <TabbedPanel<PositionSource>
                    label='Positions from'
                    value={positionSource}
                    options={[
                        { value: POSITION_SOURCE.amplicon, label: 'Amplicon' },
                        { value: POSITION_SOURCE.manual, label: 'List' },
                    ]}
                    onChange={(newSource) => setPageState({ ...pageState, positionSource: newSource })}
                >
                    {positionSource === POSITION_SOURCE.amplicon ? (
                        <>
                            {canPickAmplicons(pageState.sequenceType, config.amplicons, genomeAnnotationUrl) ? (
                                <AmpliconSelect
                                    amplicons={config.amplicons}
                                    genomeAnnotationUrl={genomeAnnotationUrl}
                                    sequenceType={pageState.sequenceType}
                                    value={pageState.anchorPosition}
                                    onChange={(anchorPosition) => setPageState({ ...pageState, anchorPosition })}
                                />
                            ) : (
                                <AnchorPositionInput
                                    sequenceType={pageState.sequenceType}
                                    value={pageState.anchorPosition}
                                    onChange={(anchorPosition) => setPageState({ ...pageState, anchorPosition })}
                                />
                            )}
                            <NumericInput
                                label='Entropy cutoff (bits)'
                                info={
                                    <div className='w-80 max-w-full space-y-2 text-sm font-normal text-gray-700'>
                                        <p className='text-gray-500 italic'>
                                            Only positions in the amplicon whose Shannon entropy is above this cutoff
                                            are included. At 0 bits, all reads have the same base at a position; at 1
                                            bit, the reads are split evenly between two.
                                        </p>
                                        <p>
                                            Lower it to see more positions, raise it to see only the most variable ones.
                                            At most the {MAX_COOCCURRENCE_POSITIONS} most variable positions are used.
                                        </p>
                                    </div>
                                }
                                value={pageState.entropyCutoff ?? DEFAULT_ENTROPY_CUTOFF_BITS}
                                min={0}
                                max={2}
                                step={0.05}
                                onChange={(entropyCutoff) => setPageState({ ...pageState, entropyCutoff })}
                            />
                        </>
                    ) : (
                        <PositionFilter
                            sequenceType={pageState.sequenceType}
                            initialValue={pageState.positions}
                            onPositionsChange={(positions) => setPageState({ ...pageState, positions })}
                        />
                    )}
                </TabbedPanel>
            </FilterSection>
            {lineageTree !== undefined && (
                <FilterSection
                    title='Lineages of interest'
                    info={
                        <div className='w-80 max-w-full space-y-2 text-sm font-normal text-gray-700'>
                            <p className='text-gray-500 italic'>
                                Adds a Panel match column: the lineages of the panel whose signature has exactly the
                                row&apos;s pattern at these positions. Only with the amplicon source.
                            </p>
                            <p>Patterns that no lineage of the panel explains stand out.</p>
                        </div>
                    }
                >
                    <div>
                        <LineageTreeCombobox
                            lineageTree={lineageTree}
                            multiSelect={true}
                            value={pageState.panel ?? []}
                            onChange={(panel) => setPageState({ ...pageState, panel })}
                            placeholderText='Add a lineage'
                        />
                        {defaultPanel.length > 0 && (
                            <button
                                type='button'
                                className='hover:text-brand-700 mt-1 block cursor-pointer text-sm underline disabled:cursor-default disabled:text-gray-400 disabled:no-underline'
                                disabled={missingDefaultLineages.length === 0}
                                onClick={() =>
                                    setPageState({
                                        ...pageState,
                                        panel: [...(pageState.panel ?? []), ...missingDefaultLineages],
                                    })
                                }
                            >
                                Include default panel
                            </button>
                        )}
                    </div>
                </FilterSection>
            )}
            <FilterSection title='Display'>
                <SegmentedSelect
                    label='Min. share'
                    value={pageState.minShare ?? 0}
                    options={MIN_SHARE_OPTIONS}
                    onChange={(minShare) => setPageState({ ...pageState, minShare })}
                />
            </FilterSection>
        </>
    );
}

/**
 * Picks a known amplicon of the organism's primer scheme, as the anchor of the sequence type (see
 * `useAmpliconAnchors`). An amplicon that can't be anchored on (no coding region under it, in the
 * amino-acid case) is shown but disabled.
 */
const AmpliconSelect: FC<{
    amplicons: NonNullable<OrganismConfigFor<'cooccurrence'>['amplicons']>;
    genomeAnnotationUrl: string | undefined;
    sequenceType: SequenceType;
    value: string | undefined;
    onChange: (value: string) => void;
}> = ({ amplicons: ampliconsConfig, genomeAnnotationUrl, sequenceType, value, onChange }) => {
    const anchors = useAmpliconAnchors(ampliconsConfig, genomeAnnotationUrl, sequenceType);

    if (anchors.status === 'pending') {
        return (
            <LabeledField label='Amplicon'>
                <span className='text-sm text-gray-500'>Loading the primer scheme…</span>
            </LabeledField>
        );
    }
    if (anchors.status === 'error') {
        return (
            <LabeledField label='Amplicon'>
                <span className='text-sm text-red-600'>{anchors.message}</span>
            </LabeledField>
        );
    }

    const { amplicons, toAnchor } = anchors;
    const selected = ampliconWithAnchor(value, amplicons, toAnchor);

    return (
        <LabeledField label='Amplicon'>
            <select
                className='select w-full'
                value={selected?.number ?? ''}
                onChange={(event) => {
                    const amplicon = amplicons.find((candidate) => candidate.number === Number(event.target.value));
                    const anchor = amplicon !== undefined ? toAnchor(amplicon, amplicons) : null;
                    if (anchor !== null) {
                        onChange(anchor);
                    }
                }}
            >
                <option value='' disabled>
                    Select an amplicon
                </option>
                {amplicons.map((amplicon) => {
                    const anchor = toAnchor(amplicon, amplicons);
                    return (
                        <option key={amplicon.number} value={amplicon.number} disabled={anchor === null}>
                            Amplicon {amplicon.number} ({amplicon.insertStart.toLocaleString()}–
                            {amplicon.insertEnd.toLocaleString()}){anchor === null ? ' — no coding region' : ''}
                        </option>
                    );
                })}
            </select>
        </LabeledField>
    );
};

/** A single bare position, e.g. `501` (nucleotide) or `S:501` (amino acid) — see `parsePositionToken`. */
const AnchorPositionInput: FC<{
    sequenceType: SequenceType;
    value: string | undefined;
    onChange: (value: string) => void;
}> = ({ sequenceType, value, onChange }) => {
    const [inputValue, setInputValue] = useState(value ?? '');
    const [showErrorIndicator, setShowErrorIndicator] = useState(false);

    const commit = (raw: string) => {
        const parsed = parsePositionToken(raw, sequenceType);
        if (parsed === null) {
            setShowErrorIndicator(raw.trim() !== '');
            return;
        }
        setInputValue(parsed.label);
        setShowErrorIndicator(false);
        onChange(parsed.label);
    };

    return (
        <LabeledField label='Anchor position'>
            <input
                className={`input w-full ${showErrorIndicator ? 'input-error' : ''}`}
                placeholder={sequenceType === 'nucleotide' ? 'e.g. 23403' : 'e.g. S:501'}
                value={inputValue}
                onChange={(event) => {
                    setInputValue(event.target.value);
                    setShowErrorIndicator(false);
                }}
                onBlur={(event) => commit(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                        commit(inputValue);
                    }
                }}
            />
        </LabeledField>
    );
};
