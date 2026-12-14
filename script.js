const card = document.querySelector('#weather-card');
const form = document.querySelector('#search-form');
const cityInput = document.querySelector('#city-input');
const locationButton = document.querySelector('#location-button');
const unitToggle = document.querySelector('#unit-toggle');
const themeToggle = document.querySelector('#theme-toggle');
const locationName = document.querySelector('#location-name');
const currentDate = document.querySelector('#current-date');
const weatherIcon = document.querySelector('#weather-icon');
const temperature = document.querySelector('#temperature');
const condition = document.querySelector('#condition');
const feelsLike = document.querySelector('#feels-like');
const humidity = document.querySelector('#humidity');
const wind = document.querySelector('#wind');
const airStatus = document.querySelector('#air-status');
const airAqi = document.querySelector('#air-aqi');
const pm25 = document.querySelector('#pm25');
const pm10 = document.querySelector('#pm10');
const forecastEl = document.querySelector('#forecast');
const saveLocation = document.querySelector('#save-location');
const savedToggle = document.querySelector('#saved-toggle');
const savedContent = document.querySelector('#saved-content');
const savedList = document.querySelector('#saved-list');
const savedCount = document.querySelector('#saved-count');
const savedEmpty = document.querySelector('#saved-empty');
const toast = document.querySelector('#toast');

const STORAGE_KEY = 'weather-app-saved-locations';
const THEME_KEY = 'weather-app-theme';
let unit = 'C';
let currentPlace = null;
let currentWeather = null;
let savedLocations = loadSaved();
let toastTimer = null;

function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.error(error);
    return [];
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
}

function convertTemp(value) {
  return unit === 'C' ? value : (value * 9 / 5) + 32;
}

function formatTemp(value) {
  return `${Math.round(convertTemp(value))}°`;
}

function airQualityInfo(aqi) {
  if (!Number.isFinite(aqi)) return ['Нет данных', '#91a5b7'];
  if (aqi <= 50) return ['Хорошо', '#58c77a'];
  if (aqi <= 100) return ['Умеренно', '#d8bd55'];
  if (aqi <= 150) return ['Вредно для чувствительных', '#e99a57'];
  if (aqi <= 200) return ['Вредно', '#e36c75'];
  if (aqi <= 300) return ['Очень вредно', '#9e76d1'];
  return ['Опасно', '#a84e67'];
}

function weatherInfo(code) {
  if (code === 0) return ['☀️', 'Ясно'];
  if (code <= 3) return ['⛅', 'Облачно'];
  if (code <= 48) return ['🌫️', 'Туман'];
  if (code <= 67) return ['🌧️', 'Дождь'];
  if (code <= 77) return ['🌨️', 'Снег'];
  if (code <= 82) return ['🌦️', 'Ливень'];
  if (code <= 86) return ['🌨️', 'Снежный дождь'];
  return ['⛈️', 'Гроза'];
}

function placeName(place) {
  return place.admin1 ? `${place.name}, ${place.admin1}` : place.name;
}

function placeIsSaved() {
  return currentPlace && savedLocations.some((place) =>
    place.latitude === currentPlace.latitude && place.longitude === currentPlace.longitude);
}

function updateSaveButton() {
  const isSaved = placeIsSaved();
  saveLocation.classList.toggle('is-favorite', isSaved);
  saveLocation.setAttribute('aria-pressed', String(isSaved));
  saveLocation.title = isSaved ? 'Удалить из сохраненных' : 'Сохранить город';
}

function renderSaved() {
  savedList.textContent = '';
  savedCount.textContent = String(savedLocations.length);
  savedEmpty.hidden = savedLocations.length !== 0;

  savedLocations.forEach((place) => {
    const item = document.createElement('li');
    item.className = 'saved-item';

    const cityButton = document.createElement('button');
    cityButton.type = 'button';
    cityButton.className = 'saved-city';
    const cityName = document.createElement('strong');
    cityName.textContent = place.name;
    const countryName = document.createElement('span');
    countryName.textContent = place.country || '';
    cityButton.append(cityName, countryName);
    cityButton.addEventListener('click', () => loadWeather(place));

    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'remove-location';
    removeButton.title = 'Удалить';
    removeButton.setAttribute('aria-label', `Удалить ${place.name}`);
    removeButton.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14"/></svg>';
    removeButton.addEventListener('click', () => {
      savedLocations = savedLocations.filter((saved) =>
        saved.latitude !== place.latitude || saved.longitude !== place.longitude);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedLocations));
      renderSaved();
      updateSaveButton();
    });

    item.append(cityButton, removeButton);
    savedList.append(item);
  });
}

async function searchCity(query) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=ru&format=json`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Search failed: ${response.status}`);
  const data = await response.json();
  if (!data.results?.length) throw new Error('CITY_NOT_FOUND');
  return data.results[0];
}

