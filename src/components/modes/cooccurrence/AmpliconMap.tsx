import { type ReactNode, type RefObject, useEffect, useRef, useState } from 'react';

import { type SequenceType } from '../../../domain/mutations';
import { ampliconWithAnchor } from '../../../externalData/fileBased/amplicons/ampliconAnchors';
import { type AmpliconsConfig } from '../../../externalData/fileBased/amplicons/ampliconsConfig';
import { type Amplicon } from '../../../externalData/fileBased/amplicons/primerBed';
import { useAmpliconAnchors } from '../../../externalData/fileBased/amplicons/useAmpliconAnchors';

// In CSS px: the map is HTML, laid out in percentages of its width, so only the positions along the
// genome stretch with it. The heights and the text stay the page's sizes.
const POOL_ROW_HEIGHT = 12;
/** Between the pools' rows. */
const ROW_GAP = 3;
/** Between neighbouring amplicons of a pool, half of it taken off each side. */
const AMPLICON_GAP = 1;
/** That an amplicon's number needs: two digits at 9px, with a little room. */
const AMPLICON_NUMBER_WIDTH = 12;

/**
 * The colours of an amplicon. Flat, without a frame: the gap between neighbours (`AMPLICON_GAP`)
 * tells them apart. Whole amplicons, primers included, are drawn, as their inserts would be too
 * narrow for the number (and the amplicons of a pool don't overlap).
 */
const AMPLICON_COLORS = {
    disabled: 'bg-gray-100 text-gray-400',
    selected: 'bg-brand-600 font-semibold text-white',
    unselected: 'bg-stone-200 text-stone-600',
};

/**
 * The primer scheme drawn along the genome, with the picked amplicon highlighted.
 *
 * The amplicons are found by the anchor of the sequence type, as in the filter panel's select (see
 * `useAmpliconAnchors`). An amplicon that can't be anchored on (no coding region under it, in the
 * amino-acid case) is greyed out.
 */
export function AmpliconMap({
    amplicons: ampliconsConfig,
    genomeAnnotationUrl,
    sequenceType,
    anchorPosition,
}: {
    amplicons: AmpliconsConfig;
    genomeAnnotationUrl?: string;
    sequenceType: SequenceType;
    /** The applied anchor; nothing is highlighted when it is no amplicon's (or there is none). */
    anchorPosition: string | undefined;
}) {
    const anchors = useAmpliconAnchors(ampliconsConfig, genomeAnnotationUrl, sequenceType);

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
                selected={ampliconWithAnchor(anchorPosition, amplicons, toAnchor)}
                toAnchor={(amplicon) => toAnchor(amplicon, amplicons)}
            />
        </MapBox>
    );
}

/** The drawing itself, without the loading (exported for tests). */
export function AmpliconTrack({
    amplicons,
    selected,
    toAnchor,
}: {
    amplicons: Amplicon[];
    selected: Amplicon | undefined;
    toAnchor: (amplicon: Amplicon) => string | null;
}) {
    // Only the first reference sequence: the multi-segment case (e.g. influenza) needs a track per segment.
    const chrom = amplicons[0]?.chrom;
    const onChrom = amplicons.filter((amplicon) => amplicon.chrom === chrom);
    const pools = [...new Set(onChrom.map(({ pool }) => pool))].sort();
    const genomeLength = Math.max(...onChrom.map(({ end }) => end));
    const percent = (position: number) => ((position - 1) / genomeLength) * 100;

    const poolY = (pool: string) => pools.indexOf(pool) * (POOL_ROW_HEIGHT + ROW_GAP);
    const height = pools.length * (POOL_ROW_HEIGHT + ROW_GAP) - ROW_GAP;

    // The amplicons' numbers show all or none, so that they don't drop out one by one as the window
    // narrows: only while the narrowest amplicon has room for one.
    const trackRef = useRef<HTMLDivElement>(null);
    const trackWidth = useWidth(trackRef);
    const narrowest = Math.min(...onChrom.map(({ start, end }) => end - start + 1));
    const showNumbers =
        trackWidth !== undefined && (narrowest / genomeLength) * trackWidth - AMPLICON_GAP >= AMPLICON_NUMBER_WIDTH;

    return (
        <div
            ref={trackRef}
            role='img'
            aria-label={selected !== undefined ? `Primer scheme, amplicon ${selected.number} picked` : 'Primer scheme'}
            className='relative'
            style={{ height: `${height}px` }}
        >
            {onChrom.map((amplicon) => {
                const anchor = toAnchor(amplicon);
                const isSelected = amplicon === selected;
                const left = percent(amplicon.start);
                const width = percent(amplicon.end + 1) - left;
                return (
                    <div
                        key={amplicon.number}
                        title={ampliconTitle(amplicon, anchor)}
                        className={`absolute flex items-center justify-center rounded-xs ${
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
                    </div>
                );
            })}
        </div>
    );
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
