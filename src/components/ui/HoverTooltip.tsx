import { flip, offset, shift } from '@floating-ui/dom';
import { type Placement } from '@floating-ui/utils';
import { useEffect, useRef, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from 'react';
import { createPortal } from 'react-dom';

import { useCloseOnEsc, useFloatingUi } from './floatingUiHooks';

export const TOOLTIP_BASE_STYLES = 'z-10 w-max max-w-[calc(100vw-16px)] bg-white p-4 border border-gray-200';

const TOOLTIP_MIDDLEWARE = [offset(4), flip(), shift({ padding: 8 })];

/**
 * Shows `content` next to the children while the mouse is over them or the focus is in them.
 * The content is only rendered while it is shown. It is positioned `fixed`, so a container that
 * scrolls or clips its overflow doesn't cut it off, and moved back into view at the edge of the
 * window. With `focusable`, the children can be focused themselves (for children without anything
 * focusable in them, such as plain text). With `interactive`, it closes a moment after the mouse
 * leaves, and stays open while the mouse is over the content, so that links in it can be clicked.
 */
export function HoverTooltip({
    content,
    placement = 'bottom',
    focusable = false,
    interactive = false,
    className,
    children,
}: {
    content: ReactNode;
    placement?: Placement;
    focusable?: boolean;
    interactive?: boolean;
    className?: string;
    children: ReactNode;
}) {
    const [isOpen, setIsOpen] = useState(false);
    const referenceRef = useRef<HTMLDivElement>(null);
    const closeTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(closeTimeoutRef.current), []);

    // The content is a React child of this div, though rendered into the body, so entering it
    // counts as entering the div and cancels the close.
    const open = () => {
        clearTimeout(closeTimeoutRef.current);
        setIsOpen(true);
    };
    const close = () => {
        clearTimeout(closeTimeoutRef.current);
        if (interactive) {
            closeTimeoutRef.current = setTimeout(() => setIsOpen(false), 150);
        } else {
            setIsOpen(false);
        }
    };

    return (
        <div
            ref={referenceRef}
            className={className}
            tabIndex={focusable ? 0 : undefined}
            onMouseEnter={open}
            onMouseLeave={close}
            onFocus={open}
            onBlur={close}
        >
            {children}
            {isOpen && (
                <OpenTooltip referenceRef={referenceRef} placement={placement} setIsOpen={setIsOpen}>
                    {content}
                </OpenTooltip>
            )}
        </div>
    );
}

/** Listens for Escape only while open, as there can be many closed ones on a page. */
function OpenTooltip({
    setIsOpen,
    ...props
}: Parameters<typeof FloatingTooltip>[0] & { setIsOpen: Dispatch<SetStateAction<boolean>> }) {
    useCloseOnEsc(setIsOpen);
    return <FloatingTooltip {...props} />;
}

/**
 * A tooltip box next to `referenceRef`. Render it only while it is shown. It is rendered into the
 * body, so it doesn't take on the text styles of where it is used, e.g. a centered, bold, unwrapped
 * table header.
 */
export function FloatingTooltip({
    referenceRef,
    placement,
    className = '',
    children,
}: {
    referenceRef: RefObject<HTMLElement | null>;
    placement: Placement;
    className?: string;
    children: ReactNode;
}) {
    const floatingRef = useRef<HTMLDivElement>(null);
    useFloatingUi(referenceRef, floatingRef, TOOLTIP_MIDDLEWARE, placement, 'fixed');
    return createPortal(
        <div ref={floatingRef} role='tooltip' className={`fixed top-0 left-0 ${TOOLTIP_BASE_STYLES} ${className}`}>
            {children}
        </div>,
        document.body,
    );
}
