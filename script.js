const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

const citySearchForm = document.getElementById("citySearchForm");
const cityInput = document.getElementById("cityInput");
const searchButton = citySearchForm.querySelector('button[type="submit"]');
const statusMessage = document.getElementById("statusMessage");
const weatherContent = document.getElementById("weatherContent");
const unitToggle = document.getElementById("unitToggle");
const cityChips = document.querySelectorAll(".city-chip");

const weatherElements = {
  cityName: document.getElementById("cityName"),
  cityRegion: document.getElementById("cityRegion"),
  currentTemperature: document.getElementById("currentTemperature"),
  conditionDescription: document.getElementById("conditionDescription"),
  feelsLike: document.getElementById("feelsLike"),
  currentIcon: document.getElementById("currentIcon"),
  localTime: document.getElementById("localTime"),
  dailyRange: document.getElementById("dailyRange"),
  humidityValue: document.getElementById("humidityValue"),
  windValue: document.getElementById("windValue"),
  sunriseValue: document.getElementById("sunriseValue"),
  sunsetValue: document.getElementById("sunsetValue"),
  hourlyForecast: document.getElementById("hourlyForecast"),
  dailyForecast: document.getElementById("dailyForecast"),
};

let latestWeather = null;
let temperatureUnit = "C";

const weatherConditions = [
  { codes: [0], day: "Ясно", night: "Ясно", icon: "☀️", nightIcon: "🌙" },
  { codes: [1], day: "Преимущественно ясно", night: "Преимущественно ясно", icon: "🌤️", nightIcon: "🌙" },
  { codes: [2], day: "Переменная облачность", night: "Переменная облачность", icon: "⛅", nightIcon: "☁️" },
  { codes: [3], day: "Облачно", night: "Облачно", icon: "☁️", nightIcon: "☁️" },
  { codes: [45, 48], day: "Туман", night: "Туман", icon: "🌫️", nightIcon: "🌫️" },
  { codes: [51, 53, 55, 56, 57], day: "Морось", night: "Морось", icon: "🌦️", nightIcon: "🌧️" },
  { codes: [61, 63, 65, 66, 67, 80, 81, 82], day: "Дождь", night: "Дождь", icon: "🌧️", nightIcon: "🌧️" },
  { codes: [71, 73, 75, 77, 85, 86], day: "Снег", night: "Снег", icon: "🌨️", nightIcon: "🌨️" },
  { codes: [95, 96, 99], day: "Гроза", night: "Гроза", icon: "⛈️", nightIcon: "⛈️" },
];

function getCondition(code, isDay = true) {
  const condition = weatherConditions.find((entry) => entry.codes.includes(code));
  if (!condition) {
    return { label: "Переменная погода", icon: "🌤️" };
  }

  return {
    label: isDay ? condition.day : condition.night,
    icon: isDay ? condition.icon : condition.nightIcon,
  };
}

function convertTemperature(value) {
  if (temperatureUnit === "F") {
    return Math.round((value * 9) / 5 + 32);
  }
  return Math.round(value);
}

function formatTemperature(value) {
  return `${convertTemperature(value)}°`;
}

function setStatus(message, type = "info") {
  statusMessage.textContent = message;
  statusMessage.dataset.type = type;
}

function setLoading(isLoading) {
  searchButton.disabled = isLoading;
  cityInput.disabled = isLoading;
  cityChips.forEach((button) => {
    button.disabled = isLoading;
  });
  citySearchForm.setAttribute("aria-busy", String(isLoading));
  searchButton.querySelector("span:first-child").textContent = isLoading ? "Ищем…" : "Найти";
}

function getCityLabel(location) {
  const parts = [location.admin1, location.country].filter(
    (part, index, list) => part && list.indexOf(part) === index && part !== location.name,
  );
  return parts.join(", ");
}

async function findCity(query) {
  const url = new URL(GEOCODING_URL);
  url.search = new URLSearchParams({
    name: query,
    count: "1",
    language: "ru",
    format: "json",
  }).toString();

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Сервис поиска города временно недоступен. Попробуйте ещё раз.");
  }

  const data = await response.json();
  if (!Array.isArray(data.results) || data.results.length === 0) {
    throw new Error(`Город «${query}» не найден. Проверьте название и попробуйте снова.`);
  }

  return data.results[0];
}

async function getForecast(location) {
  const url = new URL(FORECAST_URL);
  url.search = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m",
    hourly: "temperature_2m,precipitation_probability,weather_code",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset",
    timezone: "auto",
    forecast_days: "5",
    forecast_hours: "24",
  }).toString();

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Не удалось загрузить прогноз погоды. Проверьте подключение к интернету.");
  }

  const forecast = await response.json();
  if (!forecast.current || !forecast.daily || !forecast.hourly) {
    throw new Error("Сервис вернул неполные данные. Попробуйте обновить прогноз позже.");
  }

  return forecast;
}

function formatClock(dateTime) {
  return typeof dateTime === "string" ? dateTime.slice(11, 16) : "--:--";
}

