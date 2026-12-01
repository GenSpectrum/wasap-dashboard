import { type KeyboardEvent, type ReactNode, type RefObject, useEffect, useRef, useState } from 'react';

import { type SequenceType } from '../../../domain/mutations';
import { ampliconWithAnchor } from '../../../externalData/fileBased/amplicons/ampliconAnchors';
import { type AmpliconsConfig } from '../../../externalData/fileBased/amplicons/ampliconsConfig';
import { type Amplicon } from '../../../externalData/fileBased/amplicons/primerBed';
import { useAmpliconAnchors } from '../../../externalData/fileBased/amplicons/useAmpliconAnchors';
import { type GeneRange } from '../../../externalData/fileBased/genome/geneAnnotation';
import { useGeneAnnotation } from '../../../externalData/fileBased/genome/useGeneAnnotation';

// In CSS px: the map is HTML, laid out in percentages of its width, so only the positions along the
// genome stretch with it. The heights and the text stay the page's sizes.
const POOL_ROW_HEIGHT = 12;
const GENE_ROW_HEIGHT = 18;
/** Between the rows: the pools' and the genes'. */
const ROW_GAP = 3;
/** Between neighbouring amplicons of a pool, half of it taken off each side. */
const AMPLICON_GAP = 1;
/** That an amplicon's number needs: two digits at 9px, with a little room. */
const AMPLICON_NUMBER_WIDTH = 12;
/** That a gene's name needs: about 6.2px a character at 10px, medium, plus a little room. */
const geneLabelWidth = (name: string) => name.length * 6.2 + 4;

/**
 * The colours of an amplicon. Flat, without a frame: the gap between neighbours (`AMPLICON_GAP`)
 * tells them apart. Whole amplicons, primers included, are drawn, as their inserts would be too
 * narrow for the number (and the amplicons of a pool don't overlap).
 */
const AMPLICON_COLORS = {
    disabled: 'cursor-default bg-gray-100 text-gray-400',
    selected: 'bg-brand-600 font-semibold text-white',
    unselected: 'cursor-pointer bg-stone-200 text-stone-600 hover:bg-brand-200',
};

/**
 * Cycled through along the genome, so neighbouring genes tell apart: Paul Tol's "muted" palette,
 * slightly lightened, as in the mock-up of GenSpectrum/wasap-dashboard#180. The name is white on the
 * dark ones. Literal, for Tailwind to find.
 */
const GENE_COLORS = [
    { bar: 'bg-[#5b4e9a]', label: 'text-white' }, // indigo
    { bar: 'bg-[#458e5c]', label: 'text-white' }, // green
    { bar: 'bg-[#9dd3ef]', label: 'text-stone-900' }, // cyan
    { bar: 'bg-[#69b6a9]', label: 'text-stone-900' }, // teal
    { bar: 'bg-[#aaaa5f]', label: 'text-stone-900' }, // olive
    { bar: 'bg-[#e2d492]', label: 'text-stone-900' }, // sand
    { bar: 'bg-[#d3828f]', label: 'text-stone-900' }, // rose
    { bar: 'bg-[#9b5075]', label: 'text-white' }, // wine
    { bar: 'bg-[#b668a9]', label: 'text-white' }, // purple
];

/**
 * The primer scheme drawn along the genome, with the picked amplicon highlighted, above the genes
 * when there is a gene annotation. Clicking an amplicon picks it, the same as the amplicon select of
 * the filter panel does, but straight away (it writes the URL, not the filter panel's draft).
 *
 * The amplicons are found by the anchor of the sequence type, as in the filter panel's select (see
 * `useAmpliconAnchors`). An amplicon that can't be anchored on (no coding region under it, in the
 * amino-acid case) is greyed out, and can't be picked.
 */
