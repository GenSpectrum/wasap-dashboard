import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, test } from 'vitest';
import { render } from 'vitest-browser-react';

import { toPublicUrl, usePublicUrl } from './publicUrl';

const wise = 'https://wise.ethz.ch/?page=viruses/sequencing/covid#{{path}}';

describe('toPublicUrl', () => {
    test('puts the path in for the placeholder as it is', () => {
        expect(toPublicUrl(wise, '/covid/variantExplorer?locationName=Chur+%28GR%29')).toBe(
            'https://wise.ethz.ch/?page=viruses/sequencing/covid#/covid/variantExplorer?locationName=Chur+%28GR%29',
        );
    });

    test("doesn't take $ in the path for a replacement pattern", () => {
        expect(toPublicUrl('https://example.org{{path}}', "/covid?a=$&b=$'")).toBe(
            "https://example.org/covid?a=$&b=$'",
        );
    });
});

function PublicUrl({
    template,
    adjustSearch,
}: {
    template: string | undefined;
    adjustSearch?: (search: URLSearchParams) => void;
}) {
    return <output>{usePublicUrl(template, adjustSearch) ?? 'none'}</output>;
}

describe('usePublicUrl', () => {
    it('is the public URL of the current page, base path and filters included', async () => {
        const screen = render(
            <MemoryRouter basename='/base' initialEntries={['/base/covid/variantExplorer?granularity=day#top']}>
                <PublicUrl template={wise} />
            </MemoryRouter>,
        );

        await expect
            .element(screen.getByRole('status'))
            .toHaveTextContent(
                'https://wise.ethz.ch/?page=viruses/sequencing/covid#/base/covid/variantExplorer?granularity=day#top',
            );
    });

    it('has the search params as adjusted', async () => {
        const screen = render(
            <MemoryRouter initialEntries={['/covid/variant?date=90d&locations=Chur+%28GR%29%2CBasel']}>
                <PublicUrl template={wise} adjustSearch={(search) => search.set('date', '2026-09-01--2026-11-29')} />
            </MemoryRouter>,
        );

        await expect
            .element(screen.getByRole('status'))
            .toHaveTextContent(
                'https://wise.ethz.ch/?page=viruses/sequencing/covid#/covid/variant?date=2026-09-01--2026-11-29&locations=Chur+%28GR%29%2CBasel',
            );
    });

    it('is none without a template', async () => {
        const screen = render(
            <MemoryRouter initialEntries={['/covid/variantExplorer']}>
                <PublicUrl template={undefined} />
            </MemoryRouter>,
        );

        await expect.element(screen.getByRole('status')).toHaveTextContent('none');
    });
});
