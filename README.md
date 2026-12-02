# Skycast — Weather Dashboard

A responsive weather dashboard. Search for a city to see current conditions and a five-day forecast, then switch between Celsius and Fahrenheit.

## Run it

This project uses plain HTML, CSS, and JavaScript. It has no packages to install and no API key to configure.

1. Open a terminal in this folder.
2. Start a tiny local web server:

   ```powershell
   python -m http.server 8000
   ```

3. Open [http://localhost:8000](http://localhost:8000) in your browser.
4. Search for a city, such as `Mumbai` or `Paris, France`.

Keep the terminal open while you use the page. Press `Ctrl+C` there when you are done.

## What the app does

- Looks up a city and its latitude/longitude.
- Uses those coordinates to request current weather and five days of forecasts.
- Shows temperature, feels-like temperature, humidity, wind, rain, daily highs and lows, and rain chance.
- Converts the displayed weather when you switch between Celsius and Fahrenheit.
- Explains when a city can't be found or a weather request fails.

## From the bottom up

The browser runs three files:

1. `index.html` lays out the search box and the places where weather information will appear.
2. `styles.css` makes that layout look polished on both large and small screens.
3. `app.js` connects the page to the weather service and fills in the results.

The search starts with a city name. A place name alone isn't enough for a weather forecast, because weather is measured at coordinates. So the app first asks the geocoding service, “Which place matches this name?” It takes the first match's latitude and longitude, asks the forecast service for weather at those coordinates, then puts the returned values on the page.

`fetch()` makes a web request. `await` lets the code wait for the response before using it. The service returns JSON, which JavaScript turns into ordinary objects that the page can read.

## Weather data

Weather and city search come from [Open-Meteo](https://open-meteo.com/). The app uses its [geocoding API](https://open-meteo.com/en/docs/geocoding-api) to turn a city name into coordinates and its [forecast API](https://open-meteo.com/en/docs) to get current conditions and the five-day outlook. Data is credited in the page footer.

## Try these learning steps

1. Search a city and watch the status text change while requests are in progress.
2. Open `app.js` and follow `searchCity()` → `findCity()` → `getWeather()` → `renderWeather()`.
3. Change the requested forecast from five days to seven.
4. Add a small “sunrise” detail using the API's daily data.
5. Make the search show a choice when several cities have the same name.
