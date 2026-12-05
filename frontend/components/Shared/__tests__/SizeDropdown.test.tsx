import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import SizeDropdown from '../SizeDropdown';

describe('SizeDropdown', () => {
    it('renders Unset first, always selectable, with S/M/L/XL options', () => {
        render(<SizeDropdown value={null} onChange={jest.fn()} />);

        fireEvent.click(screen.getByRole('button', { name: /^Unset$/ }));

        const options = screen.getAllByTestId(/^size-option-/);
        expect(options.map((o) => o.textContent)).toEqual([
            'Unset',
            'S',
            'M',
            'L',
            'XL',
        ]);
        expect(
            screen.getByTestId('size-option-none')
        ).not.toBeDisabled();
    });

    it('fires onChange with the picked value', () => {
        const onChange = jest.fn();
        render(<SizeDropdown value={null} onChange={onChange} />);

        fireEvent.click(screen.getByRole('button', { name: /^Unset$/ }));
        fireEvent.click(screen.getByTestId('size-option-M'));

        expect(onChange).toHaveBeenCalledWith('M');
    });

    it('sends null when Unset is picked', () => {
        const onChange = jest.fn();
        render(<SizeDropdown value="L" onChange={onChange} />);

        fireEvent.click(screen.getByRole('button', { name: /^L$/ }));
        fireEvent.click(screen.getByTestId('size-option-none'));

        expect(onChange).toHaveBeenCalledWith(null);
    });

    it('shows the current value but does not open the menu when disabled', () => {
        const onChange = jest.fn();
        render(<SizeDropdown value="XL" onChange={onChange} disabled />);

        const trigger = screen.getByRole('button', { name: /XL/ });
        expect(trigger).toBeDisabled();

        fireEvent.click(trigger);

        expect(document.querySelector('[data-portal-menu]')).toBeNull();
        expect(onChange).not.toHaveBeenCalled();
    });
});
