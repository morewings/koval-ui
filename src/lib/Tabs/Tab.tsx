import type {FC, HTMLAttributes, ReactNode} from 'react';

import classes from './Tabs.module.css';

export type Props = {
    /**
     * Set a unique name for the Tab
     * @see https://koval.support/docs/content/tabs
     */
    name: string;
    /** Panel content displayed when this tab is selected */
    children: ReactNode;
    /**
     * Provide an icon to display near Tab name
     * @see https://koval.support/docs/icons
     */
    icon?: FC<HTMLAttributes<HTMLOrSVGElement> & unknown>;
};

/**
 * @see https://koval.support/docs/content/tabs
 */
export const Tab: FC<Props> = ({children}) => {
    return <div className={classes.tab}>{children}</div>;
};
