import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import AddressAutocomplete from '../AddressAutocomplete';

class MockPlaceAutocompleteElement extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        const input = document.createElement('input');
        input.setAttribute('data-testid', 'autocomplete-input');
        this.shadowRoot.appendChild(input);
    }
}

if (!customElements.get('gmp-place-autocomplete')) {
    customElements.define('gmp-place-autocomplete', MockPlaceAutocompleteElement);
}

describe('AddressAutocomplete', () => {
    beforeEach(() => {
        window.google = {
            maps: {
                importLibrary: jest.fn().mockResolvedValue({
                    PlaceAutocompleteElement: MockPlaceAutocompleteElement,
                }),
            },
        };
    });

    afterEach(() => {
        jest.resetAllMocks();
        delete window.google;
    });

    it('renders the PlaceAutocompleteElement inside the container', async () => {
        render(<AddressAutocomplete onPlaceSelected={jest.fn()} placeholder="Enter your address" />);

        const container = screen.getByTestId('place-autocomplete-container');

        await waitFor(() => {
            expect(container.firstChild).toBeInstanceOf(MockPlaceAutocompleteElement);
        });
    });

    it('invokes onPlaceSelected with normalised place data', async () => {
        const handlePlaceSelected = jest.fn();
        render(<AddressAutocomplete onPlaceSelected={handlePlaceSelected} placeholder="Enter your address" />);

        const container = screen.getByTestId('place-autocomplete-container');

        let element;
        await waitFor(() => {
            element = container.firstChild;
            expect(element).toBeInstanceOf(MockPlaceAutocompleteElement);
        });

        const fetchFields = jest.fn().mockResolvedValue(undefined);
        const place = {
            fetchFields,
            addressComponents: [
                { longText: '123', types: ['street_number'] },
                { longText: 'Main St', types: ['route'] },
                { longText: 'Sydney', types: ['locality'] },
                { shortText: 'NSW', longText: 'New South Wales', types: ['administrative_area_level_1'] },
                { longText: '2000', types: ['postal_code'] },
            ],
            formattedAddress: '123 Main St, Sydney NSW 2000',
        };

        const event = new Event('gmp-select');
        event.placePrediction = {
            toPlace: () => place,
        };

        element.dispatchEvent(event);

        await waitFor(() => {
            expect(fetchFields).toHaveBeenCalled();
            expect(handlePlaceSelected).toHaveBeenCalledWith(
                expect.objectContaining({
                    addressComponents: expect.arrayContaining([
                        expect.objectContaining({ longText: '123', types: ['street_number'] }),
                    ]),
                    formattedAddress: '123 Main St, Sydney NSW 2000',
                })
            );
        });
    });
});
