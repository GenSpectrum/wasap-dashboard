import { z } from 'zod';

import { type SwissModelConfig } from '../../config/organismConfig';
import { type Mutation } from '../../domain/mutations';

const REPOSITORY_URL = 'https://swissmodel.expasy.org/repository';

/** A mutation to show on a structure, with what it is coloured and labelled by. */
export type SwissModelMutation = {
    mutation: Mutation;
    /** `#rrggbb` */
    color: string;
    /** Shown next to the mutation code in the annotation's comment, e.g. its proportion. */
    note?: string;
};

/** One row of an annotation project: a stretch of a UniProt protein, its colour and comment. */
export type SwissModelAnnotation = {
    /** The mutation it was made from, to link to its row; not uploaded. */
    mutationCode: string;
    uniprot: string;
    start: number;
    end: number;
    color: string;
    comment: string;
};

/** A UniProt protein the annotations are on, with the genes whose mutations were mapped onto it. */
export type SwissModelProtein = {
    uniprot: string;
    genes: string[];
};

/**
 * The annotations of `mutations` on the UniProt proteins of `proteins` and the proteins they are
 * on, in the order their genes first come in `mutations`. Mutations of genes the config doesn't
 * list, or past a gene's `maxPosition`, are left out.
 *
 * Mutations at the same position, e.g. S:E484K and S:E484A, are each an annotation of that residue,
 * in their own colour: SWISS-MODEL shows them fine (tried on 2026-11-25).
 */
export function toSwissModelAnnotations(
    mutations: SwissModelMutation[],
    proteins: SwissModelConfig['proteins'],
): { annotations: SwissModelAnnotation[]; proteins: SwissModelProtein[] } {
    const annotations: SwissModelAnnotation[] = [];
    const genesByProtein = new Map<string, string[]>();
    for (const { mutation, color, note } of mutations) {
        const gene = mutation.segment;
        const protein = gene === undefined ? undefined : proteins[gene];
        if (gene === undefined || protein === undefined) {
            continue;
        }
        if (protein.maxPosition !== undefined && mutation.position > protein.maxPosition) {
            continue;
        }
        const position = mutation.position + (protein.offset ?? 0);
        annotations.push({
            mutationCode: mutation.code,
            uniprot: protein.uniprot,
            start: position,
            end: position,
            color,
            comment: note === undefined ? mutation.code : `${mutation.code} (${note})`,
        });
        const genes = genesByProtein.get(protein.uniprot) ?? [];
        if (!genes.includes(gene)) {
            genesByProtein.set(protein.uniprot, [...genes, gene]);
        }
    }
    return {
        annotations,
        proteins: [...genesByProtein].map(([uniprot, genes]) => ({ uniprot, genes })),
    };
}

/**
 * The `annotation_data` SWISS-MODEL takes: one tab-separated line per annotation, of the UniProt
 * accession, start, end, colour, reference and comment. The reference is a link SWISS-MODEL shows
 * with the annotation; each line gets `reference`, e.g. the page the annotations were made on.
 * Without it, the optional reference column is left out.
 */
export function toAnnotationData(annotations: SwissModelAnnotation[], reference?: string): string {
    return annotations
        .map(({ uniprot, start, end, color, comment }) =>
            [
                uniprot,
                start,
                end,
                color,
                ...(reference === undefined ? [] : [escapeReference(reference)]),
                // SWISS-MODEL splits columns at tabs and commas: one in the comment would make it a
                // reference and the rest the comment.
                comment.replace(/[\s,]+/g, ' '),
            ].join('\t'),
        )
        .join('\n');
}

/**
 * The URL with what SWISS-MODEL would split columns at, commas and whitespace, percent-encoded, which
 * leaves it the same URL: in the page's filters, which have commas in lists, they are read decoded.
 */
function escapeReference(url: string): string {
    return url.replace(/[\s,]/g, (character) => encodeURIComponent(character));
}

const createProjectResponseSchema = z.object({
    // eslint-disable-next-line @typescript-eslint/naming-convention -- SWISS-MODEL's name
    project_id: z.string().min(1),
});

/**
 * Creates an annotation project at SWISS-MODEL with `annotationData` and returns its ID. See
 * https://swissmodel.expasy.org/repository/annotation. No email is sent: it is optional.
 *
 * The answer isn't documented; on 2026-11-25 it was JSON like
 * `{"project_id": "wb7Ca8", "uniprot_ac_count": 1, "annotation_count": 3}`, with
 * `Access-Control-Allow-Origin: *`, so browsers can make the upload.
 */
export async function createSwissModelAnnotationProject(
    title: string,
    annotationData: string,
    signal?: AbortSignal,
): Promise<string> {
    const body = new FormData();
    body.append('title', title);
    body.append('annotation_data', annotationData);

    const response = await fetch(`${REPOSITORY_URL}/annotation/create`, { method: 'POST', body, signal });
    if (!response.ok) {
        throw new Error(`SWISS-MODEL did not create the annotation project: ${response.status} ${response.statusText}`);
    }
    const parsed = createProjectResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
        throw new Error(`SWISS-MODEL's answer has no project ID: ${parsed.error.message}`);
    }
    return parsed.data.project_id;
}

/** The SWISS-MODEL page of the annotation project: all its annotations, as a table, with links to their proteins. */
export function swissModelProjectUrl(projectId: string): string {
    return `${REPOSITORY_URL}/annotation/${encodeURIComponent(projectId)}`;
}

/** The SWISS-MODEL Repository page of a UniProt protein, with the annotations of the project shown on its structures. */
export function swissModelProteinUrl(projectId: string, uniprot: string): string {
    return `${REPOSITORY_URL}/uniprot/${encodeURIComponent(uniprot)}?annotations=${encodeURIComponent(projectId)}`;
}

/**
 * The SWISS-MODEL Repository page of each annotation's protein, focused on that annotation, by the
 * code of its mutation.
 *
 * SWISS-MODEL numbers the rows of a project from 0 in the order they were uploaded, across all of its
 * proteins (tried on 2026-11-30), so an annotation's row is its index in `annotations`.
 */
export function swissModelMutationUrls(projectId: string, annotations: SwissModelAnnotation[]): Record<string, string> {
    return Object.fromEntries(
        annotations.map(({ mutationCode, uniprot }, row) => [
            mutationCode,
            `${swissModelProteinUrl(projectId, uniprot)}&annot=${row}`,
        ]),
    );
}
