# Changelog

## v3.1.0

- **Full-Screen Splash Fix**: Moved `AppSplash` outside `NavigationContainer` with a 180 px icon, 22 bold title, 2000 ms display, and 300 ms fade-out without rendering tabs behind it during the fade.
- **5-Day Forecast Row Redesign**: Added `ForecastRow` showing bold date + weekday, condition icon, `max / min` temperature, and a second line with most common description, average humidity, average wind speed, and rain chance only when `> 0%`.
- **Automatic Packing Updates**: Replaced the manual Regenerate button with automatic packing reconciliation on trip creation, destination add/remove, forecast load, and date or trip type edits (preserving manual items and checked states).
- **Trip Details Flow & Cleanup**: Reordered Trip Details sections to `Overview → Destinations → Weather → Packing → Budget`; removed route map/WebView (`react-native-webview`), `DestinationWeather` screen, and `"What to Pack"` section; embedded full 5-day forecast rows directly in Destination cards.
- **Keyboard-Safe Bottom Sheets & About Section**: Added Android keyboard padding to `ModalSheet`, updated About with 56 px icon, `Version 3.1.0`, privacy lock note, `Sudharsan R`, and red-bordered Danger Zone with typed `DELETE` confirmation.
- **Tests**: Updated Jest suite for `reconcilePackingItems` and extended daily forecast aggregation metrics.

## v3.0.0

- Initial v3 dark-only rebuild with schema v3 migration, INR-only budget tracking, and OpenWeatherMap integration.
