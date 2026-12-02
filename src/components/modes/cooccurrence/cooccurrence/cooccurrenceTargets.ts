import { type PositionTarget } from '../../../../dataLayer/queries/mutationsOverTime';
import { type SequenceType } from '../../../../domain/mutations';
import { type PositionToken } from '../../../inputs/positionFilter/parsePositionToken';

/**
 * The positions to query for the typed positions, and their labels, in the same order. Duplicates
 * (e.g. from a hand-edited URL) are left out.
 */
export function cooccurrenceTargets(
    tokens: readonly PositionToken[],
    sequenceType: SequenceType,
    nucleotideSequence: string,
): { targets: PositionTarget[]; labels: string[] } {
    const unique = [...new Map(tokens.map((token) => [token.label, token])).values()];
    return {
        targets: unique.map((token) => ({
            // An amino acid token always has its gene (`parsePositionToken`).
            sequenceName: sequenceType === 'nucleotide' ? nucleotideSequence : token.segment!,
            position: token.position,
        })),
        labels: unique.map((token) => token.label),
    };
}
