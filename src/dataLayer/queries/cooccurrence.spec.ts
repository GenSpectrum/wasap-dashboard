import { describe, expect, test } from 'vitest';

import { positionsCooccurrenceQuery, readCooccurrenceRows } from './cooccurrence';
import type { RhydbSchema } from './schema';

const schema: RhydbSchema = {
    table: 'default',
    locationName: 'locationName',
    samplingDate: 'samplingDate',
    nucleotideSequence: 'main',
    sampleId: 'sampleId',
    batchId: 'batchId',
};

describe('positionsCooccurrenceQuery', () => {
    test('maps one symbol column per target, then groups by all of them, bare, most reads first', () => {
        expect(
            positionsCooccurrenceQuery(schema, {}, [
                { sequenceName: 'main', position: 241 },
                { sequenceName: 'main', position: 23403 },
            ]).render(),
        ).toBe(
            'default.map({sym0 := main.at(241), sym1 := main.at(23403)})' +
                '.group(by := {sym0, sym1}, aggs := {count := count()})' +
                '.order(by := {count.desc(), sym0.asc(), sym1.asc()})',
        );
    });

    test('narrows by the given filter, and amino acid targets use the gene column', () => {
        expect(
            positionsCooccurrenceQuery(schema, { locationNames: ['Zürich (ZH)'] }, [
                { sequenceName: 'S', position: 501 },
            ]).render(),
        ).toBe(
            "default.filter(locationName = 'Zürich (ZH)').map({sym0 := S.at(501)})" +
                '.group(by := {sym0}, aggs := {count := count()})' +
                '.order(by := {count.desc(), sym0.asc()})',
        );
    });
});

describe('readCooccurrenceRows', () => {
    const targets = [
        { sequenceName: 'main', position: 241 },
        { sequenceName: 'main', position: 23403 },
    ];

    test('reads one symbol per target in order, and count', () => {
        expect(readCooccurrenceRows([{ sym0: 'C', sym1: null, count: 5 }], targets)).toEqual([
            { symbols: ['C', null], count: 5 },
        ]);
    });

    test('a missing symbol value is read as absent', () => {
        expect(readCooccurrenceRows([{ sym0: null, sym1: null, count: 1 }], targets)).toEqual([
            { symbols: [null, null], count: 1 },
        ]);
    });
});
