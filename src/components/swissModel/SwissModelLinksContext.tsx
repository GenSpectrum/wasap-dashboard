import { createContext, useContext, useEffect, useState, type FC, type PropsWithChildren } from 'react';

/** The SWISS-MODEL page of each uploaded mutation, by its code. */
type SwissModelLinks = Record<string, string>;

type SwissModelLinksContextValue = {
    links: SwissModelLinks | undefined;
    setLinks: (links: SwissModelLinks | undefined) => void;
};

// Outside a provider, nothing is shown and nothing is kept.
const SwissModelLinksContext = createContext<SwissModelLinksContextValue>({
    links: undefined,
    setLinks: () => {},
});

/**
 * Lets a `SwissModelStat` inside it link the mutations shown anywhere inside it (`AnnotatedMutation`)
 * to their rows of its SWISS-MODEL project, once there is one. Only for that one stat's project: it
 * goes when the stat's project does, e.g. when the mutations change or the stat goes away.
 */
export const SwissModelLinksProvider: FC<PropsWithChildren> = ({ children }) => {
    const [links, setLinks] = useState<SwissModelLinks | undefined>(undefined);
    return <SwissModelLinksContext.Provider value={{ links, setLinks }}>{children}</SwissModelLinksContext.Provider>;
};

/** Offers `links` to the mutations for as long as they are given, and while the caller is mounted. */
export function useProvideSwissModelLinks(links: SwissModelLinks | undefined) {
    const { setLinks } = useContext(SwissModelLinksContext);
    useEffect(() => {
        if (links === undefined) {
            return;
        }
        setLinks(links);
        return () => setLinks(undefined);
    }, [links, setLinks]);
}

/** The SWISS-MODEL page of the mutation, if it is in the project of the stat on the page. */
export function useSwissModelLink(mutationCode: string): string | undefined {
    return useContext(SwissModelLinksContext).links?.[mutationCode];
}
