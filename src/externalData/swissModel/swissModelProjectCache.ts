import { z } from 'zod';

const STORAGE_KEY = 'wasap.swissModelProjects';

/** Who wants to know when a project is kept (`subscribeToSwissModelProjects`). */
const listeners = new Set<() => void>();

/**
 * How long a project ID is kept. SWISS-MODEL deletes annotation projects after 7 days; a day less,
 * so that a link from the cache doesn't lead to a project that is gone by the time it is opened.
 */
export const SWISS_MODEL_PROJECT_MAX_AGE_MS = 6 * 24 * 60 * 60 * 1000;

const storedProjectsSchema = z.record(
    z.string(),
    z.object({
        projectId: z.string(),
        /** When the project was created, in ms since the epoch. */
        createdAt: z.number(),
    }),
);
type StoredProjects = z.infer<typeof storedProjectsSchema>;

/**
 * A short key for an upload, from its title and annotations: the same mutations, colours and
 * comments give the same key, so they don't make another project. (cyrb53, a fast 53-bit hash: the
 * keys only need to tell a few uploads of one browser apart.)
 */
export function swissModelUploadKey(content: string): string {
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let i = 0; i < content.length; i++) {
        const char = content.charCodeAt(i);
        h1 = Math.imul(h1 ^ char, 2654435761);
        h2 = Math.imul(h2 ^ char, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** The stored projects that haven't expired yet. Nothing if local storage can't be read. */
function readProjects(now: number): StoredProjects {
    try {
        const parsed = storedProjectsSchema.safeParse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}'));
        if (!parsed.success) {
            return {};
        }
        return Object.fromEntries(
            Object.entries(parsed.data).filter(
                ([, { createdAt }]) => createdAt <= now && now - createdAt < SWISS_MODEL_PROJECT_MAX_AGE_MS,
            ),
        );
    } catch {
        return {};
    }
}

/** The ID of the project made for the upload with `key`, if it was made less than the max age ago. */
export function getCachedSwissModelProject(key: string, now = Date.now()): string | undefined {
    return (readProjects(now)[key] as StoredProjects[string] | undefined)?.projectId;
}

/** Keeps the ID of the project just made for the upload with `key`, and drops the expired ones. */
export function cacheSwissModelProject(key: string, projectId: string, now = Date.now()) {
    const projects = { ...readProjects(now), [key]: { projectId, createdAt: now } };
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
        // Then the project is only known while the upload's result is (see `useSwissModelProject`).
    }
    listeners.forEach((listener) => listener());
}

function onStorage(event: StorageEvent) {
    // A project kept in another tab.
    if (event.key === STORAGE_KEY || event.key === null) {
        listeners.forEach((listener) => listener());
    }
}

/** Calls `listener` whenever a project is kept, in this tab or another; returns the unsubscribe. */
export function subscribeToSwissModelProjects(listener: () => void): () => void {
    if (listeners.size === 0) {
        window.addEventListener('storage', onStorage);
    }
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
            window.removeEventListener('storage', onStorage);
        }
    };
}
