import type { ReactNode } from 'react';

import { GIT_COMMIT_SHORT, GIT_COMMIT_URL } from '../buildInfo';

function ExternalLink({
    href,
    className = 'link',
    children,
}: {
    href: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <a className={className} href={href} target='_blank' rel='noopener noreferrer'>
            {children}
        </a>
    );
}

const NIH_FOOTNOTE_ID = 'footnote-nih';
const NIH_FOOTNOTE_REF_ID = 'footnote-nih-ref';

type Person = { name: string; github?: string };

// Ordered like paper authors: most hands-on contributors first, PIs last.
const CORE_TEAM: Person[] = [
    { name: 'Felix Hennig', github: 'fhennig' },
    { name: 'Alexander Taepper', github: 'taepper' },
    { name: 'Ivan Topolsky', github: 'DrYak' },
    { name: 'Pelin Icer Baykal', github: 'picerbaykal' },
    { name: 'Fabian Engelniederhammer', github: 'fengelniederhammer' },
    { name: 'Chaoran Chen', github: 'chaoran-chen' },
    { name: 'Tanja Stadler', github: 'tanja819' },
    { name: 'Niko Beerenwinkel', github: 'beerenwinkel' },
];

const FORMER_MEMBERS: Person[] = [{ name: 'Gordon J. Koehn', github: 'gordonkoehn' }];

function PeopleList({ people }: { people: Person[] }) {
    return (
        <ul className='list-disc pl-8 text-gray-700'>
            {people.map(({ name, github }) => (
                <li key={name}>
                    {name}
                    {github !== undefined && (
                        <>
                            {' '}
                            (<ExternalLink href={`https://github.com/${github}`}>@{github}</ExternalLink>)
                        </>
                    )}
                </li>
            ))}
        </ul>
    );
}

type Paper = { citation: string; doi: string };
type Tool = { name: string; url: string; role: string; papers: Paper[] };

const V_PIPE: Tool = {
    name: 'V-pipe',
    url: 'https://cbg-ethz.github.io/V-pipe/',
    role: 'computational pipeline for viral sequencing data',
    papers: [
        {
            citation:
                'Fuhrmann L, Jablonski KP, Topolsky I, et al. V-pipe 3.0: a sustainable pipeline for within-sample viral genetic diversity estimation. GigaScience 13, giae065 (2024).',
            doi: '10.1093/gigascience/giae065',
        },
        {
            citation:
                'Posada-Céspedes S, Seifert D, Topolsky I, Jablonski KP, Metzner KJ, Beerenwinkel N. V-pipe: a computational pipeline for assessing viral genetic diversity from high-throughput data. Bioinformatics 37(12), 1673–1680 (2021).',
            doi: '10.1093/bioinformatics/btab015',
        },
    ],
};

/** Methods for analyzing mixed samples that V-pipe integrates. */
const INTEGRATED_INTO_V_PIPE: Tool[] = [
    {
        name: 'LolliPop',
        url: 'https://github.com/cbg-ethz/LolliPop',
        role: 'lineage deconvolution',
        papers: [
            {
                citation:
                    'Dreifuss D, Topolsky I, Icer Baykal P, Beerenwinkel N. Tracking SARS-CoV-2 genomic variants in wastewater sequencing data with LolliPop. medRxiv (2022).',
                doi: '10.1101/2022.11.02.22281825',
            },
        ],
    },
    {
        name: 'COJAC',
        url: 'https://github.com/cbg-ethz/cojac',
        role: 'detection of mutations co-occurring on the same reads',
        papers: [
            {
                citation:
                    'Jahn K, Dreifuss D, Topolsky I, et al. Early detection and surveillance of SARS-CoV-2 genomic variants in wastewater using COJAC. Nature Microbiology 7, 1151–1160 (2022).',
                doi: '10.1038/s41564-022-01185-x',
            },
        ],
    },
];

const RHYDB: Tool = {
    name: 'RhyDB',
    url: 'https://rhydb.org/',
    role: 'the database behind the interactive queries',
    papers: [],
};

