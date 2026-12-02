import z from 'zod';

import { ampliconsConfigSchema } from '../externalData/fileBased/amplicons/ampliconsConfig';
import { lineageTreeConfigSchema } from '../externalData/fileBased/lineageTree/lineageTreeConfig';
import {
    collectionAnalysisSchema,
    cooccurrenceAnalysisSchema,
    manualAnalysisSchema,
    resistanceAnalysisSchema,
    untrackedAnalysisSchema,
    variantAnalysisSchema,
    type AnalysisMode,
} from '../pageState/analysisFilter';

/**
 * Resistance mutations defined in a collection, which is specified via the collection ID.
 */
export const resistanceMutationCollectionConfigSchema = z.object({
    collectionId: z.number(),
    name: z.string(),
    description: z.string(),
    annotationSymbol: z.string(),
});
export type ResistanceMutationCollectionConfig = z.infer<typeof resistanceMutationCollectionConfigSchema>;

export const rhydbInstanceConfigSchema = z.object({
    /** Base URL of the RhyDB instance, e.g. `https://rhydb.wasap.genspectrum.org`. */
    url: z.string(),
    table: z.string(),
    /** The indexed `DATE32` sampling-date column, used for every date filter and date grouping. */
    samplingDateColumn: z.string(),
    /** Dictionary/indexed string column backing the location dropdown. */
    locationNameColumn: z.string(),
    /** Dictionary-encoded column holding the sample ID every amplicon sequence carries. */
    sampleIdColumn: z.string(),
    /** Dictionary-encoded column holding the batch ID every amplicon sequence carries. */
    batchIdColumn: z.string(),
});
export type RhydbInstanceConfig = z.infer<typeof rhydbInstanceConfigSchema>;

/**
 * URL templates containing the placeholder '{{mutation}}', which are used to construct
 * URLs to mutations in the mutations-over-time component. Either can be left
 * out, and the mutations of that type then aren't linked: for an organism with
 * no page whose coordinates match its reference, like the influenza segments.
 */
export const linkTemplateSchema = z.object({
    nucleotideMutation: z.string().optional(),
    aminoAcidMutation: z.string().optional(),
});
export type LinkTemplate = z.infer<typeof linkTemplateSchema>;

/**
 * Where the amino acid positions of each gene lie on a UniProt protein, for showing mutations on its
 * 3D structure at SWISS-MODEL, by gene name as RhyDB's amino acid sequences are named. Genes that
 * aren't listed are left out of the upload.
 *
 * Several genes can map onto one protein: SWISS-MODEL knows SARS-CoV-2's ORF1a and ORF1b only as
 * the joined polyprotein ORF1ab, so ORF1b's positions are shifted by `offset` onto it, and ORF1a's
 * tail after the frameshift, which ORF1ab doesn't have, is cut off by `maxPosition`.
 */
export const swissModelConfigSchema = z.object({
    proteins: z.record(
        z.string(),
        z.object({
            /** The UniProt accession, e.g. `P0DTC2`. */
            uniprot: z.string().min(1),
            /** Added to the gene's position to get the protein's. 0 without. */
            offset: z.number().int().nonnegative().optional(),
            /** The gene's last position on the protein; mutations after it are left out. */
            maxPosition: z.number().int().positive().optional(),
        }),
    ),
});
export type SwissModelConfig = z.infer<typeof swissModelConfigSchema>;

/**
 * Base settings that apply to all modes.
 */
