import '@fontsource/ibm-plex-mono/latin-600.css';

const SQUARE = 7;
const STEP = 9.5;
const AMPLITUDE = 5;
const FONT_SIZE = 8.5;
const LETTERS = ['W', 'A', 'S', 'A', 'P'];

const TOP = 0.5 + AMPLITUDE;
/** The squares go up and down on a wave: middle, up, middle, down, middle. */
const SQUARE_YS = [TOP, TOP - AMPLITUDE, TOP, TOP + AMPLITUDE, TOP];
const BASELINE = TOP + AMPLITUDE + SQUARE + 2.2 + FONT_SIZE * 0.72;
const WIDTH = STEP * 4 + SQUARE;
const HEIGHT = BASELINE + 1;

/**
 * The W-ASAP logo: five squares on a wave, the second one dark and the others light, in the
 * brand green, with the letters of W-ASAP underneath, one under each square. The hyphen
 * is small, in the gap between the first two squares, so that the five letters line up with them.
 * `title` is its alt text, also shown by the browser on hover. Sized by `className`.
 */
export function WasapLogo({ title, className = 'h-8' }: { title: string; className?: string }) {
    return (
        <svg
            xmlns='http://www.w3.org/2000/svg'
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className={`text-brand-700 shrink-0 ${className}`}
            role='img'
            focusable='false'
        >
            <title>{title}</title>
            {SQUARE_YS.map((y, i) => (
                <rect
                    key={i}
                    x={i * STEP}
                    y={y}
                    width={SQUARE}
                    height={SQUARE}
                    rx='1'
                    fill='currentColor'
                    opacity={i === 1 ? 1 : 0.55}
                />
            ))}
            {/* Monospaced, so that every letter is as wide as the others under its square. */}
            <g
                style={{ fontFamily: "'IBM Plex Mono', monospace" }}
                fontWeight='600'
                fontSize={FONT_SIZE}
                textAnchor='middle'
                className='fill-stone-800'
            >
                {LETTERS.map((letter, i) => (
                    <text key={i} x={i * STEP + SQUARE / 2} y={BASELINE}>
                        {letter}
                    </text>
                ))}
            </g>
            <rect
                x={SQUARE + (STEP - SQUARE) / 2 - 1.1}
                y={BASELINE - FONT_SIZE * 0.32 - 0.45}
                width='2.2'
                height='0.9'
                className='fill-stone-800'
            />
        </svg>
    );
}
