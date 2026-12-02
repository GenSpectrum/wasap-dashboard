import { describe, expect, test } from 'vitest';

import { buildCooccurrencePatterns } from './cooccurrence';
import { type CooccurrenceRow } from '../../queries/cooccurrence';

const positionLabels = ['241', '23403'];

describe('buildCooccurrencePatterns', () => {
    test('keys each pattern by position label, with its reads and share, in the given order', () => {
        const rows: CooccurrenceRow[] = [
            { symbols: ['T', 'A'], count: 7 },
            { symbols: ['C', 'A'], count: 3 },
        ];
        expect(buildCooccurrencePatterns(rows, positionLabels, 'N')).toEqual([
            { symbols: { '241': 'T', '23403': 'A' }, count: 7, share: 0.7 },
            { symbols: { '241': 'C', '23403': 'A' }, count: 3, share: 0.3 },
        ]);
    });

    test('drops reads unknown or absent at any position, also from the shares', () => {
        const rows: CooccurrenceRow[] = [
            { symbols: ['C', 'N'], count: 2 },
            { symbols: [null, 'A'], count: 4 },
            { symbols: ['C', 'A'], count: 1 },
        ];
        expect(buildCooccurrencePatterns(rows, positionLabels, 'N')).toEqual([
            { symbols: { '241': 'C', '23403': 'A' }, count: 1, share: 1 },
        ]);
    });
});
