# Backroads

A phone-first web app that plans motorcycle loop rides from your location or home: no interstates, tolls or gravel, few traffic lights, with Cruise and Twisty styles. Each option opens in Google Maps or Apple Maps, and the app shows gas, casual food, weather and sunset along the way.

Free services only: routing by the [Valhalla](https://valhalla.github.io/valhalla/) FOSSGIS server, places from OpenStreetMap via Overpass, weather from Open-Meteo, geocoding from Nominatim. Home and saved rides stay in your browser's local storage.

## Testing

`cd tests && npm install`, then `npm run mock` (fake map data, fast, no network) or `npm run live` (real routing, places and weather; generates a loop, a Dahlonega passenger ride and a scenic way home). Both drive the real page in jsdom and print each option, the stops and the weather.
