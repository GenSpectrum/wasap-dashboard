import DOMPurify from 'dompurify';
import { Fragment, type FC } from 'react';

import { useMutationAnnotationsProvider } from './MutationAnnotationsContext';
import { useMutationLinkProvider } from './MutationLinkTemplateContext';
import { type Deletion, type Substitution, type SequenceType } from '../../domain/mutations';
import { useSwissModelLink } from '../swissModel/SwissModelLinksContext';
import { InfoHeadline1, InfoHeadline2, InfoParagraph } from '../ui/Info';
import { Modal } from '../ui/Modal';
import { SwissModelLogo } from '../ui/icons/SwissModelLogo';

// The dashboard may be embedded in an iframe, so links in annotation descriptions open in a new tab.
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A' && node.hasAttribute('href')) {
        node.setAttribute('target', '_blank');
        node.setAttribute('rel', 'noopener noreferrer');
    }
});

export type AnnotatedMutationProps = {
    mutation: Substitution | Deletion;
    sequenceType: SequenceType;
};

export const AnnotatedMutation: FC<AnnotatedMutationProps> = ({ mutation, sequenceType }) => {
    const annotationsProvider = useMutationAnnotationsProvider();
    const linkProvider = useMutationLinkProvider();

    const link = linkProvider(mutation, sequenceType);
    const swissModelLink = useSwissModelLink(mutation.code);
    let innerLabel = <>{mutation.code}</>;
    if (link !== undefined) {
        innerLabel = (
            <a
                className='hover:text-brand-800 focus:ring-brand-300 underline focus:ring-2 focus:outline-none'
                href={link}
                target='_blank'
                rel='noopener noreferrer'
            >
                {mutation.code}
            </a>
        );
    }

    // After the annotations' symbols, as one more of them.
    const swissModelSup = swissModelLink !== undefined && (
        <sup>
            <a
                className='ml-0.5 inline-block opacity-80 hover:opacity-100'
                href={swissModelLink}
                target='_blank'
                rel='noopener noreferrer'
                title={`${mutation.code} on the 3D structure at SWISS-MODEL`}
                aria-label={`${mutation.code} at SWISS-MODEL`}
            >
                <SwissModelLogo className='size-2.5' />
            </a>
        </sup>
    );

    const mutationAnnotations = annotationsProvider(mutation, sequenceType);

    if (mutationAnnotations === undefined || mutationAnnotations.length === 0) {
        return (
            <>
                {innerLabel}
                {swissModelSup}
            </>
        );
    }

    const modalContent = (
        <div className='block'>
            <InfoHeadline1>Annotations for {mutation.code}</InfoHeadline1>
            {mutationAnnotations.map((resolved) => (
                <Fragment key={resolved.annotation.name}>
                    <InfoHeadline2>{resolved.name}</InfoHeadline2>
                    <InfoParagraph>
                        <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(resolved.description) }} />
                    </InfoParagraph>
                </Fragment>
            ))}
        </div>
    );

    return (
        <>
            {innerLabel}
            <Modal buttonClassName={'select-text cursor-pointer'} modalContent={modalContent}>
                <sup className='decoration-red-600 hover:underline focus-visible:underline'>
                    {mutationAnnotations
                        .map((resolved) => resolved.annotation.symbol)
                        .map((symbol, index) => (
                            <Fragment key={symbol}>
                                <span className='text-red-600'>{symbol}</span>
                                {index !== mutationAnnotations.length - 1 && ','}
                            </Fragment>
                        ))}
                </sup>
            </Modal>
            {swissModelSup}
        </>
    );
};
