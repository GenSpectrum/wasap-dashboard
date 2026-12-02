import { type ReactNode, useState } from 'react';

import { DatasetFilterPanel } from './DatasetFilterPanel';
import { useOrganismLayoutContext } from './OrganismLayout';
import { type AnalysisMode } from '../../pageState/analysisFilter';
import { modeIcon, modeTitle } from '../../pageState/modes';
import { ModeAbout } from '../filterSidebar/InfoBlocks';
import { HelpButton } from '../ui/HelpButton';

/**
 * The filter panel of an analysis mode on the left, and on the right the panel for the
 * dataset filter (the same for all modes) above the results. The sidebar and the results
 * fill the height of the page, in their own shade of grey. The sidebar opens with the full title
 * of the mode, with an info icon at the end of its row that says what the mode shows.
 *
 * Below lg, the sidebar sits above the results and is collapsed behind a button, so that a
 * phone shows the results first: the filters always have values, so there is something to show.
 * There, the title is only there for screen readers: the menu in the header names the page already,
 * and the info icon sits next to the button instead.
 */
export function ModePageLayout({
    mode,
    about,
    withGranularity = true,
    sidebar,
    children,
}: {
    mode: AnalysisMode;
    /** In place of the mode's usual about text, where it depends on the organism. */
    about?: ReactNode;
    /** Whether the dataset filter offers the granularity: not for a mode that shows nothing over time. */
    withGranularity?: boolean;
    sidebar: ReactNode;
    children: ReactNode;
}) {
    const { dataset, onDatasetChange } = useOrganismLayoutContext();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const info = (
        <HelpButton
            info={
                <div className='w-80 max-w-full text-sm font-normal text-gray-700'>
                    <ModeAbout mode={mode} about={about} />
                </div>
            }
            ariaLabel='About this mode'
            size='small'
            placement='right-start'
            interactive
        />
    );

    return (
        <div className='flex-1 grid-cols-[300px_1fr] lg:grid'>
            <div className='bg-stone-200 px-4 py-3 lg:px-6'>
                <div className='lg:mb-4 lg:flex lg:items-center lg:gap-2 lg:border-b lg:border-stone-300 lg:pb-3'>
                    <h1 className='sr-only lg:not-sr-only'>
                        <span className='flex items-center gap-2 text-base font-semibold text-stone-800'>
                            <span className={`iconify ${modeIcon(mode)} shrink-0 text-lg`} />
                            {modeTitle(mode)}
                        </span>
                    </h1>
                    <div className='ml-auto hidden lg:block'>{info}</div>
                </div>
                <div className='flex items-center gap-2 lg:hidden'>
                    <button
                        type='button'
                        className='flex flex-1 items-center justify-between py-1 text-sm font-semibold text-gray-700'
                        aria-expanded={isSidebarOpen}
                        onClick={() => setIsSidebarOpen((isOpen) => !isOpen)}
                    >
                        Analysis filters
                        <span
                            className={`iconify text-xl ${isSidebarOpen ? 'mdi--chevron-up' : 'mdi--chevron-down'}`}
                        />
                    </button>
                    {info}
                </div>
                <div className={`${isSidebarOpen ? 'mt-3 mb-3' : 'hidden'} lg:m-0 lg:block`}>{sidebar}</div>
            </div>
            {/* The dataset filter heads the results, on their background. */}
            <div className='flex min-w-0 flex-col bg-stone-50'>
                <DatasetFilterPanel value={dataset} onChange={onDatasetChange} withGranularity={withGranularity} />
                <div className='flex-1 space-y-4 p-4 lg:p-6'>{children}</div>
            </div>
        </div>
    );
}
