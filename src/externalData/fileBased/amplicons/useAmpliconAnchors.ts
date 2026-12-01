import { ampliconAnchorFor, type AmpliconAnchor } from './ampliconAnchors';
import { type AmpliconsConfig } from './ampliconsConfig';
import { type Amplicon } from './primerBed';
import { useAmplicons } from './useAmplicons';
import { type SequenceType } from '../../../domain/mutations';
import { useGeneAnnotation } from '../genome/useGeneAnnotation';

export type AmpliconAnchors =
    | { status: 'pending' }
    | { status: 'error'; message: string }
    | { status: 'success'; amplicons: Amplicon[]; toAnchor: AmpliconAnchor };

/**
 * The amplicons of the primer scheme, with the anchor of the sequence type to find them by (see
 * `ampliconAnchorFor`). Loads the gene annotation only for amino acids, which are anchored on it.
 * Both are cached, so every picker of amplicons can use this. Without a gene annotation, amino acids
 * stay pending: check `canPickAmplicons` first.
 */
export function useAmpliconAnchors(
    config: AmpliconsConfig,
    genomeAnnotationUrl: string | undefined,
    sequenceType: SequenceType,
): AmpliconAnchors {
    const amplicons = useAmplicons(config);
    const genes = useGeneAnnotation(sequenceType === 'amino acid' ? genomeAnnotationUrl : undefined);

    if (amplicons.isError || amplicons.data?.length === 0) {
        return { status: 'error', message: 'Could not load the primer scheme.' };
    }
    if (genes.isError) {
        return { status: 'error', message: 'Could not load the gene annotation.' };
    }
    const toAnchor = ampliconAnchorFor(sequenceType, genes.data);
    if (amplicons.data === undefined || toAnchor === undefined) {
        return { status: 'pending' };
    }
    return { status: 'success', amplicons: amplicons.data, toAnchor };
}