async function loadAirQuality(place) {
  airStatus.textContent = 'Загрузка...';
  airAqi.textContent = '—';
  pm25.textContent = '— мкг/м³';
  pm10.textContent = '— мкг/м³';

  try {
    const params = new URLSearchParams({
      latitude: place.latitude,
      longitude: place.longitude,
      current: 'us_aqi,pm2_5,pm10',
      timezone: 'auto'
    });
    const response = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${params}`);
    if (!response.ok) throw new Error(`Air quality failed: ${response.status}`);
    const data = await response.json();
    const current = data.current;
    if (!current) throw new Error('Air quality data unavailable');

    const aqi = Number(current.us_aqi);
    const [label, color] = airQualityInfo(aqi);
    airStatus.textContent = label;
    airStatus.style.color = color;
    airAqi.textContent = Number.isFinite(aqi) ? String(Math.round(aqi)) : '—';
    pm25.textContent = Number.isFinite(Number(current.pm2_5))
      ? `${Math.round(Number(current.pm2_5))} мкг/м³`
      : '—';
    pm10.textContent = Number.isFinite(Number(current.pm10))
      ? `${Math.round(Number(current.pm10))} мкг/м³`
      : '—';
  } catch (error) {
    airStatus.textContent = 'Нет данных';
    airStatus.style.color = '#91a5b7';
    console.error(error);
  }
}

async function loadWeather(place) {
  currentPlace = place;
  card.setAttribute('aria-busy', 'true');
  locationName.textContent = placeName(place);
  condition.textContent = 'Загрузка данных';

  try {
    const params = new URLSearchParams({
      latitude: place.latitude,
      longitude: place.longitude,
      current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min',
      timezone: 'auto',
      forecast_days: '6'
    });
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
    if (!response.ok) throw new Error(`Weather failed: ${response.status}`);
    currentWeather = await response.json();
    renderWeather();
    await loadAirQuality(place);
  } catch (error) {
    condition.textContent = 'Не удалось загрузить погоду';
    showToast('Проверьте подключение');
    console.error(error);
  } finally {
    card.setAttribute('aria-busy', 'false');
  }
}

function renderWeather() {
  if (!currentWeather?.current) return;
  const current = currentWeather.current;
  const [icon, label] = weatherInfo(current.weather_code);
  weatherIcon.textContent = icon;
  temperature.textContent = formatTemp(current.temperature_2m);
  condition.textContent = label;
  feelsLike.textContent = formatTemp(current.apparent_temperature);
  humidity.textContent = `${Math.round(current.relative_humidity_2m)}%`;
  wind.textContent = `${Math.round(current.wind_speed_10m)} км/ч`;
  currentDate.textContent = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long', day: 'numeric', month: 'long'
  }).format(new Date(current.time));

  forecastEl.textContent = '';
  const daily = currentWeather.daily;
  for (let i = 1; i < Math.min(daily.time.length, 6); i++) {
    const [dayIcon] = weatherInfo(daily.weather_code[i]);
    const date = new Date(`${daily.time[i]}T12:00:00`);
    const dayName = new Intl.DateTimeFormat('ru-RU', { weekday: 'short' }).format(date);
    const item = document.createElement('div');
    item.className = 'forecast-day';
    item.innerHTML = `
      <span class="day">${dayName}</span>
      <span class="icon">${dayIcon}</span>
      <span class="high-low">${formatTemp(daily.temperature_2m_max[i])} / ${formatTemp(daily.temperature_2m_min[i])}</span>
    `;
    forecastEl.append(item);
  }
  updateSaveButton();
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const query = cityInput.value.trim();
  if (!query) return;
  try {
    const place = await searchCity(query);
    cityInput.value = '';
    await loadWeather(place);
  } catch (error) {
    showToast(error.message === 'CITY_NOT_FOUND' ? 'Город не найден' : 'Не удалось найти город');
  }
});

unitToggle.addEventListener('click', () => {
  unit = unit === 'C' ? 'F' : 'C';
  unitToggle.textContent = `°${unit}`;
  if (currentWeather) renderWeather();
});

function applyTheme(theme) {
  const isLight = theme === 'light';
  document.body.classList.toggle('light-theme', isLight);
  themeToggle.setAttribute('aria-label', isLight ? 'Включить темную тему' : 'Включить светлую тему');
  themeToggle.title = isLight ? 'Темная тема' : 'Светлая тема';
  localStorage.setItem(THEME_KEY, isLight ? 'light' : 'dark');
}

themeToggle.addEventListener('click', () => {
  applyTheme(document.body.classList.contains('light-theme') ? 'dark' : 'light');
});

locationButton.addEventListener('click', () => {
  if (!navigator.geolocation) {
    showToast('Геолокация не поддерживается');
    return;
  }
  locationButton.disabled = true;
  navigator.geolocation.getCurrentPosition(
    (position) => loadWeather({
      name: 'Мое местоположение',
      country: '',
      latitude: position.coords.latitude,
      longitude: position.coords.longitude
    }).finally(() => { locationButton.disabled = false; }),
    () => {
      locationButton.disabled = false;
      showToast('Не удалось определить место');
    }
  );
});

saveLocation.addEventListener('click', () => {
  if (!currentPlace) return;
  if (placeIsSaved()) {
    savedLocations = savedLocations.filter((place) =>
      place.latitude !== currentPlace.latitude || place.longitude !== currentPlace.longitude);
  } else {
    savedLocations.push({
      name: currentPlace.name,
      country: currentPlace.country || '',
      admin1: currentPlace.admin1 || '',
      latitude: currentPlace.latitude,
      longitude: currentPlace.longitude
    });
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(savedLocations));
  renderSaved();
  updateSaveButton();
});

savedToggle.addEventListener('click', () => {
  const isOpen = savedToggle.getAttribute('aria-expanded') === 'true';
  savedToggle.setAttribute('aria-expanded', String(!isOpen));
  savedContent.hidden = isOpen;
});

applyTheme(localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark');
renderSaved();
loadWeather({ name: 'Москва', country: 'Россия', latitude: 55.7558, longitude: 37.6173 });
