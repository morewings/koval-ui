import type {Dispatch, SetStateAction} from 'react';
import {useState} from 'react';

type UseSyncedState = {
    <T>(value: T): [T, Dispatch<SetStateAction<T>>];
    <TProp, TState>(
        value: TProp,
        transform: (value: TProp) => TState
    ): [TState, Dispatch<SetStateAction<TState>>];
};

/**
 * React hook that maintains local mutable state synchronized with an external value.
 * Resets local state whenever `value` changes (compared via `Object.is`) without using an effect.
 */
export const useSyncedState: UseSyncedState = <TProp, TState = TProp>(
    value: TProp,
    transform?: (value: TProp) => TState
): [TState, Dispatch<SetStateAction<TState>>] => {
    const getNextState = (input: TProp) =>
        transform ? transform(input) : (input as unknown as TState);

    const [state, setState] = useState<TState>(() => getNextState(value));
    const [prevValue, setPrevValue] = useState<TProp>(() => value);

    if (!Object.is(value, prevValue)) {
        setPrevValue(() => value);
        setState(() => getNextState(value));
    }

    return [state, setState];
};
