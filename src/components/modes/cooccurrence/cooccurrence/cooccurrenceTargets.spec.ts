import { describe, expect, test } from 'vitest';

import { cooccurrenceTargets } from './cooccurrenceTargets';

describe('cooccurrenceTargets', () => {
    test('nucleotide targets use the schema nucleotide sequence column', () => {
        const { targets, labels } = cooccurrenceTargets(
            [
                { label: '241', segment: undefined, position: 241 },
                { label: '23403', segment: undefined, position: 23403 },
            ],
            'nucleotide',
            'main',
        );
        expect(targets).toEqual([
            { sequenceName: 'main', position: 241 },
            { sequenceName: 'main', position: 23403 },
        ]);
        expect(labels).toEqual(['241', '23403']);
    });

    test('amino acid targets use each token’s own gene', () => {
        const { targets, labels } = cooccurrenceTargets(
            [{ label: 'S:501', segment: 'S', position: 501 }],
            'amino acid',
            'main',
        );
        expect(targets).toEqual([{ sequenceName: 'S', position: 501 }]);
        expect(labels).toEqual(['S:501']);
    });

    test('leaves out duplicates', () => {
        const { targets, labels } = cooccurrenceTargets(
            [
                { label: 'S:501', segment: 'S', position: 501 },
                { label: 'S:501', segment: 'S', position: 501 },
            ],
            'amino acid',
            'main',
        );
        expect(targets).toEqual([{ sequenceName: 'S', position: 501 }]);
        expect(labels).toEqual(['S:501']);
    });
});
