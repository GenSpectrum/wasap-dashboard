import { type AmpliconsConfig } from './ampliconsConfig';
import { type Amplicon } from './primerBed';
import { ampliconAnchor, samplingPositions } from './samplingPositions';
import { type SequenceType } from '../../../domain/mutations';
import { codonAnchorFor, type GeneRange } from '../genome/geneAnnotation';

/**
 * The anchor position token the co-occurrence mode finds an amplicon by (its `anchorPosition`), or
 * `null` for an amplicon that can't be anchored on (no coding region under it, in the amino-acid
 * case).
 */
export type AmpliconAnchor = (amplicon: Amplicon, allAmplicons: readonly Amplicon[]) => string | null;

/** The gene:codon of an amplicon's core midpoint, `null` without a coding region there. */
export function aminoAcidAmpliconAnchor(genes: readonly GeneRange[]): AmpliconAnchor {
    return (amplicon, allAmplicons) => {
        const [position] = samplingPositions(amplicon, allAmplicons, 1);
        const anchor = codonAnchorFor(position, genes);
        return anchor === null ? null : `${anchor.segment}:${anchor.position}`;
    };
}

/**
 * The anchor of the sequence type: a nucleotide position (`ampliconAnchor`), or a gene:codon, which
 * needs the gene annotation (`undefined` without it).
 */
export function ampliconAnchorFor(
    sequenceType: SequenceType,
    genes: readonly GeneRange[] | undefined,
): AmpliconAnchor | undefined {
    if (sequenceType === 'nucleotide') {
        return ampliconAnchor;
    }
    return genes !== undefined ? aminoAcidAmpliconAnchor(genes) : undefined;
}

/**
 * Whether amplicons of the primer scheme can be picked to anchor on, rather than an anchor typed in:
 * with a primer scheme, and for amino acids also a gene annotation to place them on.
 */
export function canPickAmplicons(
    sequenceType: SequenceType,
    amplicons: AmpliconsConfig | undefined,
    genomeAnnotationUrl: string | undefined,
): amplicons is AmpliconsConfig {
    return amplicons !== undefined && (sequenceType === 'nucleotide' || genomeAnnotationUrl !== undefined);
}

/** The amplicon with the anchor, if any: none for no anchor, or one typed in that no amplicon has. */
export function ampliconWithAnchor(
    anchor: string | undefined,
    amplicons: readonly Amplicon[],
    toAnchor: AmpliconAnchor,
): Amplicon | undefined {
    return anchor === undefined ? undefined : amplicons.find((amplicon) => toAnchor(amplicon, amplicons) === anchor);
}

/**
 * The anchor of the same amplicon under the other sequence type, so switching it keeps the pick.
 * `undefined` (nothing picked) when the anchor isn't an amplicon's (typed in by hand), the amplicon
 * has no coding region, or the amplicons or gene annotation aren't loaded.
 */
export function translateAmpliconAnchor(
    anchor: string | undefined,
    fromAnchor: AmpliconAnchor | undefined,
    toAnchor: AmpliconAnchor | undefined,
    amplicons: readonly Amplicon[] | undefined,
): string | undefined {
    if (fromAnchor === undefined || toAnchor === undefined || amplicons === undefined) {
        return undefined;
    }
    const amplicon = ampliconWithAnchor(anchor, amplicons, fromAnchor);
    return (amplicon !== undefined ? toAnchor(amplicon, amplicons) : null) ?? undefined;
}
