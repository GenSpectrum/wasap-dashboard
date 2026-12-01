import { describe, expect, test } from 'vitest';

import {
    ampliconAnchorFor,
    ampliconWithAnchor,
    aminoAcidAmpliconAnchor,
    canPickAmplicons,
    translateAmpliconAnchor,
} from './ampliconAnchors';
import { type Amplicon } from './primerBed';
import { ampliconAnchor } from './samplingPositions';

function amplicon(number: number, insertStart: number, insertEnd: number): Amplicon {
    return { chrom: 'ref', number, pool: '1', start: insertStart - 20, end: insertEnd + 20, insertStart, insertEnd };
}

const amplicons = [amplicon(1, 100, 400), amplicon(2, 350, 700), amplicon(3, 650, 1000)];
// Amplicon 1's core lies before the gene, the others' in it.
const genes = [{ name: 'S', start: 500, end: 2000 }];
const aminoAcid = aminoAcidAmpliconAnchor(genes);

describe('aminoAcidAmpliconAnchor', () => {
    test("is the gene:codon of the amplicon's core midpoint", () => {
        // Amplicon 2's core is 401–649, its midpoint 525: codon 9 of S, which starts at 500.
        expect(aminoAcid(amplicons[1], amplicons)).toBe('S:9');
    });

    test('is null without a coding region there', () => {
        expect(aminoAcid(amplicons[0], amplicons)).toBeNull();
    });
});

describe('ampliconAnchorFor', () => {
    test('anchors nucleotides on a position, amino acids on a codon', () => {
        expect(ampliconAnchorFor('nucleotide', undefined)).toBe(ampliconAnchor);
        expect(ampliconAnchorFor('amino acid', genes)?.(amplicons[1], amplicons)).toBe('S:9');
    });

    test('has no amino-acid anchor without the gene annotation', () => {
        expect(ampliconAnchorFor('amino acid', undefined)).toBeUndefined();
    });
});

describe('canPickAmplicons', () => {
    test('needs a primer scheme, and for amino acids a gene annotation', () => {
        const scheme = { bedFile: 'primer.bed' };
        expect(canPickAmplicons('nucleotide', scheme, undefined)).toBe(true);
        expect(canPickAmplicons('amino acid', scheme, 'genes.gff3')).toBe(true);
        expect(canPickAmplicons('amino acid', scheme, undefined)).toBe(false);
        expect(canPickAmplicons('nucleotide', undefined, 'genes.gff3')).toBe(false);
    });
});

describe('ampliconWithAnchor', () => {
    test('finds the amplicon with the anchor', () => {
        expect(ampliconWithAnchor(ampliconAnchor(amplicons[2], amplicons), amplicons, ampliconAnchor)).toBe(
            amplicons[2],
        );
        expect(ampliconWithAnchor('S:9', amplicons, aminoAcid)).toBe(amplicons[1]);
    });

    test('finds none for no anchor, or one that no amplicon has', () => {
        expect(ampliconWithAnchor(undefined, amplicons, ampliconAnchor)).toBeUndefined();
        expect(ampliconWithAnchor('12345', amplicons, ampliconAnchor)).toBeUndefined();
    });
});

describe('translateAmpliconAnchor', () => {
    test('keeps the amplicon from nucleotide to amino acid and back', () => {
        const nucleotideAnchor = ampliconAnchor(amplicons[1], amplicons);
        const aminoAcidAnchor = translateAmpliconAnchor(nucleotideAnchor, ampliconAnchor, aminoAcid, amplicons);

        expect(aminoAcidAnchor).toBe(aminoAcid(amplicons[1], amplicons));
        expect(aminoAcidAnchor).toMatch(/^S:\d+$/);
        expect(translateAmpliconAnchor(aminoAcidAnchor, aminoAcid, ampliconAnchor, amplicons)).toBe(nucleotideAnchor);
    });

    test('drops an amplicon without a coding region', () => {
        const nucleotideAnchor = ampliconAnchor(amplicons[0], amplicons);
        expect(translateAmpliconAnchor(nucleotideAnchor, ampliconAnchor, aminoAcid, amplicons)).toBeUndefined();
    });

    test('drops a position that is no amplicon anchor', () => {
        expect(translateAmpliconAnchor('12345', ampliconAnchor, aminoAcid, amplicons)).toBeUndefined();
    });

    test('drops the pick while the gene annotation or amplicons load', () => {
        const nucleotideAnchor = ampliconAnchor(amplicons[1], amplicons);
        expect(translateAmpliconAnchor(nucleotideAnchor, ampliconAnchor, undefined, amplicons)).toBeUndefined();
        expect(translateAmpliconAnchor(nucleotideAnchor, ampliconAnchor, aminoAcid, undefined)).toBeUndefined();
    });

    test('leaves nothing picked', () => {
        expect(translateAmpliconAnchor(undefined, ampliconAnchor, aminoAcid, amplicons)).toBeUndefined();
    });
});
