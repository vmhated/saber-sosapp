# Plan: Implement Emergency Central and Location Integration

Add a new "Central de Emergência" (Emergency Central) feature to S.O.S Saber, including official emergency numbers, location-based service search (hospitals, UPAs), and admin controls, integrated within the existing educational structure.

## Database Schema Enhancements
- Create `emergency_services` table for verified local services.
- Update `profiles` to include `reference_city`.
- Grant necessary RLS permissions.

## User Interface & Features
- **Emergency Central Page**: High-priority UI with one-click `tel:` buttons for SAMU (192), Police (190), and Firefighters (193).
- **Location Integration**: Browser Geolocation API + fallback to "reference city" or manual search.
- **Service Search**: Integration with Google Maps/Places API (via server function to protect keys).
- **Interactive Map**: Display nearby services with route options.
- **Contextual Triggers**: Add emergency call-to-action blocks in relevant educational content.

## Admin Tools
- Dashboard section to manage verified services and emergency configurations.
- Text and category management for the emergency search feature.

## Technical Details
- **Environment Variable**: `GOOGLE_MAPS_API_KEY` (to be added via `add_secret`).
- **Server Function**: `searchNearbyServices` to proxy Google Places API requests securely.
- **Privacy**: No persistent tracking; location requested only when using the search feature.
- **Linear Progress**: Emergency features will not block educational advancement.