export const organismConfigBaseSchema = z.object({
    /**
     * GenSpectrum's own identifier for the organism, i.e. 'covid'. Used as a
     * cache-key component and as the `organism` parameter on GenSpectrum
     * collections-API requests (`getCollections`). Config-supplied, not
     * validated against a fixed list — this deployment's config.json is the
     * source of truth for which organisms exist.
     */
    genSpectrumOrganismName: z.string().min(1),

    /**
     * The name of the organism, i.e. 'Sars-CoV-2'
     */
    name: z.string(),

    /**
     * The path to the page of the organism, like `/covid`. The pages of the
     * analysis modes are below it (`/covid/manual`).
     * Used to generate URLs and in the breadcrumbs.
     */
    path: z.string(),

    /**
     * Object with templates to generate URLs to specific mutations.
     */
    linkTemplate: linkTemplateSchema,

    /**
     * Where people see this organism's dashboard publicly, with the placeholder `{{path}}` for the
     * page's path, search and hash (base path included), e.g.
     * `https://wise.ethz.ch/?page=viruses/sequencing/covid#{{path}}` when it is shown in a frame of
     * WISE, which loads the path after `#` in the frame (see `embedding.ts`). Used to link uploads to
     * other sites, like SWISS-MODEL's, back to the page they were made on. Optional: without it, e.g.
     * on dev servers and previews, whose address shouldn't be published, there are no such links.
     */
    publicUrlTemplate: z.string().includes('{{path}}').optional(),

    lapisBaseUrl: z.string(),

    /**
     * Native RhyDB (RhyDB) coordinates for this organism's wastewater data.
     * The RhyDB service is the same backend that sits behind `lapisBaseUrl`;
     * `src/rhydb` talks to it directly over SaneQL at `rhydb.url`.
     */
    rhydb: rhydbInstanceConfigSchema,

    defaultLocationName: z.string(),

    browseDataUrl: z.string(),
    browseDataDescription: z.string(),

    /**
     * The primer scheme the organism's data was sequenced with, which says where the amplicons are.
     * Optional: without it, the amplicon features are off. See `ampliconsConfigSchema`.
     */
    amplicons: ampliconsConfigSchema.optional(),

    /**
     * The Nextclade reference tree to take the lineage tree of the organism from, which the app loads
     * before showing a page. Optional: without it, there is no lineage tree.
     */
    lineageTree: lineageTreeConfigSchema.optional(),

    /**
     * The UniProt proteins of the genes, for the "3D structure" button of amino acid results.
     * Optional: without it, there is no button. See `swissModelConfigSchema`.
     */
    swissModel: swissModelConfigSchema.optional(),
});
export type OrganismConfigBase = z.infer<typeof organismConfigBaseSchema>;

/**
 * Mode-dependent settings, one union per mode: either the mode is off (no
 * `<mode>AnalysisModeEnabled` key at all — zod has no equivalent of TypeScript's
 * `<mode>AnalysisModeEnabled?: never`, so "absent or explicitly `undefined`" is
 * the closest fit, which is what the data below always does in practice), or
 * it's on and carries its settings.
 */
export const manualAnalysisModeConfigSchema = z.union([
    z.object({
        manualAnalysisModeEnabled: z.literal(true),
        filterDefaults: z.object({ manual: manualAnalysisSchema }),
    }),
    z.object({ manualAnalysisModeEnabled: z.undefined().optional() }),
]);

export const variantAnalysisModeConfigSchema = z.union([
    z.object({
        variantAnalysisModeEnabled: z.literal(true),
        clinicalLapis: z.object({
            lapisBaseUrl: z.string(),
            dateField: z.string(),
            lineageField: z.string(),
        }),
        filterDefaults: z.object({ variant: variantAnalysisSchema }),
        clinicalSequenceCountWarningThreshold: z.number(),
    }),
    z.object({ variantAnalysisModeEnabled: z.undefined().optional() }),
]);

export const resistanceAnalysisModeConfigSchema = z.union([
    z.object({
        resistanceAnalysisModeEnabled: z.literal(true),
        resistanceMutationCollections: z.array(resistanceMutationCollectionConfigSchema),
        filterDefaults: z.object({ resistance: resistanceAnalysisSchema.omit({ proportionRange: true }) }),
    }),
    z.object({ resistanceAnalysisModeEnabled: z.undefined().optional() }),
]);

export const untrackedAnalysisModeConfigSchema = z.union([
    z.object({
        untrackedAnalysisModeEnabled: z.literal(true),
        clinicalLapis: z.object({
            lapisBaseUrl: z.string(),
            cladeField: z.string(),
            lineageField: z.string(),
        }),
        filterDefaults: z.object({ untracked: untrackedAnalysisSchema }),
    }),
    z.object({ untrackedAnalysisModeEnabled: z.undefined().optional() }),
]);

export const cooccurrenceAnalysisModeConfigSchema = z.union([
    z.object({
        cooccurrenceAnalysisModeEnabled: z.literal(true),
        // No default amplicon by its position: `cooccurrenceDefaultAmplicon` is that, by its number.
        filterDefaults: z.object({ cooccurrence: cooccurrenceAnalysisSchema.omit({ anchorPosition: true }) }),
        /**
         * The amplicon (by its number in the primer scheme) the mode opens with, when no amplicon
         * (nor manual positions) is picked; none without. Only for nucleotides.
         */
        cooccurrenceDefaultAmplicon: z.number().int().positive().optional(),
    }),
    z.object({ cooccurrenceAnalysisModeEnabled: z.undefined().optional() }),
]);

