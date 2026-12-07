# Travel Packing Assistant (v3.0.0)

A personal, local-only Android travel planner built with React Native and Expo. Plan trips, check live weather and 5-day forecasts, generate rule-based packing lists, and track expenses in INR — all stored on your device with no login, no backend, and no cloud sync.

## Features

- **Dark-only UI**: Clean navy/slate dark theme (`#0F172A` / `#1E293B`) with `#38BDF8` accents.
- **Weather Tab**: Search any city via OpenWeatherMap Geocoding (400 ms debounce), view current conditions and 5-day forecasts, pull to refresh, and start a trip directly from a city.
- **Trips & Destinations**: Upcoming, ongoing, and completed trips sorted automatically; reorder destinations, add notes and visit dates, view inline forecasts, and see your route on an OpenStreetMap Leaflet map.
- **Rule-Based Smart Packing**: Generates base items, trip-type items (built-in or custom templates), trip-length items, Indian hill station items, foreign destination items, and OpenWeatherMap forecast items without AI. Manual items and checked states are preserved on regenerate.
- **Budget & Expenses (INR)**: Track trip budgets with 80% warning and 100% over-budget indicators, category breakdown bars, and combined search/category/date/amount/sort filters.
- **Customizable Settings**: Manage trip types and packing rules, manage expense categories, switch weather units (`°C` / `°F`), and clear all data.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create your `.env` file from the example:
   ```bash
   cp .env.example .env
   ```
3. Add your OpenWeatherMap API key in `.env`:
   ```env
   EXPO_PUBLIC_OPENWEATHER_API_KEY=your_new_openweathermap_key
   ```

> **Security Note**: `EXPO_PUBLIC_*` environment variables are bundled into the compiled APK by Expo so the app can call OpenWeatherMap directly from the device. Never commit `.env` to Git. If an OpenWeatherMap API key was previously committed or shared in the repository, revoke it in your OpenWeatherMap dashboard and generate a fresh key before building.

## Run

Start the development server (Expo Go):
```bash
npx expo start
```

Run tests:
```bash
npm test
```

## Build Android APK

Build an installable preview APK with EAS:
```bash
eas build -p android --profile preview
```

## How Packing Suggestions Work

Packing suggestions are generated locally by `src/services/packingGenerator.js` using deterministic rules:
- **Base items**: Passport/ID, phone charger, toothbrush, toothpaste, medicines, underwear (`days + 1`), socks (`days + 1`), change of clothes (`ceil(days / 2)`), sleepwear.
- **Trip type**: Built-in templates (Beach, Hiking, Business, Winter, City, Family, Other) or custom templates defined in Settings.
- **Trip length**: `> 7` days adds laundry bag and detergent; `> 14` days adds a second pair of shoes.
- **Hill stations (India)**: Matching destinations in `IN` add jacket, warm layers, and closed shoes note.
- **Foreign destinations**: Countries other than `IN` add passport validity check, visa/eVisa check, travel insurance, and power adapter.
- **Weather forecast**: `maxTemp > 30°C` adds sun/heat items; `minTemp < 15°C` adds cold-weather layers; `rainProb > 40%` adds umbrella or raincoat.

## Data & Privacy

All trips, destinations, packing lists, expenses, and settings are stored **only on your device** using `AsyncStorage`. Uninstalling the app or clearing app data in Android settings permanently deletes all stored trips.
