import { describe, expect, test } from 'vitest';

import { roundToSignificantDigits, toSwissModelMutations } from './MutationsSwissModelStat';
import { type Substitution } from '../../domain/mutations';

describe('roundToSignificantDigits', () => {
    test.each([
        [0.95123, 0.95],
        [0.03149, 0.031],
        [0.000123, 0.00012],
        [1, 1],
        [0, 0],
    ])('rounds %f to %f with 2 digits', (value, rounded) => {
        expect(roundToSignificantDigits(value, 2)).toBe(rounded);
    });

    test('rounds percentages without float noise', () => {
        expect(`${roundToSignificantDigits(0.031 * 100, 2)}%`).toBe('3.1%');
        expect(`${roundToSignificantDigits(0.29 * 100, 2)}%`).toBe('29%');
    });
});

describe('toSwissModelMutations', () => {
    const colorScale = { color: 'indigo', root: 2 } as const;

    function entry(code: string, position: number, count: number, proportion: number) {
        const mutation: Substitution = {
            type: 'substitution',
            code,
            segment: 'S',
            position,
            valueAtReference: 'E',
            substitutionValue: code.slice(-1),
        };
        return { type: 'substitution' as const, mutation, count, proportion };
    }

    const entries = [entry('S:E484K', 484, 99, 0.99), entry('S:E484A', 484, 0, 0)];

    test('leaves out the mutations no read has', () => {
        expect(toSwissModelMutations(entries, colorScale, false).map(({ mutation }) => mutation.code)).toEqual([
            'S:E484K',
        ]);
    });

    test('has them at 0% with includeUnseen', () => {
        expect(toSwissModelMutations(entries, colorScale, true).map(({ note }) => note)).toEqual(['99%', '0%']);
    });

    test('is empty when no read has any of them, even with includeUnseen', () => {
        const unseen = [entry('S:E484K', 484, 0, 0), entry('S:E484A', 484, 0, 0)];

        expect(toSwissModelMutations(unseen, colorScale, true)).toEqual([]);
    });
});
