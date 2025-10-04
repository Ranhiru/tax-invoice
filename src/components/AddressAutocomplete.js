import React, { useEffect, useRef } from 'react';

const AddressAutocomplete = ({ onPlaceSelected, placeholder, id, className }) => {
    const containerRef = useRef(null);
    const elementRef = useRef(null);
    const callbackRef = useRef(onPlaceSelected);

    useEffect(() => {
        callbackRef.current = onPlaceSelected;
    }, [onPlaceSelected]);

    useEffect(() => {
        let isCancelled = false;
        let selectHandler;

        const initAutocomplete = async () => {
            const importLibrary = window?.google?.maps?.importLibrary;

            if (typeof importLibrary !== 'function') {
                console.error('Google Maps JavaScript API is not yet available.');
                return;
            }

            try {
                const { PlaceAutocompleteElement } = await importLibrary('places');

                if (isCancelled || !containerRef.current) {
                    return;
                }

                const element = new PlaceAutocompleteElement();
                elementRef.current = element;

                element.style.display = 'block';
                element.style.width = '100%';
                element.style.minHeight = '47px';
                element.style.padding = '0';

                // Restrict results to Australia while both old and new APIs coexist.
                element.componentRestrictions = { country: ['au'] };
                element.includedRegionCodes = ['au'];

                if (id) {
                    element.setAttribute('id', id);
                }

                if (className) {
                    element.className = className;
                }

                if (placeholder) {
                    element.setAttribute('aria-label', placeholder);
                    if ('placeholder' in element) {
                        element.placeholder = placeholder;
                    }
                }

                selectHandler = async (event) => {
                    const placePrediction = event?.placePrediction;

                    if (!placePrediction || typeof placePrediction.toPlace !== 'function') {
                        return;
                    }

                    try {
                        const place = placePrediction.toPlace();
                        await place.fetchFields({
                            fields: ['addressComponents', 'formattedAddress', 'location', 'id', 'types'],
                        });

                        const payload = {
                            addressComponents: place.addressComponents ?? [],
                            formattedAddress: place.formattedAddress ?? '',
                            location: place.location ?? null,
                            id: place.id ?? place.placeId ?? null,
                            place,
                        };

                        if (typeof callbackRef.current === 'function') {
                            callbackRef.current(payload);
                        }
                    } catch (error) {
                        console.error('Failed to fetch place details', error);
                    }
                };

                element.addEventListener('gmp-select', selectHandler);

                containerRef.current.innerHTML = '';
                containerRef.current.appendChild(element);
            } catch (error) {
                console.error('Failed to initialise PlaceAutocompleteElement', error);
            }
        };

        void initAutocomplete();

        return () => {
            isCancelled = true;

            if (elementRef.current && selectHandler) {
                elementRef.current.removeEventListener('gmp-select', selectHandler);
            }

            if (containerRef.current && elementRef.current && containerRef.current.contains(elementRef.current)) {
                containerRef.current.removeChild(elementRef.current);
            }

            elementRef.current = null;
        };
    }, [placeholder, id, className]);

    return <div ref={containerRef} className="autocomplete-wrapper" data-testid="place-autocomplete-container" />;
};

export default AddressAutocomplete;
