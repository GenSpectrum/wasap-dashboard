import rhydbLogo from '../../assets/logos/rhydb.png';
import vpipeLogo from '../../assets/logos/v-pipe.svg';

const poweredBy = [
    { name: 'V-pipe', href: 'https://cbg-ethz.github.io/V-pipe/', logo: vpipeLogo },
    { name: 'RhyDB', href: 'https://rhydb.org/', logo: rhydbLogo },
];

/** The footer of every page: the tools the dashboard is built on. */
export function AppFooter() {
    return (
        <footer className='border-t border-stone-300 bg-stone-200'>
            <div className='flex flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 py-1.5 text-xs text-stone-500'>
                <span>Powered by</span>
                {poweredBy.map(({ name, href, logo }) => (
                    <a key={name} href={href} target='_blank' rel='noopener noreferrer'>
                        <img src={logo} alt={name} className='h-5 w-auto' />
                    </a>
                ))}
            </div>
        </footer>
    );
}
