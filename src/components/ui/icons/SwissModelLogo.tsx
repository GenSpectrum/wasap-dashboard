/**
 * SWISS-MODEL's logo, in its own colours: a red blob with a white plus. Decorative: the text next to
 * it says what it is. Sized by `className`, 1em by default.
 */
export function SwissModelLogo({ className = 'size-[1em]' }: { className?: string }) {
    return (
        <svg
            xmlns='http://www.w3.org/2000/svg'
            viewBox='7 6 24.66 24'
            className={`shrink-0 ${className}`}
            aria-hidden='true'
            focusable='false'
        >
            <path
                fill='#e3000b'
                d='M28.37 18.6c-.46-.25-.76-.7-.76-1.2v-.06c0-.5.25-.96.66-1.21a4.91 4.91 0 1 0-6.78-6.78c-.26.4-.72.65-1.22.65h-.05c-.51 0-.97-.3-1.22-.76a5.99 5.99 0 1 0-9.22 7.3A7.6 7.6 0 1 0 20.57 27.1a5.99 5.99 0 0 0 11.09-3.09 6.3 6.3 0 0 0-3.3-5.41m-5.47 0c-.5.26-.91.56-1.32.92a7.7 7.7 0 0 0-3.34-3.8q.39-.46.7-1.06c.46-.96 1.93-1.07 2.49-.1.4.66.96 1.21 1.57 1.57.4.25.66.76.66 1.26s-.3.96-.76 1.22'
            />
            <path fill='#fff' d='M12.92 22.1H11.1v1.82H9.28v1.83h1.82v1.82h1.82v-1.82h1.83v-1.83h-1.83z' />
        </svg>
    );
}
