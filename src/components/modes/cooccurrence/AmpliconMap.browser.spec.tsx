import { type ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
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

function track({ width = 600, ...props }: Partial<ComponentProps<typeof AmpliconTrack>> & { width?: number }) {
    return (
        <div style={{ width: `${width}px` }}>
            <AmpliconTrack
                amplicons={amplicons}
                genes={undefined}
                selected={undefined}
                toAnchor={toAnchor}
                onSelect={() => {}}
                {...props}
            />
        </div>
    );
}

describe('AmpliconTrack', () => {
    it("shows the amplicons' numbers while they fit, and hides all of them at once when they don't", async () => {
        // The amplicons are 400 of 2,800 bp: 1/7 of the width, about 85px at 600px.
        const screen = render(track({ width: 600 }));
        for (const amplicon of amplicons) {
            await expect.element(screen.getByText(String(amplicon.number), { exact: true })).toBeVisible();
        }

        // About 8.5px an amplicon: too narrow for a number.
        screen.rerender(track({ width: 60 }));
        for (const amplicon of amplicons) {
            await expect.element(screen.getByText(String(amplicon.number), { exact: true })).not.toBeInTheDocument();
        }
        // Still named for screen readers, though.
        await expect.element(screen.getByRole('button', { name: 'Amplicon 1', exact: true })).toBeInTheDocument();
    });

    it('names the genes under the amplicons where their bars have room', async () => {
        const genes = [
            { name: 'ORF1', start: 1, end: 2000 },
            // 100 of 2,800 bp: about 21px at 600px, too narrow for its name.
            { name: 'ORF7b', start: 2001, end: 2100 },
        ];
        const screen = render(track({ genes }));

        await expect.element(screen.getByText('ORF1', { exact: true })).toBeVisible();
        await expect.element(screen.getByTitle('ORF7b')).toBeVisible();
        await expect.element(screen.getByText('ORF7b', { exact: true })).not.toBeInTheDocument();
        // The amplicons name them for screen readers, the bars are hidden from them.
        await expect.element(screen.getByRole('button', { name: 'Amplicon 7, in ORF1, ORF7b' })).toBeInTheDocument();
    });

    it('picks an amplicon by its anchor when clicked, and marks the picked one', async () => {
        const onSelect = vi.fn();
        const screen = render(track({ selected: amplicons[3], onSelect }));

        await expect
            .element(screen.getByRole('button', { name: 'Amplicon 4', exact: true }))
            .toHaveAttribute('aria-pressed', 'true');
        await expect
            .element(screen.getByRole('button', { name: 'Amplicon 3', exact: true }))
            .toHaveAttribute('aria-pressed', 'false');

        await screen.getByRole('button', { name: 'Amplicon 3', exact: true }).click();
        expect(onSelect).toHaveBeenCalledExactlyOnceWith('801');
    });

    it("doesn't pick an amplicon that can't be anchored on", async () => {
        const onSelect = vi.fn();
        const screen = render(
            track({ toAnchor: (amplicon) => (amplicon.number === 1 ? null : toAnchor(amplicon)), onSelect }),
        );
        const unanchored = screen.getByRole('button', { name: 'Amplicon 1, no coding region' });

        await expect.element(unanchored).toHaveAttribute('aria-disabled', 'true');
        // Playwright holds back from clicking a disabled button: force it, as a mouse would.
        await unanchored.click({ force: true });
        expect(onSelect).not.toHaveBeenCalled();
    });

    it('is one tab stop, on the picked amplicon, moved along by the arrow keys', async () => {
        const onSelect = vi.fn();
        const screen = render(
            <>
                <button type='button'>Before</button>
                {track({ selected: amplicons[3], onSelect })}
            </>,
        );

        await screen.getByRole('button', { name: 'Before' }).click();
        await userEvent.tab();
        await expect.element(screen.getByRole('button', { name: 'Amplicon 4', exact: true })).toHaveFocus();

        await userEvent.keyboard('{ArrowRight}');
        await expect.element(screen.getByRole('button', { name: 'Amplicon 5', exact: true })).toHaveFocus();
        await userEvent.keyboard('{End}');
        await expect.element(screen.getByRole('button', { name: 'Amplicon 9', exact: true })).toHaveFocus();
        await userEvent.keyboard('{ArrowRight}');
        await expect.element(screen.getByRole('button', { name: 'Amplicon 9', exact: true })).toHaveFocus();

        await userEvent.keyboard('{Enter}');
        expect(onSelect).toHaveBeenCalledExactlyOnceWith(toAnchor(amplicons[8]));

        // Tabbing on leaves the amplicons: only the one with the focus is in the tab order.
        await userEvent.tab();
        await expect.element(screen.getByRole('button', { name: 'Amplicon 9', exact: true })).not.toHaveFocus();
    });
});
