# Changelog

## v3.0.0

- **Dark-Only Theme & UI Refresh**: Standardized on the dark navy/slate palette (`#0F172A`, `#1E293B`, `#38BDF8`) and shared UI components (`Screen`, `Stepper`, `DateField`, `SectionHeader`, `ListItem`, etc.). Removed light/system theme options.
- **App Icon & Splash**: Updated `icon.png`, generated centered `adaptive-icon.png`, `splash-icon.png`, and `favicon.png`, and added `expo-splash-screen` + 2-second `AppSplash` fade-out transition.
- **Navigation & Flow**: Reordered bottom tabs to `Weather`, `Trips`, `Budget`, `Settings` (opening on `Weather`). Added standalone city search on Weather, `Create trip here` flow, `DestinationWeather` screen, and `ManageTripTypesModal`.
- **Smart Packing v3**: Pure rule-based `generatePackingList` with Indian hill station rules, foreign destination rules, custom trip type templates, multi-destination deduplication with `Auto · <City>` labels, and silent weather-pending updates.
- **Budget & Filters**: Added INR-only `Intl.NumberFormat("en-IN")` formatting, 80%/100% budget alerts, and combined search, multi-category, date range, amount range, and sort filters.
- **Storage v3 & Cleanup**: Migrated schema v2 to v3 idempotently, added editable trip types and expense categories, removed haptics and backup/restore packages, and expanded Jest test coverage.
