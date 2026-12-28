import type {AriaAttributes, HTMLAttributes} from 'react';

type DataAttributeKey = `data-${string}`;

export type DataAttributes = Record<DataAttributeKey, string>;

export type LibraryProps = AriaAttributes & {
    /**
     * A unique identifier for the component, useful for accessibility and styling purposes.
     * @see https://koval.support/docs/component-api#id-string
     */
    id?: string;
    /**
     * Set native ARIA role attribute
     * @see https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles
     * @see https://koval.support/docs/component-api#role-htmlattributeshtmlelementrole
     */
    role?: HTMLAttributes<HTMLDivElement>['role'];
    /**
     * Specify additional CSS class. This allows you to use styled(Component)
     * or the css prop in styled-components or emotion.
     * @see https://koval.support/docs/component-api#classname-string-optional
     */
    className?: HTMLAttributes<HTMLDivElement>['className'];
};
