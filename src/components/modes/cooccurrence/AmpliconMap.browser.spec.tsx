import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';

import { AmpliconTrack } from './AmpliconMap';
import { type Amplicon } from '../../../externalData/fileBased/amplicons/primerBed';

/** A tiled scheme of 400 bp amplicons overlapping by 100, alternating pools: 1–400, 301–700, … */
const amplicons: Amplicon[] = Array.from({ length: 9 }, (_, index) => {
    const start = 1 + index * 300;
    return {
        chrom: 'ref',
        number: index + 1,
        pool: String((index % 2) + 1),
        start,
        end: start + 399,
        insertStart: start + 20,
        insertEnd: start + 379,
    };
});
const toAnchor = (amplicon: Amplicon) => String(amplicon.start + 200);

describe('AmpliconTrack', () => {
    it('names the picked amplicon', async () => {
        const screen = render(
            <AmpliconTrack amplicons={amplicons} genes={undefined} selected={amplicons[3]} toAnchor={toAnchor} />,
        );

        await expect.element(screen.getByRole('img', { name: 'Primer scheme, amplicon 4 picked' })).toBeVisible();
    });

    it("shows the amplicons' numbers while they fit, and hides all of them at once when they don't", async () => {
        // The amplicons are 400 of 2,800 bp: 1/7 of the width, about 85px at 600px.
        const track = (width: number) => (
            <div style={{ width: `${width}px` }}>
                <AmpliconTrack amplicons={amplicons} genes={undefined} selected={undefined} toAnchor={toAnchor} />
            </div>
        );
        const screen = render(track(600));
        for (const amplicon of amplicons) {
            await expect.element(screen.getByText(String(amplicon.number), { exact: true })).toBeVisible();
        }

        // About 8.5px an amplicon: too narrow for a number.
        screen.rerender(track(60));
        for (const amplicon of amplicons) {
            await expect.element(screen.getByText(String(amplicon.number), { exact: true })).not.toBeInTheDocument();
        }
    });

    it('names the genes under the amplicons where their bars have room', async () => {
        const genes = [
            { name: 'ORF1', start: 1, end: 2000 },
            // 100 of 2,800 bp: about 21px at 600px, too narrow for its name.
            { name: 'ORF7b', start: 2001, end: 2100 },
        ];
        const screen = render(
            <div style={{ width: '600px' }}>
                <AmpliconTrack amplicons={amplicons} genes={genes} selected={undefined} toAnchor={toAnchor} />
            </div>,
        );

        await expect.element(screen.getByText('ORF1', { exact: true })).toBeVisible();
        await expect.element(screen.getByTitle('ORF7b')).toBeVisible();
        await expect.element(screen.getByText('ORF7b', { exact: true })).not.toBeInTheDocument();
    });
});
