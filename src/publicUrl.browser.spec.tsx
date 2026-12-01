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

function PublicUrl({ template }: { template: string | undefined }) {
    return <output>{usePublicUrl(template) ?? 'none'}</output>;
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

    it('is none without a template', async () => {
        const screen = render(
            <MemoryRouter initialEntries={['/covid/variantExplorer']}>
                <PublicUrl template={undefined} />
            </MemoryRouter>,
        );

        await expect.element(screen.getByRole('status')).toHaveTextContent('none');
    });
});
