import { describe, expect, test } from 'vitest';

import { uploadKeyOf } from './useSwissModelProject';
import { type SwissModelAnnotation } from '../../externalData/swissModel/swissModelAnnotation';

const annotation: SwissModelAnnotation = {
    mutationCode: 'S:N501Y',
    uniprot: 'P0DTC2',
    start: 501,
    end: 501,
    color: '#332288',
    comment: 'S:N501Y (95%)',
};

describe('uploadKeyOf', () => {
    test('is the same for the same title and annotations', () => {
        expect(uploadKeyOf('t', [annotation])).toBe(uploadKeyOf('t', [{ ...annotation }]));
    });

    test('differs for another colour, comment, position or title', () => {
        const key = uploadKeyOf('t', [annotation]);
        // E.g. after the root of the colour scale changed: the project's colours wouldn't match.
        expect(uploadKeyOf('t', [{ ...annotation, color: '#ffffff' }])).not.toBe(key);
        expect(uploadKeyOf('t', [{ ...annotation, comment: 'S:N501Y (94%)' }])).not.toBe(key);
        expect(uploadKeyOf('t', [{ ...annotation, start: 502, end: 502 }])).not.toBe(key);
        expect(uploadKeyOf('other', [annotation])).not.toBe(key);
    });
});
