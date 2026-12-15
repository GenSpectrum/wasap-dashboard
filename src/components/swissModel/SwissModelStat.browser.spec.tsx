import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';

import { SwissModelLinksProvider } from './SwissModelLinksContext';
import { SwissModelStat } from './SwissModelStat';
import { type SwissModelConfig } from '../../config/organismConfig';
import { type Substitution } from '../../domain/mutations';
import { type SwissModelMutation } from '../../externalData/swissModel/swissModelAnnotation';
import { AnnotatedMutation } from '../mutations/AnnotatedMutation';

const proteins: SwissModelConfig['proteins'] = {
    ORF1a: { uniprot: 'P0DTD1' },
    ORF1b: { uniprot: 'P0DTD1', offset: 4401 },
    S: { uniprot: 'P0DTC2' },
};

function aminoAcid(segment: string, position: number, code: string, note: string): SwissModelMutation {
    return { mutation: { segment, position, code, type: 'substitution' }, color: '#332288', note };
}

const mutations = [
    aminoAcid('S', 501, 'S:N501Y', '95%'),
    aminoAcid('ORF1a', 3, 'ORF1a:A3V', '12%'),
    aminoAcid('ORF1b', 10, 'ORF1b:P10L', '3.1%'),
];

// One per test, so that a rerender keeps the upload's state.
let queryClient: QueryClient;

function withQueryClient(children: ReactNode) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

function stat(props: {
    mutations: SwissModelMutation[] | undefined;
    loadError?: Error | null;
    sourceUrl?: string;
    emptyMessage?: string;
}) {
    return withQueryClient(
        <SwissModelStat
            proteins={proteins}
            projectTitle='W-ASAP: test'
            colorMeaning='their mean proportion'
            {...props}
        />,
    );
}

function answerWithProject(projectId: string) {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(Response.json({ project_id: projectId }))); // eslint-disable-line @typescript-eslint/naming-convention
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
}

const uploadButton = { name: 'View on SWISS-MODEL' };