function ToolEntry({ tool, bold = false }: { tool: Tool; bold?: boolean }) {
    return (
        <li>
            <ExternalLink href={tool.url} className={bold ? 'link font-bold' : 'link'}>
                {tool.name}
            </ExternalLink>{' '}
            — {tool.role}
            {tool.papers.map((paper) => (
                <p key={paper.doi} className='mt-1 text-sm text-gray-600'>
                    {paper.citation} <ExternalLink href={`https://doi.org/${paper.doi}`}>doi:{paper.doi}</ExternalLink>
                </p>
            ))}
        </li>
    );
}

/** What the data is: where the samples come from and what the reads show. */
function DataInfo() {
    return (
        <div className='space-y-3 text-gray-700'>
            <p>
                The dashboard shows short reads from wastewater samples collected several times per week at six Swiss
                treatment plants: Basel (BS), Chur (GR), Geneva (GE), Laupen (BE), Lugano (TI) and Zurich (ZH).
                Together, their catchment areas cover about 1.4 million people. The samples are amplicon-sequenced by
                the FGCZ on an Element Biosciences AVITI.
            </p>
            <p>
                Since wastewater pools viruses from many infected people, each sample contains a mix of variants. The
                dashboard shows the individual reads from each sample, which makes it possible to track mutations over
                time and across locations. (See video on{' '}
                <ExternalLink href='https://youtu.be/ss1K3j3iSpQ'>Youtube</ExternalLink> demonstrating how to track
                mutations).
            </p>
            <p>
                Read depth varies considerably between samples; after processing, the largest samples contain about 2.25
                million reads. The full data is available for download at{' '}
                <ExternalLink href='https://db.wasap.genspectrum.org'>db.wasap.genspectrum.org</ExternalLink>.
            </p>
        </div>
    );
}

