import { describe, expect, test } from 'vitest';

import { buildCooccurrencePatterns, filterCooccurrenceByMinShare } from './cooccurrence';
import { type CooccurrenceRow } from '../../queries/cooccurrence';

const positionLabels = ['241', '23403'];

describe('buildCooccurrencePatterns', () => {
    test('keys each pattern by position label, with its reads, in the given order', () => {
        const rows: CooccurrenceRow[] = [
            { symbols: ['T', 'A'], count: 7 },
            { symbols: ['C', 'A'], count: 3 },
        ];
        expect(buildCooccurrencePatterns(rows, positionLabels, 'N')).toEqual([
            { symbols: { '241': 'T', '23403': 'A' }, count: 7 },
            { symbols: { '241': 'C', '23403': 'A' }, count: 3 },
        ]);
    });

    test('drops reads unknown or absent at any position', () => {
        const rows: CooccurrenceRow[] = [
            { symbols: ['C', 'N'], count: 2 },
            { symbols: [null, 'A'], count: 4 },
            { symbols: ['C', 'A'], count: 1 },
        ];
        expect(buildCooccurrencePatterns(rows, positionLabels, 'N')).toEqual([
            { symbols: { '241': 'C', '23403': 'A' }, count: 1 },
        ]);
    });
});

describe('filterCooccurrenceByMinShare', () => {
    test('drops a pattern on less than the min. share of the reads', () => {
        const patterns = [
            { symbols: { '241': 'T', '23403': 'A' }, count: 9 },
            { symbols: { '241': 'C', '23403': 'A' }, count: 1 },
        ];
        expect(filterCooccurrenceByMinShare(patterns, 0.5)).toEqual([patterns[0]]);
    });

    test('a min. share of 0 keeps every pattern', () => {
        const patterns = [{ symbols: { '241': 'C', '23403': 'A' }, count: 1 }];
        expect(filterCooccurrenceByMinShare(patterns, 0)).toEqual(patterns);
    });
});
