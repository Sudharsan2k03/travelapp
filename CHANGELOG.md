# Changelog

## [2.0.0] - 2026-12-02

### Added
- Multi-trip architecture with `TripsContext` and `ThemeContext` (System, Light, Dark).
- Automatic schema v2 migration from legacy global `AsyncStorage` keys into `"My First Trip"`.
- Smart packing list generator (`src/services/packingGenerator.js`) with trip-type, duration, and weather rules.
- OpenWeatherMap Geocoding + 5-day/3-hour forecast (`src/services/weather.js`) with 30-min caching and offline fallback.
- Per-trip INR budget tracker with category breakdown and 80%/100% alerts.
- Ordered destinations list with Leaflet + OpenStreetMap route map (`react-native-webview`).
- JSON backup export and schema-validated import (`expo-file-system`, `expo-sharing`, `expo-document-picker`).
- Jest unit tests (`src/__tests__/app.test.js`).

### Changed
- Upgraded to Expo SDK 58 and React Native 0.88.
- Replaced hardcoded OpenWeatherMap API key with `EXPO_PUBLIC_OPENWEATHER_API_KEY`.
- Replaced `react-native-vector-icons` and `react-native-linear-gradient` with `@expo/vector-icons` and theme-based design tokens.
- Removed unused dependencies (`@react-navigation/drawer`, `@react-navigation/stack`).