/** How the reads were processed, step by step. */
function DataProcessingInfo() {
    return (
        <div>
            <p className='text-gray-700'>The reads are processed with these tools:</p>
            <ul className='mt-2 list-disc pl-8 text-gray-700'>
                <li>
                    <ExternalLink href='https://cbg-ethz.github.io/V-pipe/'>V-pipe</ExternalLink>, our computational
                    pipeline for processing viral sequencing data and analyzing mixed samples, preprocesses the reads
                    and aligns them with <ExternalLink href='https://github.com/lh3/bwa'>BWA</ExternalLink>.
                </li>
                <li>
                    <ExternalLink href='https://github.com/cbg-ethz/sr2silo'>sr2silo</ExternalLink> merges read pairs
                    and translates the reads to amino acids with{' '}
                    <ExternalLink href='https://github.com/bbuchfink/diamond'>DIAMOND</ExternalLink>.
                </li>
                <li>
                    <ExternalLink href='https://rhydb.org/'>RhyDB</ExternalLink> stores the processed reads and answers
                    the dashboard&rsquo;s queries interactively.
                </li>
            </ul>
            <p className='mt-2 text-gray-700'>
                The dashboard shows the reads both as nucleotides and translated to amino acids. Each step is described
                below.
            </p>

            <h3 className='mt-4 mb-2 text-base font-semibold'>Quality control and preprocessing</h3>
            <p className='text-gray-700'>
                Reads are preprocessed with{' '}
                <ExternalLink href='https://cbg-ethz.github.io/V-pipe/'>V-pipe</ExternalLink>.
            </p>
            <ul className='mt-2 list-disc pl-8 text-gray-700'>
                <li>
                    Reads shorter than 80% of the intended length (i.e. under 200bp for SARS-CoV-2, where reads are
                    250bp) are removed.
                </li>
                <li>Reads with more than 4 ambiguous (N) bases are removed.</li>
                <li>Both ends of a read are trimmed if the quality score falls below 30.</li>
                <li>Reads are removed when the mean quality over a sliding window of 10 bases falls below 30.</li>
            </ul>

            <h3 className='mt-4 mb-2 text-base font-semibold'>Alignment</h3>
            <p className='text-gray-700'>
                As part of V-pipe, reads are aligned with{' '}
                <ExternalLink href='https://github.com/lh3/bwa'>BWA</ExternalLink> to the reference genome:
            </p>
            <ul className='mt-2 list-disc pl-8 text-gray-700'>
                <li>
                    SARS-CoV-2:{' '}
                    <ExternalLink href='https://www.ncbi.nlm.nih.gov/nuccore/1798174254'>
                        Wuhan-Hu-1, NC_045512.2
                    </ExternalLink>
                </li>
                <li>
                    RSV-A:{' '}
                    <ExternalLink href='https://www.ncbi.nlm.nih.gov/nuccore/2655169068'>
                        hRSV/A/England/397/2017, PP109421.1
                    </ExternalLink>
                </li>
                <li>
                    RSV-B:{' '}
                    <ExternalLink href='https://www.ncbi.nlm.nih.gov/nuccore/2425566180'>
                        hRSV/B/Australia/VIC-RCH056/2019, OP975389.1
                    </ExternalLink>
                </li>
            </ul>

            <h3 className='mt-4 mb-2 text-base font-semibold'>Subsampling</h3>
            <p className='text-gray-700'>
                To keep queries fast and predictable, each sample is randomly subsampled to at most 4.5 million BAM
                records. The cap counts BAM records, not fragments: both mates of a pair count separately, and mates are
                always kept or dropped together. Because subsampling is random, it is expected to keep the variant
                allele frequencies and the haplotype structure intact.
            </p>

            <h3 className='mt-4 mb-2 text-base font-semibold'>Merging paired-end reads</h3>
            <p className='text-gray-700'>
                In paired-end sequencing, each DNA fragment is read from both ends, giving two reads (mates) with the
                same read name. <ExternalLink href='https://github.com/cbg-ethz/sr2silo'>sr2silo</ExternalLink> merges
                each pair into one read that spans the whole fragment; reads without a mate are kept as they are. As a
                result, the read count is roughly half the number of subsampled BAM records.
            </p>

            <h3 className='mt-4 mb-2 text-base font-semibold'>Translation</h3>
            <p className='text-gray-700'>
                For the amino acid view, <ExternalLink href='https://github.com/cbg-ethz/sr2silo'>sr2silo</ExternalLink>{' '}
                translates and aligns the reads with{' '}
                <ExternalLink href='https://github.com/bbuchfink/diamond'>DIAMOND</ExternalLink>.
            </p>

            <h3 className='mt-4 mb-2 text-base font-semibold'>Database</h3>
            <p className='text-gray-700'>
                The processed reads are loaded into <ExternalLink href='https://rhydb.org/'>RhyDB</ExternalLink>, which
                answers the dashboard&rsquo;s queries interactively.
            </p>
        </div>
    );
}

