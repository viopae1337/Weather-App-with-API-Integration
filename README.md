[README.md](https://github.com/user-attachments/files/36027980/README.md)
# Weather App with API Integration
#PRESA [Weather_App_API_Integration_Presentation.pdf](https://github.com/user-attachments/files/36028002/Weather_App_API_Integration_Presentation.pdf)
#FIGMA https://www.figma.com/design/Ydptbkf7SIzsGYlGsaS8Ee/Untitled?node-id=0-1&t=63W1amZn6CKamC9l-0 


Weatherly — адаптивное веб-приложение с текущей погодой, почасовым прогнозом и прогнозом на пять дней. Город можно найти по названию; для быстрого просмотра есть несколько популярных городов.

## Возможности

- Поиск города через Open-Meteo Geocoding API.
- Текущая температура, ощущаемая температура, влажность, скорость ветра, время восхода и заката.
- Прогноз на ближайшие 24 часа и на пять дней.
- Переключение между °C и °F.
- Популярные города для быстрого поиска.
- Понятные состояния загрузки и ошибки, включая случай, когда город не найден.
- Адаптивная вёрстка для узких экранов; сборка и серверная часть не требуются.

## Технологии

- HTML5
- CSS3
- JavaScript (ES6+, Fetch API, async/await)
- Open-Meteo Geocoding API и Forecast API

Ключ API не нужен. При поиске отправляются название города и его координаты в публичные сервисы Open-Meteo; приложение не сохраняет историю поисков.

## Запуск

1. Откройте папку проекта в VS Code.
2. Запустите `index.html` через расширение Live Server либо локальный статический сервер.
3. Введите название города или выберите один из быстрых вариантов.

Для браузеров, которые ограничивают `fetch` со страниц `file://`, используйте Live Server. Для получения погоды необходимо подключение к интернету.

## API

- Geocoding: `https://geocoding-api.open-meteo.com/v1/search`
- Forecast: `https://api.open-meteo.com/v1/forecast`

Источник данных: [Open-Meteo](https://open-meteo.com/). Погодные данные предоставляются Open-Meteo.

## Файлы проекта

- `index.html`, `style.css`, `script.js` — приложение.
- `assets/weather-dashboard.png` — снимок интерфейса для презентации.
- `Weather_App_API_Integration_Presentation.pptx` — редактируемая презентация.
- `Weather_App_API_Integration_Presentation.pdf` — версия для просмотра и отправки.