function formatDay(dateString, index) {
  if (index === 0) {
    return "Сегодня";
  }
  if (index === 1) {
    return "Завтра";
  }

  const date = new Date(`${dateString}T12:00:00Z`);
  return new Intl.DateTimeFormat("ru-RU", {
    weekday: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function createForecastElement(tagName, className, value) {
  const element = document.createElement(tagName);
  element.className = className;
  element.textContent = value;
  return element;
}

function renderHourlyForecast(hourly, current) {
  const list = weatherElements.hourlyForecast;
  list.replaceChildren();

  const currentHour = formatClock(current.time).slice(0, 2);
  hourly.time.forEach((time, index) => {
    const item = document.createElement("article");
    item.className = "hourly-item";

    const hour = formatClock(time);
    const isCurrentHour = hour.slice(0, 2) === currentHour;
    const weather = getCondition(hourly.weather_code[index], true);
    const precipitation = hourly.precipitation_probability[index];
    const rainText = precipitation > 0 ? `💧 ${precipitation}%` : "Без осадков";

    item.append(
      createForecastElement("span", "hourly-time", isCurrentHour ? "Сейчас" : hour),
      createForecastElement("span", "hourly-icon", weather.icon),
      createForecastElement("strong", "hourly-temp", formatTemperature(hourly.temperature_2m[index])),
      createForecastElement("span", "hourly-rain", rainText),
    );
    list.append(item);
  });
}

function renderDailyForecast(daily) {
  const list = weatherElements.dailyForecast;
  list.replaceChildren();

  daily.time.forEach((date, index) => {
    const row = document.createElement("div");
    row.className = "daily-row";

    const day = createForecastElement("span", "daily-day", formatDay(date, index));
    const condition = getCondition(daily.weather_code[index]);
    const icon = createForecastElement("span", "daily-icon", condition.icon);
    icon.setAttribute("aria-label", condition.label);
    icon.setAttribute("role", "img");

    const label = createForecastElement("span", "daily-condition", condition.label);
    const range = document.createElement("span");
    range.className = "daily-range";
    const high = document.createElement("strong");
    high.textContent = formatTemperature(daily.temperature_2m_max[index]);
    const low = document.createElement("span");
    low.textContent = formatTemperature(daily.temperature_2m_min[index]);
    range.append(high, low);
    row.append(day, icon, label, range);
    list.append(row);
  });
}

function renderWeather(location, forecast) {
  latestWeather = { location, forecast };
  const { current, daily, hourly } = forecast;
  const condition = getCondition(current.weather_code, current.is_day === 1);
  const region = getCityLabel(location);

  weatherElements.cityName.textContent = location.name;
  weatherElements.cityRegion.textContent = region;
  weatherElements.currentTemperature.textContent = formatTemperature(current.temperature_2m);
  weatherElements.conditionDescription.textContent = condition.label;
  weatherElements.feelsLike.textContent = `Ощущается как ${formatTemperature(current.apparent_temperature)}`;
  weatherElements.currentIcon.textContent = condition.icon;
  weatherElements.currentIcon.setAttribute("aria-label", condition.label);
  weatherElements.localTime.textContent = `Местное время ${formatClock(current.time)}`;
  weatherElements.dailyRange.textContent =
    `Макс ${formatTemperature(daily.temperature_2m_max[0])} · Мин ${formatTemperature(daily.temperature_2m_min[0])}`;
  weatherElements.humidityValue.textContent = `${Math.round(current.relative_humidity_2m)}%`;
  weatherElements.windValue.textContent = `${Math.round(current.wind_speed_10m)} км/ч`;
  weatherElements.sunriseValue.textContent = formatClock(daily.sunrise[0]);
  weatherElements.sunsetValue.textContent = formatClock(daily.sunset[0]);

  renderHourlyForecast(hourly, current);
  renderDailyForecast(daily);
  weatherContent.hidden = false;
  setStatus(`Прогноз обновлён для города ${location.name}.`, "success");
}

async function searchWeather(query) {
  const city = query.trim();
  if (!city) {
    setStatus("Введите название города.", "error");
    cityInput.focus();
    return;
  }

  setLoading(true);
  setStatus(`Ищем прогноз для города ${city}…`);

  try {
    const location = await findCity(city);
    const forecast = await getForecast(location);
    renderWeather(location, forecast);
  } catch (error) {
    console.error("Не удалось получить прогноз погоды:", error);
    setStatus(error instanceof Error ? error.message : "Не удалось загрузить погоду. Попробуйте ещё раз.", "error");
  } finally {
    setLoading(false);
  }
}

citySearchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  searchWeather(cityInput.value);
});

cityChips.forEach((button) => {
  button.addEventListener("click", () => {
    cityInput.value = button.dataset.city;
    searchWeather(button.dataset.city);
  });
});

unitToggle.addEventListener("click", () => {
  if (!latestWeather) {
    return;
  }

  temperatureUnit = temperatureUnit === "C" ? "F" : "C";
  unitToggle.setAttribute("aria-pressed", String(temperatureUnit === "F"));
  unitToggle.setAttribute(
    "aria-label",
    temperatureUnit === "C" ? "Сейчас показаны градусы Цельсия" : "Сейчас показаны градусы Фаренгейта",
  );
  unitToggle.innerHTML = temperatureUnit === "C" ? "°C <span aria-hidden=\"true\">/</span> °F" : "°F <span aria-hidden=\"true\">/</span> °C";
  renderWeather(latestWeather.location, latestWeather.forecast);
});

document.getElementById("todayDate").textContent = new Intl.DateTimeFormat("ru-RU", {
  weekday: "long",
  day: "numeric",
  month: "long",
}).format(new Date());

searchWeather(cityInput.value);