export function AmpliconMap({
    amplicons: ampliconsConfig,
    genomeAnnotationUrl,
    sequenceType,
    anchorPosition,
    onSelect,
}: {
    amplicons: AmpliconsConfig;
    genomeAnnotationUrl?: string;
    sequenceType: SequenceType;
    /** The applied anchor; nothing is highlighted when it is no amplicon's (or there is none). */
    anchorPosition: string | undefined;
    onSelect: (anchorPosition: string) => void;
}) {
    const anchors = useAmpliconAnchors(ampliconsConfig, genomeAnnotationUrl, sequenceType);
    // To draw, for either sequence type; the same query as the amino-acid anchors', so loaded once.
    const genes = useGeneAnnotation(genomeAnnotationUrl);

    if (anchors.status === 'pending') {
        return (
            <MapBox>
                <span className='text-sm text-gray-500'>Loading the primer scheme…</span>
            </MapBox>
        );
    }
    if (anchors.status === 'error') {
        return (
            <MapBox>
                <span className='text-sm text-red-600'>{anchors.message}</span>
            </MapBox>
        );
    }

    const { amplicons, toAnchor } = anchors;
    return (
        <MapBox>
            <AmpliconTrack
                amplicons={amplicons}
                genes={genes.data}
                selected={ampliconWithAnchor(anchorPosition, amplicons, toAnchor)}
                toAnchor={(amplicon) => toAnchor(amplicon, amplicons)}
                onSelect={onSelect}
            />
        </MapBox>
    );
}