describe('SwissModelStat', () => {
    beforeEach(() => {
        localStorage.clear();
        queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('waits for the mutations', async () => {
        const screen = render(stat({ mutations: undefined }));

        await expect.element(screen.getByRole('button', uploadButton)).toBeDisabled();
        await expect.element(screen.getByText('Loading …')).toBeInTheDocument();
    });

    it('says so when the mutations could not be loaded', async () => {
        const screen = render(stat({ mutations: undefined, loadError: new Error('RhyDB is down') }));

        await expect.element(screen.getByRole('button', uploadButton)).toBeDisabled();
        await expect.element(screen.getByText('The mutations could not be loaded: RhyDB is down')).toBeInTheDocument();
    });

    it('has nothing to upload when no mutation is on a protein of the config', async () => {
        const screen = render(stat({ mutations: [aminoAcid('N', 203, 'N:R203K', '50%')] }));

        await expect.element(screen.getByRole('button', uploadButton)).toBeDisabled();
        await expect.element(screen.getByText(/None of the mutations/)).toBeInTheDocument();
    });

    it('says why there is nothing to upload when it is told', async () => {
        const screen = render(stat({ mutations: [], emptyMessage: 'No reads have any of the mutations.' }));

        await expect.element(screen.getByRole('button', uploadButton)).toBeDisabled();
        await expect.element(screen.getByText('No reads have any of the mutations.')).toBeInTheDocument();
    });

    it('uploads only on the click and then links to each protein and the project', async () => {
        const fetchMock = answerWithProject('abc123');
        const screen = render(stat({ mutations }));

        await expect.element(screen.getByText('Uploads the 3 mutations', { exact: false })).toBeInTheDocument();
        expect(fetchMock).not.toHaveBeenCalled();

        await screen.getByRole('button', uploadButton).click();

        await expect
            .element(screen.getByRole('link', { name: 'S' }))
            .toHaveAttribute('href', 'https://swissmodel.expasy.org/repository/uniprot/P0DTC2?annotations=abc123');
        await expect
            .element(screen.getByRole('link', { name: 'ORF1a + ORF1b' }))
            .toHaveAttribute('href', 'https://swissmodel.expasy.org/repository/uniprot/P0DTD1?annotations=abc123');
        await expect
            .element(screen.getByRole('link', { name: 'Project' }))
            .toHaveAttribute('href', 'https://swissmodel.expasy.org/repository/annotation/abc123');
        expect(fetchMock).toHaveBeenCalledTimes(1);
        const body = (fetchMock.mock.calls[0] as [string, RequestInit])[1].body as FormData;
        expect(body.get('annotation_data')).toBe(
            'P0DTC2\t501\t501\t#332288\tS:N501Y (95%)\n' +
                'P0DTD1\t3\t3\t#332288\tORF1a:A3V (12%)\n' +
                'P0DTD1\t4411\t4411\t#332288\tORF1b:P10L (3.1%)',
        );
    });

    it('links each annotation back to the page it was made on', async () => {
        const fetchMock = answerWithProject('abc123');
        const screen = render(
            stat({
                mutations: mutations.slice(0, 2),
                sourceUrl: 'https://wise.ethz.ch/?page=viruses/sequencing/covid#/covid/variantExplorer?genes=S,N',
            }),
        );

        await screen.getByRole('button', uploadButton).click();

        await expect.element(screen.getByRole('link', { name: 'Project' })).toBeInTheDocument();
        const body = (fetchMock.mock.calls[0] as [string, RequestInit])[1].body as FormData;
        const reference = 'https://wise.ethz.ch/?page=viruses/sequencing/covid#/covid/variantExplorer?genes=S%2CN';
        expect(body.get('annotation_data')).toBe(
            `P0DTC2\t501\t501\t#332288\t${reference}\tS:N501Y (95%)\n` +
                `P0DTD1\t3\t3\t#332288\t${reference}\tORF1a:A3V (12%)`,
        );
    });

    it('shows a kept project again instead of uploading', async () => {
        const fetchMock = answerWithProject('abc123');
        const first = render(stat({ mutations }));
        await first.getByRole('button', uploadButton).click();
        await expect.element(first.getByRole('link', { name: 'S' })).toBeInTheDocument();
        first.unmount();

        const second = render(stat({ mutations }));

        await expect
            .element(second.getByRole('link', { name: 'S' }))
            .toHaveAttribute('href', expect.stringContaining('annotations=abc123'));
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('offers to upload again once the mutations change', async () => {
        answerWithProject('abc123');
        const screen = render(stat({ mutations }));
        await screen.getByRole('button', uploadButton).click();
        await expect.element(screen.getByRole('link', { name: 'S' })).toBeInTheDocument();

        screen.rerender(stat({ mutations: [aminoAcid('S', 501, 'S:N501Y', '50%')] }));

        await expect.element(screen.getByRole('button', uploadButton)).toBeEnabled();
        await expect.element(screen.getByRole('link', { name: 'S' })).not.toBeInTheDocument();
    });

    it('goes back to the button when the colours change, and to the kept project when they change back', async () => {
        const fetchMock = answerWithProject('abc123');
        const screen = render(stat({ mutations }));
        await screen.getByRole('button', uploadButton).click();
        await expect.element(screen.getByRole('link', { name: 'S' })).toBeInTheDocument();

        // As when the root of the colour scale is moved.
        screen.rerender(stat({ mutations: mutations.map((mutation) => ({ ...mutation, color: '#9991c4' })) }));
        await expect.element(screen.getByRole('button', uploadButton)).toBeEnabled();

        screen.rerender(stat({ mutations }));
        await expect.element(screen.getByRole('link', { name: 'S' })).toBeInTheDocument();
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('shows its info on hover over the icon next to the title', async () => {
        const screen = render(
            withQueryClient(
                <SwissModelStat
                    mutations={mutations}
                    proteins={proteins}
                    projectTitle='W-ASAP: test'
                    colorMeaning='their mean proportion'
                    info='What the 3D structure shows'
                />,
            ),
        );

        await screen.getByRole('button', { name: 'About the 3D structure' }).hover();

        await expect.element(screen.getByText('What the 3D structure shows')).toBeInTheDocument();
    });

    it('says why the upload failed and lets it be tried again', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('nope', { status: 503 })));
        const screen = render(stat({ mutations }));

        await screen.getByRole('button', uploadButton).click();

        await expect.element(screen.getByText(/The upload failed: .*503/)).toBeInTheDocument();
        await expect.element(screen.getByRole('button', uploadButton)).toBeEnabled();
    });

    describe('in a SwissModelLinksProvider', () => {
        const s501: Substitution = {
            type: 'substitution',
            segment: 'S',
            position: 501,
            code: 'S:N501Y',
            valueAtReference: 'N',
            substitutionValue: 'Y',
        };
        const orf1b: Substitution = {
            type: 'substitution',
            segment: 'ORF1b',
            position: 10,
            code: 'ORF1b:P10L',
            valueAtReference: 'P',
            substitutionValue: 'L',
        };

        function page(props: { mutations: SwissModelMutation[]; showStat?: boolean }) {
            return withQueryClient(
                <SwissModelLinksProvider>
                    <AnnotatedMutation mutation={s501} sequenceType='amino acid' />
                    <AnnotatedMutation mutation={orf1b} sequenceType='amino acid' />
                    {props.showStat !== false && (
                        <SwissModelStat
                            mutations={props.mutations}
                            proteins={proteins}
                            projectTitle='W-ASAP: test'
                            colorMeaning='their mean proportion'
                        />
                    )}
                </SwissModelLinksProvider>,
            );
        }

        const s501Link = { name: 'S:N501Y at SWISS-MODEL' };

        it('links the mutations to their rows of the project once there is one', async () => {
            answerWithProject('abc123');
            const screen = render(page({ mutations }));
            await expect.element(screen.getByText('Uploads the 3 mutations', { exact: false })).toBeInTheDocument();
            expect(screen.getByRole('link', s501Link).query()).toBeNull();

            await screen.getByRole('button', uploadButton).click();

            await expect
                .element(screen.getByRole('link', s501Link))
                .toHaveAttribute(
                    'href',
                    'https://swissmodel.expasy.org/repository/uniprot/P0DTC2?annotations=abc123&annot=0',
                );
            await expect
                .element(screen.getByRole('link', { name: 'ORF1b:P10L at SWISS-MODEL' }))
                .toHaveAttribute(
                    'href',
                    'https://swissmodel.expasy.org/repository/uniprot/P0DTD1?annotations=abc123&annot=2',
                );
        });

        it('takes the links away when the mutations change or the stat goes', async () => {
            answerWithProject('abc123');
            const screen = render(page({ mutations }));
            await screen.getByRole('button', uploadButton).click();
            await expect.element(screen.getByRole('link', s501Link)).toBeInTheDocument();

            screen.rerender(page({ mutations: [aminoAcid('S', 501, 'S:N501Y', '50%')] }));
            await expect.element(screen.getByRole('link', s501Link)).not.toBeInTheDocument();

            screen.rerender(page({ mutations }));
            await expect.element(screen.getByRole('link', s501Link)).toBeInTheDocument();

            screen.rerender(page({ mutations, showStat: false }));
            await expect.element(screen.getByRole('link', s501Link)).not.toBeInTheDocument();
        });
    });
});
