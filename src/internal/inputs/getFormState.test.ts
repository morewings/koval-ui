import {describe, expect, test} from 'vitest';

import {getFormState} from './getFormState.ts';

describe('getFormState', () => {
    test('returns an empty object when passed null', () => {
        expect(getFormState(null)).toEqual({});
    });

    test('returns an empty object for a form with no named inputs', () => {
        const form = document.createElement('form');

        const unnamedText = document.createElement('input');
        unnamedText.type = 'text';
        unnamedText.defaultValue = 'ignored';
        form.appendChild(unnamedText);

        const unnamedCheckbox = document.createElement('input');
        unnamedCheckbox.type = 'checkbox';
        unnamedCheckbox.defaultChecked = true;
        form.appendChild(unnamedCheckbox);

        expect(getFormState(form)).toEqual({});
    });

    test('serializes named controls and ignores unchecked or disabled inputs', () => {
        const form = document.createElement('form');

        const city = document.createElement('input');
        city.type = 'text';
        city.name = 'city';
        city.defaultValue = 'Kyiv';
        form.appendChild(city);

        const disabledField = document.createElement('input');
        disabledField.type = 'text';
        disabledField.name = 'disabledField';
        disabledField.defaultValue = 'skip';
        disabledField.disabled = true;
        form.appendChild(disabledField);

        const country = document.createElement('select');
        country.name = 'country';
        const optionPl = document.createElement('option');
        optionPl.value = 'pl';
        optionPl.textContent = 'Poland';
        const optionUa = document.createElement('option');
        optionUa.value = 'ua';
        optionUa.textContent = 'Ukraine';
        optionUa.selected = true;
        country.appendChild(optionPl);
        country.appendChild(optionUa);
        form.appendChild(country);

        const accepted = document.createElement('input');
        accepted.type = 'checkbox';
        accepted.name = 'accepted';
        accepted.value = 'yes';
        accepted.defaultChecked = true;
        form.appendChild(accepted);

        const newsletter = document.createElement('input');
        newsletter.type = 'checkbox';
        newsletter.name = 'newsletter';
        newsletter.value = 'yes';
        form.appendChild(newsletter);

        const planFree = document.createElement('input');
        planFree.type = 'radio';
        planFree.name = 'plan';
        planFree.value = 'free';
        form.appendChild(planFree);

        const planPro = document.createElement('input');
        planPro.type = 'radio';
        planPro.name = 'plan';
        planPro.value = 'pro';
        planPro.defaultChecked = true;
        form.appendChild(planPro);

        const tierBasic = document.createElement('input');
        tierBasic.type = 'radio';
        tierBasic.name = 'tier';
        tierBasic.value = 'basic';
        tierBasic.disabled = true;
        tierBasic.defaultChecked = true;
        form.appendChild(tierBasic);

        expect(getFormState(form)).toEqual({
            city: 'Kyiv',
            country: 'ua',
            accepted: 'yes',
            plan: 'pro',
        });
    });
});
