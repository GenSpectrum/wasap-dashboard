import { useDateExtent } from '../dataLayer/hooks/lookups/dateExtent';
import { type RhydbReadFilter } from '../dataLayer/queries/filter';

/**
 * The dates the filter's sampling date has now, for a link that shows the same later: a preset like
 * "Most recent 90 days" or "All times" moves with the dataset's newest sample. An open end, as "All
 * times" has, is the dataset's oldest or newest sampling date, the same dates the presets are resolved
 * against (see `useResolvedSamplingDate`), so this read is usually cached. Until it is in, or if it
 * fails, that end stays open.
 */
export function usePinnedSamplingDate(filter: Pick<RhydbReadFilter, 'samplingDateFrom' | 'samplingDateTo'>): {
    dateFrom: string | undefined;
    dateTo: string | undefined;
} {
    const hasOpenEnd = filter.samplingDateFrom === undefined || filter.samplingDateTo === undefined;
    const { data: dateExtent } = useDateExtent({}, { enabled: hasOpenEnd });
    return {
        dateFrom: filter.samplingDateFrom ?? dateExtent?.min,
        dateTo: filter.samplingDateTo ?? dateExtent?.max,
    };
}
