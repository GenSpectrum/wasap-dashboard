import { Outlet } from 'react-router-dom';

import { AppFooter } from './components/layout/AppFooter';
import { AppHeader } from './components/layout/header/AppHeader';

/**
 * The frame every route sits in: the header, the routed content and the footer. Replaces
 * the dashboards site chrome (`BaseLayout` / `Breadcrumbs`).
 */
export function AppShell() {
    return (
        <div className='flex min-h-full flex-col bg-stone-100'>
            <AppHeader />

            <main className='flex w-full flex-1 flex-col'>
                <Outlet />
            </main>

            <AppFooter />
        </div>
    );
}
