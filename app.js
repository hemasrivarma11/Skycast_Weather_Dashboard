const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

const form = document.querySelector("#search-form");
const cityInput = document.querySelector("#city-input");
const searchButton = document.querySelector("#search-button");
const statusMessage = document.querySelector("#status-message");
const weatherSection = document.querySelector("#weather-section");
const emptyState = document.querySelector("#empty-state");
const celsiusButton = document.querySelector("#celsius-button");
const fahrenheitButton = document.querySelector("#fahrenheit-button");

let lastWeatherData = null;

const weatherDescriptions = {
  0: { text: "Clear sky", icon: "☀️" },
  1: { text: "Mostly clear", icon: "🌤️" },
  2: { text: "Partly cloudy", icon: "⛅" },
  3: { text: "Overcast", icon: "☁️" },
  45: { text: "Foggy", icon: "🌫️" },
  48: { text: "Icy fog", icon: "🌫️" },
  51: { text: "Light drizzle", icon: "🌦️" },
  53: { text: "Drizzle", icon: "🌦️" },
  55: { text: "Heavy drizzle", icon: "🌧️" },
  56: { text: "Freezing drizzle", icon: "🌧️" },
  57: { text: "Heavy freezing drizzle", icon: "🌧️" },
  61: { text: "Light rain", icon: "🌦️" },
  63: { text: "Rain", icon: "🌧️" },
  65: { text: "Heavy rain", icon: "🌧️" },
  66: { text: "Freezing rain", icon: "🌧️" },
  67: { text: "Heavy freezing rain", icon: "🌧️" },
  71: { text: "Light snow", icon: "🌨️" },
  73: { text: "Snow", icon: "🌨️" },
  75: { text: "Heavy snow", icon: "❄️" },
  77: { text: "Snow grains", icon: "❄️" },
  80: { text: "Light showers", icon: "🌦️" },
  81: { text: "Rain showers", icon: "🌧️" },
  82: { text: "Heavy showers", icon: "⛈️" },
  85: { text: "Snow showers", icon: "🌨️" },
  86: { text: "Heavy snow showers", icon: "❄️" },
  95: { text: "Thunderstorm", icon: "⛈️" },
  96: { text: "Thunderstorm with hail", icon: "⛈️" },
  99: { text: "Severe thunderstorm", icon: "⛈️" },
};

form.addEventListener("submit", (event) => {
  event.preventDefault();
  searchCity(cityInput.value.trim());
});

celsiusButton.addEventListener("click", () => setTemperatureUnit("celsius"));
fahrenheitButton.addEventListener("click", () => setTemperatureUnit("fahrenheit"));

async function searchCity(cityName) {
  if (cityName.length < 2) {
    showError("Please enter at least two letters for a city.");
    cityInput.focus();
    return;
  }

  setLoading(true);
  showStatus("Finding your city…");

  try {
    const place = await findCity(cityName);
    showStatus(`Getting the forecast for ${place.name}…`);
    const weather = await getWeather(place);
    lastWeatherData = { place, weather };
    renderWeather(place, weather);
    statusMessage.textContent = "";
  } catch (error) {
    showError(error.message);
  } finally {
    setLoading(false);
  }
}

async function findCity(cityName) {
  const url = new URL(GEOCODING_URL);
  url.search = new URLSearchParams({ name: cityName, count: "1", language: "en", format: "json" });

  const response = await fetch(url);
  if (!response.ok) throw new Error("The city search service did not respond. Please try again.");

  const data = await response.json();
  if (!data.results?.length) {
    throw new Error(`I couldn't find “${cityName}”. Try adding a country, like “Paris, France”.`);
  }
  return data.results[0];
}

async function getWeather(place) {
  const url = new URL(FORECAST_URL);
  url.search = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    temperature_unit: currentUnit(),
    wind_speed_unit: currentUnit() === "celsius" ? "kmh" : "mph",
    forecast_days: "5",
    timezone: "auto",
  });

  const response = await fetch(url);
  if (!response.ok) throw new Error("The weather service did not respond. Please try again.");

  const data = await response.json();
  if (!data.current || !data.daily) {
    throw new Error("The weather service returned incomplete data. Please search again.");
  }
  return data;
}

