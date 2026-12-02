/**
 * `Cooccurrence` over RhyDB, in one hook.
 *
 * Unlike `mutationsOverTime.ts` (a metadata query plus one position-over-time
 * query per visible mutation), co-occurrence needs the *joint* distribution
 * across every selected position, which is exactly what `positionsCooccurrenceQuery`
 * answers in a single call — so there is one query here, not a metadata/page
 * split. Positions are given by the caller (typed in the co-occurrence filter),
 * not discovered from the data, so there's nothing to page a query over either;
 * pagination of the *rows this produces* (patterns) happens client-side in the
 * component, over the already-fetched result.
 *
 * Not over time: the table shows each pattern's share over the whole selected date range, so the
 * reads aren't split by date (and the granularity doesn't apply).
 */

import { unknownSymbol } from '../../../domain/symbols';
import { UserFacingError } from '../../../util/userFacingError';
import {
    normalizeFilter,
    positionsCooccurrenceQuery,
    readCooccurrenceRows,
    type CooccurrenceRow,
    type OverTimeSequenceType,
    type PositionTarget,
    type RhydbReadFilter,
} from '../../queries';
import { useConnection, useRhydbSchema } from '../connection';
import { useRhydbQuery } from '../rhydbQuery';

/** Above this many positions the joint distribution is unwieldy and unverified; refuse it. */
export const MAX_COOCCURRENCE_POSITIONS = 10;

/**
 * A combination of symbols observed across the queried positions, keyed by the position's own
 * label (`501`, or `S:501` for amino acid — see `parsePositionToken`), and the reads carrying it.
 */
export type CooccurrencePattern = {
    symbols: Record<string, string>;
    count: number;
};

export type CooccurrenceResult = {
    /** The patterns, most reads first, or `null` while the query is in flight. */
    data: CooccurrencePattern[] | null;
    isLoading: boolean;
    error: Error | null;
};

export function useCooccurrence(
    filter: RhydbReadFilter,
    sequenceType: OverTimeSequenceType,
    targets: readonly PositionTarget[],
    positionLabels: readonly string[],
): CooccurrenceResult {
    const connection = useConnection();
    const schema = useRhydbSchema();
    const normalized = normalizeFilter(filter);

    // `schema` stands in for `connection.key` (same memoized RhydbInstance); `normalized` stands
    // in for `filter` — a pure, order-independent derivation of it, used instead so equivalent
    // filters share a cache entry.
    // eslint-disable-next-line @tanstack/query/exhaustive-deps
    const query = useRhydbQuery({
        queryKey: ['rhydb', 'cooccurrence', ...connection.key, normalized, sequenceType, targets],
        queryFn: async ({ signal }): Promise<CooccurrencePattern[]> => {
            if (targets.length === 0) {
                return [];
            }
            if (targets.length > MAX_COOCCURRENCE_POSITIONS) {
                throw new UserFacingError(
                    'Too many positions',
                    `The number of positions is ${targets.length}, which exceeds the maximum of ` +
                        `${MAX_COOCCURRENCE_POSITIONS}. Please reduce the number of positions to ` +
                        `${MAX_COOCCURRENCE_POSITIONS} or fewer.`,
                );
            }

            const { rows } = await connection.query(
                positionsCooccurrenceQuery(schema, normalized, targets),
                'Co-occurrence',
                { signal },
            );
            return buildCooccurrencePatterns(
                readCooccurrenceRows(rows, targets),
                positionLabels,
                unknownSymbol(sequenceType),
            );
        },
    });

    return {
        data: query.data ?? null,
        isLoading: query.isPending,
        error: query.error,
    };
}

// --- pure helpers (exported for tests) --------------------------------------

/**
 * The rows with a known symbol at every position, labelled, in the query's order.
 * Rows missing a position are dropped: they're not a full haplotype.
 */
export function buildCooccurrencePatterns(
    rows: readonly CooccurrenceRow[],
    positionLabels: readonly string[],
    unknown: string,
): CooccurrencePattern[] {
    // The query groups by the symbols, so each combination is one row already.
    // TODO: drop the incomplete rows in the query instead. Not done yet because RhyDB is slower at
    // it (reported upstream): a `filter` on the positions before the `map` takes about twice as
    // long, and one on the `sym` columns after the `map` times out.
    const complete = rows.filter((row) => row.symbols.every((symbol) => symbol !== null && symbol !== unknown));
    return complete.map((row) => ({
        symbols: Object.fromEntries(positionLabels.map((label, index) => [label, row.symbols[index]!])),
        count: row.count,
    }));
}

/** The patterns on at least `minShare` of the reads (of those covered at every position). */
export function filterCooccurrenceByMinShare(
    patterns: readonly CooccurrencePattern[],
    minShare: number,
): CooccurrencePattern[] {
    const total = patterns.reduce((sum, pattern) => sum + pattern.count, 0);
    return patterns.filter((pattern) => pattern.count / total >= minShare);
}
