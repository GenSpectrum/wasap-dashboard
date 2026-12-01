import { useMemo, useState } from 'react';
import { Link, type To } from 'react-router-dom';

import { byPosition, distinguishingMutations, signatureOverlap, type SignatureOverlap } from './signatureOverlap';
import { HoverTooltip } from '../../ui/HoverTooltip';

/**
 * The overlap of the signatures of the lineages of a panel, as a matrix: each cell has the number
 * of mutations that tell two lineages apart (those only one of the two has). The matrix is symmetric,
 * so only the upper half is shown: the first lineage's row is full, and each row below is one cell
 * shorter. The columns run from the last lineage to the second, so that the cells stay left-aligned;
 * the first lineage needs no column. In front of the matrix, the size of each signature and the
 * number of mutations only that lineage of the panel has. Hovering a row or column label fades all
 * but the cells of that lineage, and hovering a cell all but its row and column. With
 * `manualModeLink`, a cell opens the mutations that tell its two lineages apart in the manual mode,
 * and a Unique count the mutations only that lineage has.
 */
export function SignatureOverlapTable({
    signatures,
    colors,
    manualModeLink,
}: {
    signatures: Record<string, readonly string[]>;
    colors: Map<string, string>;
    manualModeLink?: (mutations: string[]) => To;
}) {
    const overlap = useMemo(() => signatureOverlap(signatures), [signatures]);
    const { lineages, sizes, unique } = overlap;
    // the lineages of the columns, by index: from the last to the second
    const columns = lineages
        .map((_, i) => i)
        .reverse()
        .slice(0, -1);
    // as high as the longest angled label, and room on the right for the one of the last column
    const headerHeight = Math.max(...columns.map((j) => angledLabelReach(lineages[j]))) + 1.2;
    const marginRight = Math.max(0, angledLabelReach(lineages[columns[columns.length - 1]]) - HALF_COLUMN_EM);

    // the row and column to keep clear while the rest fades: both the same lineage for a label
    const [highlighted, setHighlighted] = useState<{ row: number; column: number } | undefined>(undefined);
    const fade = ({ row, column }: { row?: number; column?: number }) =>
        `transition-opacity ${highlighted !== undefined && row !== highlighted.row && column !== highlighted.column ? 'opacity-25' : ''}`;
    const highlightOnHover = (row: number, column: number) => ({
        onMouseEnter: () => setHighlighted({ row, column }),
        onMouseLeave: () => setHighlighted(undefined),
    });

    return (
        <div className='flex flex-col gap-3'>
            <table className='self-start text-sm' style={{ marginRight: `${marginRight}em` }}>
                <thead>
                    <tr>
                        <th />
                        <th className='pr-2 pb-1 text-right align-bottom font-medium'>Signature</th>
                        <th className='px-2 pb-1 text-right align-bottom font-medium'>Unique</th>
                        {columns.map((j) => (
                            <th
                                key={lineages[j]}
                                scope='col'
                                style={{ height: `${headerHeight}em` }}
                                className={`p-0 align-bottom font-medium ${fade({ column: j })}`}
                                {...highlightOnHover(j, j)}
                            >
                                {/* angled from the middle of the column up to the right */}
                                <div className='relative h-full'>
                                    <span className='absolute bottom-1.5 left-1/2 origin-bottom-left -rotate-45 whitespace-nowrap'>
                                        <LineageName lineage={lineages[j]} color={colors.get(lineages[j])} />
                                    </span>
                                </div>
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {lineages.map((row, i) => (
                        // as high as a row of cells, also for the last row, which has none
                        <tr key={row} className='h-[calc(--spacing(7)+2px)]'>
                            <th
                                scope='row'
                                className={`pr-3 text-left font-medium whitespace-nowrap ${fade({ row: i })}`}
                                {...highlightOnHover(i, i)}
                            >
                                <LineageName lineage={row} color={colors.get(row)} />
                            </th>
                            <td className={`pr-2 text-right tabular-nums ${fade({ row: i })}`}>{sizes[i]}</td>
                            <td className={`px-2 text-right ${fade({ row: i })}`}>
                                <UniqueCount lineage={row} unique={unique[i]} manualModeLink={manualModeLink} />
                            </td>
                            {columns
                                .filter((j) => j > i)
                                .map((j) => (
                                    <td
                                        key={lineages[j]}
                                        className={`p-px ${fade({ row: i, column: j })}`}
                                        {...highlightOnHover(i, j)}
                                    >
                                        <PairCell overlap={overlap} i={i} j={j} manualModeLink={manualModeLink} />
                                    </td>
                                ))}
                        </tr>
                    ))}
                </tbody>
            </table>
            <Legend />
        </div>
    );
}

/** Half the width of a column of cells (`min-w-12` and padding) in `em` of the table's `text-sm`. */
const HALF_COLUMN_EM = 1.8;

/**
 * Roughly how far an angled column label reaches up and to the right of where it starts, in `em`:
 * its dot and text, at about 0.55 em a character, at 45°.
 */
function angledLabelReach(lineage: string) {
    return (lineage.length * 0.55 + 1.2) * Math.SQRT1_2;
}

function PairCell({
    overlap,
    i,
    j,
    manualModeLink,
}: {
    overlap: SignatureOverlap;
    i: number;
    j: number;
    manualModeLink?: (mutations: string[]) => To;
}) {
    const { lineages, sizes, shared, distinguishing } = overlap;
    const [a, b] = [lineages[i], lineages[j]];
    const clickable = manualModeLink !== undefined && distinguishing[i][j] > 0;
    return (
        <HoverTooltip
            focusable
            className='flex h-7 min-w-12 items-center justify-center tabular-nums'
            content={
                <PairDetails
                    a={a}
                    b={b}
                    shared={shared[i][j]}
                    onlyA={sizes[i] - shared[i][j]}
                    onlyB={sizes[j] - shared[i][j]}
                    clickable={clickable}
                />
            }
        >
            {clickable ? (
                <Link
                    to={manualModeLink(distinguishingMutations(overlap, i, j))}
                    aria-label={`See the mutations that distinguish ${a} and ${b} over time in the manual mode`}
                    className='flex h-full w-full items-center justify-center hover:underline'
                    style={cellStyle(distinguishing[i][j])}
                >
                    {distinguishing[i][j]}
                </Link>
            ) : (
                <span
                    className='flex h-full w-full items-center justify-center'
                    style={cellStyle(distinguishing[i][j])}
                >
                    {distinguishing[i][j]}
                </span>
            )}
        </HoverTooltip>
    );
}

function UniqueCount({
    lineage,
    unique,
    manualModeLink,
}: {
    lineage: string;
    unique: string[];
    manualModeLink?: (mutations: string[]) => To;
}) {
    return (
        <HoverTooltip
            focusable
            className='tabular-nums'
            content={
                unique.length === 0 ? (
                    `Every mutation of ${lineage} is also in another lineage of the panel.`
                ) : (
                    <>
                        <MutationList title={`Only in ${lineage}:`} mutations={unique} />
                        {manualModeLink !== undefined && (
                            <p className='mt-2 text-xs text-gray-500 italic'>Click to see them over time.</p>
                        )}
                    </>
                )
            }
        >
            {manualModeLink !== undefined && unique.length > 0 ? (
                <Link
                    to={manualModeLink(byPosition(unique))}
                    aria-label={`See the mutations only ${lineage} has over time in the manual mode`}
                    className='underline decoration-dotted underline-offset-2 hover:decoration-solid'
                >
                    {unique.length}
                </Link>
            ) : (
                unique.length
            )}
        </HoverTooltip>
    );
}

function MutationList({ title, mutations }: { title: string; mutations: string[] }) {
    return (
        <div className='max-w-96 text-xs'>
            <p className='mb-1 font-medium'>{title}</p>
            <p className='font-mono'>{mutations.length === 0 ? 'none' : mutations.join(' ')}</p>
        </div>
    );
}

function LineageName({ lineage, color }: { lineage: string; color: string | undefined }) {
    return (
        <span className='flex items-center gap-1.5'>
            <span className='inline-block h-2.5 w-2.5 rounded-full' style={{ backgroundColor: color }} />
            {lineage}
        </span>
    );
}

function PairDetails({
    a,
    b,
    shared,
    onlyA,
    onlyB,
    clickable,
}: {
    a: string;
    b: string;
    shared: number;
    onlyA: number;
    onlyB: number;
    clickable: boolean;
}) {
    return (
        <div className='text-sm'>
            <dl className='grid grid-cols-[auto_auto] gap-x-3 text-sm'>
                <dt>Distinguishing</dt>
                <dd className='text-right tabular-nums'>{onlyA + onlyB}</dd>
                <dt>Only in {a}</dt>
                <dd className='text-right tabular-nums'>{onlyA}</dd>
                <dt>Only in {b}</dt>
                <dd className='text-right tabular-nums'>{onlyB}</dd>
                <dt>Shared</dt>
                <dd className='text-right tabular-nums'>{shared}</dd>
            </dl>
            {clickable && (
                <p className='mt-2 text-xs text-gray-500 italic'>
                    Click to see the distinguishing mutations over time.
                </p>
            )}
        </div>
    );
}

/**
 * Steps of the number of distinguishing mutations and their colours: red to orange up to 10, where
 * the deconvolution has little to split the shares of two lineages on, yellow up to 20, green above.
 */
const DISTINGUISHING_STEPS = [
    { upTo: 1, label: '≤ 1', color: '#e57373', text: undefined },
    { upTo: 3, label: '2–3', color: '#ef8f6b', text: undefined },
    { upTo: 5, label: '4–5', color: '#f5ab66', text: undefined },
    { upTo: 10, label: '6–10', color: '#f9c983', text: undefined },
    { upTo: 20, label: '11–20', color: '#fbe39c', text: undefined },
    { upTo: Infinity, label: '> 20', color: '#b9dfa8', text: undefined },
];

/** In steps rather than a smooth scale, so that cells are easy to compare. */
function cellStyle(distinguishing: number) {
    const step = DISTINGUISHING_STEPS.find(({ upTo }) => distinguishing <= upTo) ?? DISTINGUISHING_STEPS[0];
    return { backgroundColor: step.color, color: step.text };
}

function Legend() {
    return (
        <div className='flex flex-wrap items-center gap-2 text-xs text-gray-600'>
            <span>Distinguishing substitutions</span>
            {DISTINGUISHING_STEPS.map(({ label, color }) => (
                <span key={label} className='flex items-center gap-1'>
                    <span className='inline-block h-3 w-5' style={{ backgroundColor: color }} />
                    {label}
                </span>
            ))}
        </div>
    );
}