/**
 * The CoV-Spectrum collection source, which an organism opts into independently of (and only
 * together with) the collection mode above.
 */
export const covSpectrumCollectionSourceConfigSchema = z.union([
    z.object({
        covSpectrumCollectionSourceEnabled: z.literal(true),
        collectionsApiBaseUrl: z.string(),
        collectionTitleFilter: z.string(),
    }),
    z.object({ covSpectrumCollectionSourceEnabled: z.undefined().optional() }),
]);

/**
 * The collection mode is enabled iff this is present: GenSpectrum's own collections are always
 * available then, and CoV-Spectrum's are an independent, optional addition (see
 * `covSpectrumCollectionSourceConfigSchema` above) — not every organism has a CoV-Spectrum
 * instance to pull collections from.
 */
export const collectionAnalysisModeConfigSchema = z
    .union([
        z.object({
            collectionAnalysisModeEnabled: z.literal(true),
            filterDefaults: z.object({ collection: collectionAnalysisSchema }),
            /**
             * URL template for linking out to this collection on GenSpectrum, with
             * the placeholder `{{id}}`, e.g. `https://genspectrum.org/collections/covid/{{id}}`.
             * GenSpectrum's collections-page URL slug isn't necessarily formatted
             * the same as `genSpectrumOrganismName` (the API's organism
             * identifier), so it's baked into the template rather than derived.
             */
            genSpectrumCollectionLinkOut: z.string(),
        }),
        z.object({ collectionAnalysisModeEnabled: z.undefined().optional() }),
    ])
    .and(covSpectrumCollectionSourceConfigSchema);

/**
 * The deconvolution mode estimates the prevalences of a panel of lineages. Their signatures come
 * from the lineage tree, so the organism needs one.
 */
export const deconvolutionAnalysisModeConfigSchema = z.union([
    z.object({
        deconvolutionAnalysisModeEnabled: z.literal(true),
        lineageTree: lineageTreeConfigSchema,
        /** The lineages to deconvolve, named like in the lineage tree. Fixed: the page only adds one to them. */
        deconvolutionPanel: z.array(z.string()),
    }),
    z.object({ deconvolutionAnalysisModeEnabled: z.undefined().optional() }),
]);

/**
 * All config settings for a W-ASAP dashboard page — the external, per-organism
 * unit of `config.json`'s `organisms` array (`src/config/appConfig.ts`).
 *
 * TypeScript narrows on the `<mode>AnalysisModeEnabled` flags the same way it
 * did before this was zod-derived: `if (!config.manualAnalysisModeEnabled) { … }`
 * still leaves `config.filterDefaults.manual` known-present afterwards, because
 * `z.infer` of an intersection-of-unions produces the same kind of TS union a
 * hand-written one would.
 */
export const organismConfigSchema = organismConfigBaseSchema
    .and(manualAnalysisModeConfigSchema)
    .and(variantAnalysisModeConfigSchema)
    .and(resistanceAnalysisModeConfigSchema)
    .and(untrackedAnalysisModeConfigSchema)
    .and(collectionAnalysisModeConfigSchema)
    .and(deconvolutionAnalysisModeConfigSchema)
    .and(cooccurrenceAnalysisModeConfigSchema);
export type OrganismConfig = z.infer<typeof organismConfigSchema>;

/**
 * Convenience function to get the list of enabled modes, in the order of their tabs.
 */

const MODE_ENABLED_FLAGS = {
    manual: 'manualAnalysisModeEnabled',
    variant: 'variantAnalysisModeEnabled',
    resistance: 'resistanceAnalysisModeEnabled',
    untracked: 'untrackedAnalysisModeEnabled',
    collection: 'collectionAnalysisModeEnabled',
    deconvolution: 'deconvolutionAnalysisModeEnabled',
    cooccurrence: 'cooccurrenceAnalysisModeEnabled',
} as const satisfies Record<AnalysisMode, string>;

/**
 * The config of a page where the given mode is enabled, so that the settings
 * of that mode (like `filterDefaults.manual`) are known to be there.
 */
export type OrganismConfigFor<Mode extends AnalysisMode> = Extract<
    OrganismConfig,
    { [Flag in (typeof MODE_ENABLED_FLAGS)[Mode]]: true }
>;

export function isModeEnabled<Mode extends AnalysisMode>(
    config: OrganismConfig,
    mode: Mode,
): config is OrganismConfigFor<Mode> {
    return config[MODE_ENABLED_FLAGS[mode]] === true;
}
