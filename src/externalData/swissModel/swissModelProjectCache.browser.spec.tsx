import { beforeEach, describe, expect, test } from 'vitest';

import {
    cacheSwissModelProject,
    getCachedSwissModelProject,
    SWISS_MODEL_PROJECT_MAX_AGE_MS,
    subscribeToSwissModelProjects,
    swissModelUploadKey,
} from './swissModelProjectCache';

const DAY = 24 * 60 * 60 * 1000;
const start = Date.UTC(2026, 10, 1);

describe('the SWISS-MODEL project cache', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    test('gives back the project of an upload', () => {
        cacheSwissModelProject('a', 'project-a', start);

        expect(getCachedSwissModelProject('a', start + DAY)).toBe('project-a');
        expect(getCachedSwissModelProject('b', start + DAY)).toBeUndefined();
    });

    test('forgets a project before SWISS-MODEL deletes it after 7 days', () => {
        cacheSwissModelProject('a', 'project-a', start);

        expect(getCachedSwissModelProject('a', start + SWISS_MODEL_PROJECT_MAX_AGE_MS - 1)).toBe('project-a');
        expect(getCachedSwissModelProject('a', start + SWISS_MODEL_PROJECT_MAX_AGE_MS)).toBeUndefined();
        expect(SWISS_MODEL_PROJECT_MAX_AGE_MS).toBeLessThan(7 * DAY);
    });

    test('drops expired projects from the storage when it keeps a new one', () => {
        cacheSwissModelProject('old', 'project-old', start);
        cacheSwissModelProject('new', 'project-new', start + 6 * DAY);

        expect(Object.keys(JSON.parse(localStorage.getItem('wasap.swissModelProjects') ?? '{}'))).toEqual(['new']);
    });

    test('is empty if the storage holds something else', () => {
        localStorage.setItem('wasap.swissModelProjects', 'not json');

        expect(getCachedSwissModelProject('a', start)).toBeUndefined();
        cacheSwissModelProject('a', 'project-a', start);
        expect(getCachedSwissModelProject('a', start)).toBe('project-a');
    });
});

describe('swissModelUploadKey', () => {
    test('is the same for the same content and differs for other content', () => {
        expect(swissModelUploadKey('S:N501Y')).toBe(swissModelUploadKey('S:N501Y'));
        expect(swissModelUploadKey('S:N501Y')).not.toBe(swissModelUploadKey('S:N501T'));
    });
});

describe('subscribeToSwissModelProjects', () => {
    test('tells about a project kept, until unsubscribed', () => {
        let calls = 0;
        const unsubscribe = subscribeToSwissModelProjects(() => calls++);

        cacheSwissModelProject('a', 'project-a', start);
        unsubscribe();
        cacheSwissModelProject('b', 'project-b', start);

        expect(calls).toBe(1);
    });
});
