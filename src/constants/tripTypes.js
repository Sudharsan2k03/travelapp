export const BUILTIN_TRIP_TYPES = [
  {
    id: 'type_beach',
    name: 'Beach',
    builtinKey: 'beach',
    icon: 'sunny-outline',
    packingTemplate: ['Swimwear', 'Sunscreen', 'Sunglasses', 'Flip-flops'],
  },
  {
    id: 'type_hiking',
    name: 'Hiking',
    builtinKey: 'hiking',
    icon: 'trail-sign-outline',
    packingTemplate: ['Walking shoes', 'Rain jacket', 'Water bottle', 'First aid kit'],
  },
  {
    id: 'type_business',
    name: 'Business',
    builtinKey: 'business',
    icon: 'briefcase-outline',
    packingTemplate: ['Formal shirts', 'Laptop', 'Laptop charger', 'ID card'],
  },
  {
    id: 'type_city',
    name: 'City',
    builtinKey: 'city',
    icon: 'business-outline',
    packingTemplate: ['Comfortable shoes', 'Power bank', 'Offline map note'],
  },
  {
    id: 'type_winter',
    name: 'Winter',
    builtinKey: 'winter',
    icon: 'snow-outline',
    packingTemplate: ['Thermal wear', 'Gloves', 'Woolen cap', 'Moisturizer'],
  },
  {
    id: 'type_family',
    name: 'Family',
    builtinKey: 'family',
    icon: 'people-outline',
    packingTemplate: ["Kids' medicine", 'Snacks', 'Extra bag'],
  },
  {
    id: 'type_other',
    name: 'Other',
    builtinKey: 'other',
    icon: 'compass-outline',
    packingTemplate: [],
  },
];

export const BUILTIN_TRIP_TYPE_ICONS = {
  beach: 'sunny-outline',
  hiking: 'trail-sign-outline',
  business: 'briefcase-outline',
  city: 'business-outline',
  winter: 'snow-outline',
  family: 'people-outline',
  other: 'compass-outline',
};

/**
 * Finds icon name for a built-in trip type, or null for custom types.
 * @param {{ builtinKey?: string } | null} tripType
 * @returns {string | null}
 */
export function getTripTypeIcon(tripType) {
  if (!tripType?.builtinKey) return null;
  return BUILTIN_TRIP_TYPE_ICONS[tripType.builtinKey] || null;
}