function renderWeather(place, weather) {
  const current = weather.current;
  const description = describeWeather(current.weather_code);
  const temperatureSymbol = currentUnit() === "celsius" ? "°C" : "°F";
  const placeDetails = [place.admin1, place.country].filter(Boolean).join(", ");

  document.querySelector("#location-name").textContent = placeDetails
    ? `${place.name}, ${placeDetails}`
    : place.name;
  document.querySelector("#local-time").textContent = `Local time ${formatLocalTime(current.time)}`;
  document.querySelector("#current-icon").textContent = description.icon;
  document.querySelector("#current-condition").textContent = description.text;
  document.querySelector("#current-temperature").textContent = `${Math.round(current.temperature_2m)}${temperatureSymbol}`;
  document.querySelector("#feels-like").textContent = `${Math.round(current.apparent_temperature)}${temperatureSymbol}`;
  document.querySelector("#humidity").textContent = `${current.relative_humidity_2m}%`;
  document.querySelector("#wind").textContent = `${Math.round(current.wind_speed_10m)} ${weather.current_units.wind_speed_10m}`;
  document.querySelector("#rain").textContent = `${Number(current.precipitation).toFixed(1)} ${weather.current_units.precipitation}`;

  renderForecast(weather.daily, weather.daily_units);
  weatherSection.hidden = false;
  emptyState.hidden = true;
}

function renderForecast(daily, units) {
  const grid = document.querySelector("#forecast-grid");
  const temperatureSymbol = currentUnit() === "celsius" ? "°" : "°";
  grid.replaceChildren();

  daily.time.forEach((day, index) => {
    const description = describeWeather(daily.weather_code[index]);
    const card = document.createElement("article");
    card.className = `forecast-day${index === 0 ? " today" : ""}`;
    card.innerHTML = `
      <p class="forecast-name">${index === 0 ? "Today" : formatDay(day)}</p>
      <p class="forecast-icon" aria-label="${description.text}">${description.icon}</p>
      <div class="forecast-temps">
        <span>${Math.round(daily.temperature_2m_max[index])}${temperatureSymbol}</span>
        <span class="forecast-low">${Math.round(daily.temperature_2m_min[index])}${temperatureSymbol}</span>
      </div>
      <p class="forecast-rain">☂ ${daily.precipitation_probability_max[index] ?? 0}%</p>
    `;
    grid.append(card);
  });

  document.querySelector(".forecast-caption").textContent = `Highs & lows (${units.temperature_2m_max})`;
}

function describeWeather(code) {
  return weatherDescriptions[code] ?? { text: "Changing skies", icon: "🌤️" };
}

function formatDay(isoDate) {
  return new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" })
    .format(new Date(`${isoDate}T12:00:00Z`));
}

function formatLocalTime(isoDateTime) {
  // The API returns the searched location's clock time without an offset.
  // Treat those clock fields as UTC so formatting keeps the same local time.
  const date = new Date(`${isoDateTime}:00Z`);
  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(date);
}

function setTemperatureUnit(unit) {
  const isCelsius = unit === "celsius";
  celsiusButton.classList.toggle("active", isCelsius);
  fahrenheitButton.classList.toggle("active", !isCelsius);
  celsiusButton.setAttribute("aria-pressed", String(isCelsius));
  fahrenheitButton.setAttribute("aria-pressed", String(!isCelsius));

  if (lastWeatherData) {
    searchCity(lastWeatherData.place.name);
  }
}

function currentUnit() {
  return fahrenheitButton.classList.contains("active") ? "fahrenheit" : "celsius";
}

function setLoading(isLoading) {
  searchButton.disabled = isLoading;
  searchButton.querySelector("span:first-child").textContent = isLoading ? "Searching…" : "Find weather";
}

function showStatus(message) {
  statusMessage.classList.remove("error");
  statusMessage.textContent = message;
}

function showError(message) {
  statusMessage.classList.add("error");
  statusMessage.textContent = message;
}