/** The drawing itself, without the loading (exported for tests). */
export function AmpliconTrack({
    amplicons,
    genes,
    selected,
    toAnchor,
    onSelect,
}: {
    amplicons: Amplicon[];
    /** Drawn under the amplicons; none without (or while loading or failed to). */
    genes: GeneRange[] | undefined;
    selected: Amplicon | undefined;
    toAnchor: (amplicon: Amplicon) => string | null;
    onSelect: (anchorPosition: string) => void;
}) {
    // Only the first reference sequence: the multi-segment case (e.g. influenza) needs a track per segment.
    const chrom = amplicons[0]?.chrom;
    const onChrom = amplicons.filter((amplicon) => amplicon.chrom === chrom);
    const pools = [...new Set(onChrom.map(({ pool }) => pool))].sort();
    const genomeLength = Math.max(...onChrom.map(({ end }) => end), ...(genes ?? []).map(({ end }) => end));
    const percent = (position: number) => ((position - 1) / genomeLength) * 100;

    // The amplicons on top, the genes below them.
    const poolY = (pool: string) => pools.indexOf(pool) * (POOL_ROW_HEIGHT + ROW_GAP);
    const poolsHeight = pools.length * (POOL_ROW_HEIGHT + ROW_GAP) - ROW_GAP;
    const geneY = poolsHeight + ROW_GAP;
    const height = genes !== undefined ? geneY + GENE_ROW_HEIGHT : poolsHeight;
    const genesInOrder = [...(genes ?? [])].sort((a, b) => a.start - b.start);

    // The amplicons' numbers show all or none, so that they don't drop out one by one as the window
    // narrows: only while the narrowest amplicon has room for one.
    const trackRef = useRef<HTMLDivElement>(null);
    const trackWidth = useWidth(trackRef);
    const narrowest = Math.min(...onChrom.map(({ start, end }) => end - start + 1));
    const showNumbers =
        trackWidth !== undefined && (narrowest / genomeLength) * trackWidth - AMPLICON_GAP >= AMPLICON_NUMBER_WIDTH;

    // A toolbar with one tab stop, rather than one for each of ~100 amplicons: the arrow keys move
    // between them, Enter or Space picks one. The tab stop is where the focus last was, else the pick.
    const buttons = useRef<(HTMLButtonElement | null)[]>([]);
    const [focusIndex, setFocusIndex] = useState<number>();
    const tabStop =
        focusIndex ??
        Math.max(
            onChrom.findIndex((amplicon) => amplicon === selected),
            0,
        );
    const moveFocus = (event: KeyboardEvent) => {
        const target = { ArrowLeft: tabStop - 1, ArrowRight: tabStop + 1, Home: 0, End: onChrom.length - 1 }[event.key];
        if (target === undefined) {
            return;
        }
        event.preventDefault();
        buttons.current[Math.min(Math.max(target, 0), onChrom.length - 1)]?.focus();
    };

    return (
        <div ref={trackRef} className='relative' style={{ height: `${height}px` }}>
            <div
                role='toolbar'
                aria-label='Amplicons'
                className='absolute inset-x-0 top-0'
                style={{ height: `${poolsHeight}px` }}
                onKeyDown={moveFocus}
            >
                {onChrom.map((amplicon, index) => {
                    const anchor = toAnchor(amplicon);
                    const isSelected = amplicon === selected;
                    const left = percent(amplicon.start);
                    const width = percent(amplicon.end + 1) - left;
                    return (
                        <button
                            key={amplicon.number}
                            ref={(button) => {
                                buttons.current[index] = button;
                            }}
                            type='button'
                            tabIndex={index === tabStop ? 0 : -1}
                            aria-pressed={isSelected}
                            // Not `disabled`: it stays in the arrow keys' way, and keeps its tooltip.
                            aria-disabled={anchor === null || undefined}
                            aria-label={ampliconLabel(amplicon, anchor, genes)}
                            title={ampliconTitle(amplicon, anchor)}
                            onFocus={() => setFocusIndex(index)}
                            onClick={anchor === null ? undefined : () => onSelect(anchor)}
                            className={`focus-visible:outline-brand-700 absolute flex items-center justify-center rounded-xs focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 ${
                                AMPLICON_COLORS[anchor === null ? 'disabled' : isSelected ? 'selected' : 'unselected']
                            }`}
                            style={{
                                left: `calc(${left}% + ${AMPLICON_GAP / 2}px)`,
                                width: `calc(${width}% - ${AMPLICON_GAP}px)`,
                                top: `${poolY(amplicon.pool)}px`,
                                height: `${POOL_ROW_HEIGHT}px`,
                            }}
                        >
                            {showNumbers && <span className='text-[9px] leading-none'>{amplicon.number}</span>}
                        </button>
                    );
                })}
            </div>
            {/* Hidden from screen readers: the amplicons' labels name the genes under them. */}
            <div aria-hidden='true' className='absolute inset-x-0' style={{ top: `${geneY}px` }}>
                {genesInOrder.map((gene, index) => {
                    const left = percent(gene.start);
                    const width = percent(gene.end) - left;
                    const colors = GENE_COLORS[index % GENE_COLORS.length];
                    // Named only where its bar has room for it, else only in the tooltip.
                    const showName =
                        trackWidth !== undefined && (width / 100) * trackWidth >= geneLabelWidth(gene.name);
                    return (
                        <div
                            key={gene.name}
                            title={gene.name}
                            className={`absolute flex items-center justify-center overflow-hidden ${colors.bar}`}
                            style={{
                                left: `${left}%`,
                                width: `${width}%`,
                                height: `${GENE_ROW_HEIGHT}px`,
                            }}
                        >
                            {showName && (
                                <span
                                    className={`text-[10px] leading-none font-medium whitespace-nowrap ${colors.label}`}
                                >
                                    {gene.name}
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

/** What a screen reader calls an amplicon: its number, the genes under its insert, if it can't be picked. */
function ampliconLabel(amplicon: Amplicon, anchor: string | null, genes: GeneRange[] | undefined): string {
    const under = (genes ?? [])
        .filter((gene) => gene.start <= amplicon.insertEnd && gene.end >= amplicon.insertStart)
        .map(({ name }) => name);
    return [
        `Amplicon ${amplicon.number}`,
        ...(under.length > 0 ? [`in ${under.join(', ')}`] : []),
        ...(anchor === null ? ['no coding region'] : []),
    ].join(', ');
}

function ampliconTitle(amplicon: Amplicon, anchor: string | null): string {
    const insert = `${amplicon.insertStart.toLocaleString()}–${amplicon.insertEnd.toLocaleString()}`;
    return `Amplicon ${amplicon.number} (${insert})${anchor === null ? ' — no coding region' : ''}`;
}

/** The width of an element in px, kept up to date as it changes; `undefined` until it is laid out. */
function useWidth(ref: RefObject<HTMLElement | null>): number | undefined {
    const [width, setWidth] = useState<number>();
    useEffect(() => {
        const element = ref.current;
        if (element === null) {
            return;
        }
        const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
        observer.observe(element);
        return () => observer.disconnect();
    }, [ref]);
    return width;
}

/** The box of the map, like `TitledPanel`'s but without a title: the map speaks for itself. */
function MapBox({ children }: { children: ReactNode }) {
    return <div className='overflow-x-auto border border-stone-300 bg-white p-3'>{children}</div>;
}
