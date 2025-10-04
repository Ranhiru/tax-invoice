const fallbackArray = (value) => (Array.isArray(value) ? value : []);

const normalizeComponent = (component = {}) => {
    const longText = component?.longText ?? component?.long_name ?? '';
    const shortText = component?.shortText ?? component?.short_name ?? longText;
    const types = fallbackArray(component?.types);

    return { longText, shortText, types };
};

export const getNormalizedAddressComponents = (source) => {
    if (Array.isArray(source)) {
        return source.filter(Boolean).map(normalizeComponent);
    }

    const fromPlace = source?.addressComponents ?? source?.address_components ?? [];
    return fallbackArray(fromPlace).filter(Boolean).map(normalizeComponent);
};

export const extractAddressFields = (source) => {
    const components = getNormalizedAddressComponents(source);

    if (!components.length) {
        return null;
    }

    let streetNumber = '';
    let route = '';
    let suburb = '';
    let state = '';
    let postcode = '';

    components.forEach(({ types, longText, shortText }) => {
        if (types.includes('street_number')) {
            streetNumber = longText;
        } else if (types.includes('route')) {
            route = longText;
        } else if (types.includes('locality')) {
            suburb = longText;
        } else if (types.includes('administrative_area_level_1')) {
            state = shortText || longText;
        } else if (types.includes('postal_code')) {
            postcode = longText;
        }
    });

    return {
        street: `${streetNumber} ${route}`.trim(),
        suburb,
        state,
        postcode,
    };
};

export default extractAddressFields;