/** The `/:organismPath/about` route: what the dashboard is, where its data comes from, what it builds on, and who is behind it. */
export function AboutPage() {
    return (
        <div className='flex-1 bg-white p-4 lg:p-6'>
            <div className='mx-auto max-w-3xl space-y-8'>
                <div className='space-y-3'>
                    <h1 className='text-2xl font-semibold'>About W-ASAP</h1>
                    <p className='text-gray-700'>
                        This dashboard visualizes pathogen sequencing data from Swiss wastewater for researchers and
                        public health professionals. It provides access to interactive tools for querying hundreds of
                        millions of short reads in real time to identify and track variants. It currently supports
                        SARS-CoV-2 and respiratory syncytial virus (RSV), with plans to add influenza.
                    </p>
                    <p className='text-gray-700'>
                        The project is part of Switzerland&rsquo;s broader wastewater-based disease surveillance
                        program, with sequencing performed by the{' '}
                        <ExternalLink href='https://fgcz.ch/'>Functional Genomics Center Zurich (FGCZ)</ExternalLink>.
                        For more information about the program, see{' '}
                        <ExternalLink href='https://wise.ethz.ch'>wise.ethz.ch</ExternalLink>.
                    </p>
                </div>

                <section>
                    <h2 className='mb-3 text-xl font-semibold'>Contact</h2>
                    <p className='text-gray-700'>
                        For questions and suggestions, please open an issue in our{' '}
                        <ExternalLink href='https://github.com/GenSpectrum/wasap-dashboard/issues'>
                            GitHub repository
                        </ExternalLink>
                        .
                    </p>
                </section>

                <section>
                    <h2 className='mb-3 text-xl font-semibold'>Funding statement</h2>
                    <p className='text-gray-700'>
                        W-ASAP is funded by <ExternalLink href='https://ethz.ch/en.html'>ETH Zurich</ExternalLink>, the{' '}
                        <ExternalLink href='https://www.sib.swiss/'>
                            Swiss Institute of Bioinformatics (SIB)
                        </ExternalLink>
                        , <ExternalLink href='http://swissuniversities.ch/'>swissuniversities</ExternalLink> and NIH
                        <sup>
                            <a id={NIH_FOOTNOTE_REF_ID} className='link' href={`#${NIH_FOOTNOTE_ID}`}>
                                *
                            </a>
                        </sup>{' '}
                        through the{' '}
                        <ExternalLink href='https://pathogendatanetwork.org/'>Pathogen Data Network</ExternalLink>.
                    </p>
                </section>

                <section>
                    <h2 className='mb-3 text-xl font-semibold'>Data</h2>
                    <DataInfo />
                </section>

                <section>
                    <h2 className='mb-3 text-xl font-semibold'>Data processing</h2>
                    <DataProcessingInfo />
                </section>

                <section>
                    <h2 className='mb-3 text-xl font-semibold'>Tools and methods</h2>
                    <p className='text-gray-700'>
                        The data processing behind W-ASAP builds on V-pipe. V-pipe handles read preprocessing and
                        alignment and integrates further methods for analyzing mixed samples, such as LolliPop and
                        COJAC.
                    </p>
                    <ul className='mt-3 space-y-4 text-gray-700'>
                        <ToolEntry tool={V_PIPE} bold />
                        <li className='pl-8'>
                            Integrated into V-pipe:
                            <ul className='mt-1 space-y-4'>
                                {INTEGRATED_INTO_V_PIPE.map((tool) => (
                                    <ToolEntry key={tool.name} tool={tool} />
                                ))}
                            </ul>
                        </li>
                        <ToolEntry tool={RHYDB} />
                    </ul>
                </section>

                <section>
                    <h2 className='mb-3 text-xl font-semibold'>Team</h2>
                    <p className='mb-3 text-gray-700'>
                        W-ASAP is developed at ETH Zurich and the SIB Swiss Institute of Bioinformatics.
                    </p>
                    <PeopleList people={CORE_TEAM} />
                    <h3 className='mt-4 mb-2 text-base font-semibold'>Former members</h3>
                    <PeopleList people={FORMER_MEMBERS} />
                </section>

                <section>
                    <h2 className='mb-3 text-xl font-semibold'>Version</h2>
                    <p className='text-gray-700'>
                        This page was built from commit{' '}
                        {GIT_COMMIT_URL === undefined ? (
                            'unknown'
                        ) : (
                            <ExternalLink href={GIT_COMMIT_URL} className='link font-mono'>
                                {GIT_COMMIT_SHORT}
                            </ExternalLink>
                        )}
                        .
                    </p>
                </section>

                <footer className='border-t border-gray-200 pt-4'>
                    <p id={NIH_FOOTNOTE_ID} className='scroll-mt-4 text-sm text-gray-600 target:bg-yellow-50'>
                        * This resource is supported as a whole or in part by the National Institute Of Allergy And
                        Infectious Diseases of the National Institutes of Health under grant n°
                        <ExternalLink href='https://reporter.nih.gov/search/JHbtQB-XeUu8wvs3vUlFFw/project-details/10913643'>
                            U24AI183840
                        </ExternalLink>
                        , awarded to the SIB Swiss Institute of Bioinformatics. The content is solely the responsibility
                        of the authors and does not necessarily represent the official views of the National Institutes
                        of Health.{' '}
                        <a className='link' href={`#${NIH_FOOTNOTE_REF_ID}`}>
                            Back to funding statement
                        </a>
                    </p>
                </footer>
            </div>
        </div>
    );
}
