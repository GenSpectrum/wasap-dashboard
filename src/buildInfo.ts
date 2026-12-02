/**
 * The git commit this build was made from, or `undefined` if unknown. Set by `vite.config.ts`: from
 * the `GIT_COMMIT` environment variable (the Docker build passes it, since `.git` isn't in the build
 * context), or else from the local git checkout.
 */
const rawCommit: string | undefined = import.meta.env.VITE_GIT_COMMIT;
export const GIT_COMMIT = rawCommit === undefined || rawCommit === '' ? undefined : rawCommit;

export const GIT_COMMIT_SHORT = GIT_COMMIT?.slice(0, 7);

export const GIT_COMMIT_URL =
    GIT_COMMIT === undefined ? undefined : `https://github.com/GenSpectrum/wasap-dashboard/commit/${GIT_COMMIT}`;
