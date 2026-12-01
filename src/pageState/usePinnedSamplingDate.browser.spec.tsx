import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { type FC, type PropsWithChildren } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { usePinnedSamplingDate } from './usePinnedSamplingDate';
import { ConnectionProvider } from '../dataLayer/hooks/connection';
import type { RhydbSchema } from '../dataLayer/queries/schema';

const schema: RhydbSchema = {
    table: 'data',
    locationName: 'locationName',
    samplingDate: 'samplingDate',
    nucleotideSequence: 'main',
    sampleId: 'sampleId',
    batchId: 'batchId',
};

/** An NDJSON `Response`, as RhyDB's `/query` returns. */
function ndjson(rows: unknown[]): Response {
    return new Response(rows.map((row) => JSON.stringify(row)).join('\n'), {
        status: 200,
        headers: { 'content-type': 'application/x-ndjson', 'data-version': '1750000000' },
    });
}

function wrapper(): FC<PropsWithChildren> {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return ({ children }) => (
        <QueryClientProvider client={queryClient}>
            <ConnectionProvider url='https://rhydb.example.org/covid' schema={schema}>
                {children}
            </ConnectionProvider>
        </QueryClientProvider>
    );
}

afterEach(() => vi.unstubAllGlobals());

describe('usePinnedSamplingDate', () => {
    it('keeps the dates of a range with both ends, without reading the date extent', () => {
        const fetchMock = vi.fn();
        vi.stubGlobal('fetch', fetchMock);

        const { result } = renderHook(
            () => usePinnedSamplingDate({ samplingDateFrom: '2024-06-17', samplingDateTo: '2024-06-30' }),
            { wrapper: wrapper() },
        );

        expect(result.current).toEqual({ dateFrom: '2024-06-17', dateTo: '2024-06-30' });
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("closes an open end with the dataset's newest sampling date, once it is in", async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(
                ndjson([
                    { samplingDate: '2024-01-01', n: 1 },
                    { samplingDate: '2024-06-30', n: 3 },
                ]),
            ),
        );

        const { result } = renderHook(() => usePinnedSamplingDate({ samplingDateFrom: '2024-01-01' }), {
            wrapper: wrapper(),
        });

        expect(result.current).toEqual({ dateFrom: '2024-01-01', dateTo: undefined });
        await waitFor(() => expect(result.current).toEqual({ dateFrom: '2024-01-01', dateTo: '2024-06-30' }));
    });
});
