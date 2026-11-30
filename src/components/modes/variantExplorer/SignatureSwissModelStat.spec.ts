import { describe, expect, test } from 'vitest';

import { roundToSignificantDigits } from './SignatureSwissModelStat';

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
