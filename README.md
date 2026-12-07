# Travel Packing Assistant (v2.0.0)

A local-only, multi-trip travel planner, smart packing assistant, weather forecaster, and INR budget tracker built with Expo and React Native.

## Features

- **Multi-Trip Dashboard**: Manage upcoming, ongoing, and completed trips with quick progress bars, duplicate, and delete actions.
- **Smart Packing List**: Automatically generates packing suggestions based on trip type, duration, and 5-day weather forecast. Supports manual items, editing, categories, and non-destructive regeneration.
- **5-Day Weather Forecast**: Uses OpenWeatherMap Geocoding + 5-day/3-hour forecast with 30-minute in-memory and AsyncStorage caching, offline fallback, and °C/°F unit switching.
- **INR Budget Tracker**: Per-trip budget in INR (`₹`) with 80% warning, 100% over-budget alert, category breakdown bars, and sorting.
- **Destinations & Interactive Map**: Ordered destination list with OpenWeatherMap geocoding and an embedded Leaflet + OpenStreetMap route map.
- **Backup & Restore**: Export all trips and settings to a JSON file and import with schema validation.
- **Themes**: System, Light, and Dark modes.

## Data Storage & Privacy

All data (trips, packing lists, expenses, destinations, and settings) is stored **locally on your device** using `AsyncStorage`. There are no user accounts, no cloud sync, and no backend servers.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a `.env` file from `.env.example`:
   ```bash
   cp .env.example .env
   ```
3. Add your OpenWeatherMap API key to `.env`:
   ```env
   EXPO_PUBLIC_OPENWEATHER_API_KEY=your_actual_api_key_here
   ```

> **Security Note:** `EXPO_PUBLIC_` environment variables are bundled into the client APK at build time. If you forked or cloned the original repository, **rotate the old exposed OpenWeatherMap API key** from the previous version and use a fresh key in your `.env`.

## Running the App

```bash
npx expo start
```

Run unit tests:
```bash
npm test
```

## Building the Android APK (EAS)

```bash
eas build -p android --profile preview
```

## Backup & Restore

- Go to **Settings -> Backup & Restore -> Export Trips to JSON** to save a `.json` backup file via the native share sheet.
- Use **Import Trips from JSON** to restore from a previously exported `.json` file (validates schema v2 before replacing data).

## How Smart Packing Suggestions Work

1. **Base items** are added for every trip (ID/passport, charger, toiletries, medicines, underwear/socks scaled by days).
2. **Trip type rules** add gear for Beach, Hiking, Business, Winter, City, or Family trips.
3. **Duration rules** add laundry items for trips over 7 days and a second pair of shoes for trips over 14 days.
4. **Weather rules** (when forecast is available) add sun protection above 30°C, warm layers below 15°C, and rain gear if rain probability exceeds 40%.
