export const TRIP_TYPES = [
  { id: 'beach', label: 'Beach', icon: 'sunny-outline' },
  { id: 'hiking', label: 'Hiking', icon: 'trail-sign-outline' },
  { id: 'business', label: 'Business', icon: 'briefcase-outline' },
  { id: 'city', label: 'City', icon: 'business-outline' },
  { id: 'winter', label: 'Winter', icon: 'snow-outline' },
  { id: 'family', label: 'Family', icon: 'people-outline' },
  { id: 'other', label: 'Other', icon: 'compass-outline' },
];

export const getTripTypeInfo = (typeId) =>
  TRIP_TYPES.find((t) => t.id === typeId) || TRIP_TYPES[TRIP_TYPES.length - 1];
