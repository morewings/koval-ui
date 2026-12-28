import {forwardRef} from 'react';
import classNames from 'classnames';

import type {DataAttributes, LibraryProps} from '@/internal/LibraryAPI';

import classes from './Text.module.css';

export type Props = DataAttributes &
    LibraryProps & {
        /**
         * Upper numeric bound of the measured range
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/meter#max
         * @see https://koval.support/docs/typography/components
         */
        max: number;
        /**
         * Lower numeric bound of the measured range
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/meter#min
         */
        min: number;
        /**
         * Current numeric value within the range
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/meter#value
         */
        value: number;
        /**
         * Upper numeric bound of the low end of the measured range
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/meter#low
         */
        low?: number;
        /**
         * Lower numeric bound of the high end of the measured range
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/meter#high
         */
        high?: number;
        /**
         * Optimal numeric value for the gauge
         * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/meter#optimum
         */
        optimum?: number;
    };

/**
 * @see https://koval.support/docs/typography/components
 */
export const Meter = forwardRef<HTMLMeterElement, Props>(
    ({max, min, value, low, high, optimum, className, ...nativeProps}, ref) => {
        return (
            <meter
                {...nativeProps}
                min={min}
                max={max}
                low={low}
                high={high}
                optimum={optimum}
                value={value}
                className={classNames(classes.meter, className)}
                ref={ref}>
                {value}
            </meter>
        );
    }
);

Meter.displayName = 'Meter';
