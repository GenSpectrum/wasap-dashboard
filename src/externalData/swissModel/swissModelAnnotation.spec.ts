import { afterEach, describe, expect, test, vi } from 'vitest';

import {
    createSwissModelAnnotationProject,
    swissModelMutationUrls,
    swissModelProjectUrl,
    swissModelProteinUrl,
    toAnnotationData,
    toSwissModelAnnotations,
    type SwissModelMutation,
} from './swissModelAnnotation';
import { type SwissModelConfig } from '../../config/organismConfig';

const proteins: SwissModelConfig['proteins'] = {
    ORF1a: { uniprot: 'P0DTD1', maxPosition: 4401 },
    ORF1b: { uniprot: 'P0DTD1', offset: 4401 },
    S: { uniprot: 'P0DTC2' },
};

function aminoAcid(segment: string | undefined, position: number, code: string): SwissModelMutation {
    return { mutation: { segment, position, code, type: 'substitution' }, color: '#332288' };
}

describe('toSwissModelAnnotations', () => {
    test('puts each mutation at its position on its gene’s protein', () => {
        const { annotations, proteins: used } = toSwissModelAnnotations(
            [{ ...aminoAcid('S', 501, 'S:N501Y'), note: '12%' }],
            proteins,
        );

        expect(annotations).toEqual([
            {
                mutationCode: 'S:N501Y',
                uniprot: 'P0DTC2',
                start: 501,
                end: 501,
                color: '#332288',
                comment: 'S:N501Y (12%)',
            },
        ]);
        expect(used).toEqual([{ uniprot: 'P0DTC2', genes: ['S'] }]);
    });

    test('shifts a gene by its offset and joins genes on the same protein', () => {
        const { annotations, proteins: used } = toSwissModelAnnotations(
            [aminoAcid('ORF1a', 3, 'ORF1a:A3V'), aminoAcid('ORF1b', 10, 'ORF1b:P10L'), aminoAcid('S', 1, 'S:M1I')],
            proteins,
        );

        expect(annotations.map(({ start }) => start)).toEqual([3, 4411, 1]);
        expect(used).toEqual([
            { uniprot: 'P0DTD1', genes: ['ORF1a', 'ORF1b'] },
            { uniprot: 'P0DTC2', genes: ['S'] },
        ]);
    });

    test('leaves out mutations past a gene’s maxPosition and of genes without a protein', () => {
        const { annotations, proteins: used } = toSwissModelAnnotations(
            [aminoAcid('ORF1a', 4402, 'ORF1a:X4402Y'), aminoAcid('N', 203, 'N:R203K'), aminoAcid(undefined, 5, 'A5T')],
            proteins,
        );

        expect(annotations).toEqual([]);
        expect(used).toEqual([]);
    });
});

describe('toAnnotationData', () => {
    test('is a tab-separated line per annotation, without a reference', () => {
        const data = toAnnotationData([
            { mutationCode: 'S:N501Y', uniprot: 'P0DTC2', start: 501, end: 501, color: '#332288', comment: 'S:N501Y' },
            {
                mutationCode: 'S:E484K',
                uniprot: 'P0DTC2',
                start: 484,
                end: 484,
                color: '#ffffff',
                comment: 'S:E484K,\t(1%)',
            },
        ]);

        expect(data).toBe('P0DTC2\t501\t501\t#332288\tS:N501Y\n' + 'P0DTC2\t484\t484\t#ffffff\tS:E484K (1%)');
    });
});

describe('toAnnotationData with a reference', () => {
    test('puts it between the colour and the comment, with commas and whitespace encoded', () => {
        const data = toAnnotationData(
            [
                {
                    mutationCode: 'S:N501Y',
                    uniprot: 'P0DTC2',
                    start: 501,
                    end: 501,
                    color: '#332288',
                    comment: 'S:N501Y',
                },
            ],
            'https://example.org/?page=a#/covid/variantExplorer?genes=S,N&name=a b',
        );

        expect(data).toBe(
            'P0DTC2\t501\t501\t#332288\thttps://example.org/?page=a#/covid/variantExplorer?genes=S%2CN&name=a%20b\tS:N501Y',
        );
    });
});

describe('createSwissModelAnnotationProject', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    test('posts the title and data as a form and returns the project ID', async () => {
        const fetchMock = vi.fn().mockResolvedValue(Response.json({ project_id: 'abc123' })); // eslint-disable-line @typescript-eslint/naming-convention
        vi.stubGlobal('fetch', fetchMock);

        await expect(createSwissModelAnnotationProject('My title', 'P0DTC2\t1\t1\t#ffffff\tx')).resolves.toBe('abc123');

        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toBe('https://swissmodel.expasy.org/repository/annotation/create');
        expect(init.method).toBe('POST');
        const body = init.body as FormData;
        expect(body.get('title')).toBe('My title');
        expect(body.get('annotation_data')).toBe('P0DTC2\t1\t1\t#ffffff\tx');
        expect(body.has('email')).toBe(false);
    });

    test('throws if SWISS-MODEL answers with an error', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('nope', { status: 500 })));

        await expect(createSwissModelAnnotationProject('t', 'd')).rejects.toThrow('500');
    });

    test('throws if the answer has no project ID', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({})));

        await expect(createSwissModelAnnotationProject('t', 'd')).rejects.toThrow('no project ID');
    });
});

test('swissModelProjectUrl is the project’s page', () => {
    expect(swissModelProjectUrl('abc123')).toBe('https://swissmodel.expasy.org/repository/annotation/abc123');
});

test('swissModelProteinUrl shows the project’s annotations on the protein', () => {
    expect(swissModelProteinUrl('abc123', 'P0DTC2')).toBe(
        'https://swissmodel.expasy.org/repository/uniprot/P0DTC2?annotations=abc123',
    );
});

test('swissModelMutationUrls links each mutation to its row, numbered across the proteins', () => {
    const { annotations } = toSwissModelAnnotations(
        [aminoAcid('S', 501, 'S:N501Y'), aminoAcid('ORF1a', 3, 'ORF1a:A3V'), aminoAcid('S', 484, 'S:E484K')],
        proteins,
    );

    expect(swissModelMutationUrls('abc123', annotations)).toEqual({
        'S:N501Y': 'https://swissmodel.expasy.org/repository/uniprot/P0DTC2?annotations=abc123&annot=0',
        'ORF1a:A3V': 'https://swissmodel.expasy.org/repository/uniprot/P0DTD1?annotations=abc123&annot=1',
        'S:E484K': 'https://swissmodel.expasy.org/repository/uniprot/P0DTC2?annotations=abc123&annot=2',
    });
});
