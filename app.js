

const state = {
  unit: 'metric',
  lastCurrent: null,
  lastForecast: null
};

// Simplified Theme Map
const THEMES = {
  Hot:    { bg: '#d97706', accent: '#f59e0b' },
  Rain:   { bg: '#1e3a5f', accent: '#38bdf8' },
  Snow:   { bg: '#bae6fd', accent: '#7dd3fc' },
  Clouds: { bg: '#4b5563', accent: '#94a3b8' },
  Clear:  { bg: '#1d4ed8', accent: '#60a5fa' }
};

// Condition to Emoji map
const ICONS = {
  Clear: '☀️', Clouds: '☁️', Rain: '🌧️', Drizzle: '🌦️',
  Thunderstorm: '⛈️', Snow: '❄️', Mist: '🌫️'
};

const $ = id => document.getElementById(id);

// --- API Calls ---
async function fetchWeather(city) {
  const currentRes = await fetch(`${CONFIG.BASE_URL}/weather?q=${city}&units=${state.unit}&appid=${CONFIG.API_KEY}`);
  const forecastRes = await fetch(`${CONFIG.BASE_URL}/forecast?q=${city}&units=${state.unit}&appid=${CONFIG.API_KEY}`);
  
  if (!currentRes.ok) throw new Error(currentRes.status === 404 ? 'City not found.' : 'Error fetching data.');
  
  return { current: await currentRes.json(), forecast: await forecastRes.json() };
}

// --- Rendering ---
function renderWeather() {
  const c = state.lastCurrent;
  const f = state.lastForecast;
  if (!c || !f) return;

  // 1. Theme
  let themeKey = 'Clear';
  if (c.weather[0].main === 'Clear' && c.main.temp > 30) themeKey = 'Hot';
  else if (['Rain', 'Drizzle', 'Thunderstorm'].includes(c.weather[0].main)) themeKey = 'Rain';
  else if (c.weather[0].main === 'Snow') themeKey = 'Snow';
  else if (c.weather[0].main === 'Clouds') themeKey = 'Clouds';
  
  document.documentElement.style.setProperty('--bg-color', THEMES[themeKey].bg);
  document.documentElement.style.setProperty('--accent-color', THEMES[themeKey].accent);

  // 2. Current Card
  const icon = ICONS[c.weather[0].main] || '🌡️';
  $('current-content').innerHTML = `
    <h3>${c.name}, ${c.sys.country}</h3>
    <div class="weather-main">${icon} <span>${Math.round(c.main.temp)}°${state.unit === 'metric'?'C':'F'}</span></div>
    <p>${c.weather[0].description}</p>
    <p>Humidity: ${c.main.humidity}% | Wind: ${c.wind.speed} ${state.unit === 'metric'?'m/s':'mph'}</p>
  `;

  // 3. Packing Suggestions
  let items = [];
  if (themeKey === 'Rain') items.push('☔ Umbrella', '🧥 Raincoat');
  if (themeKey === 'Snow') items.push('🥾 Boots', '🧤 Gloves');
  if (c.main.temp < 10) items.push('🧥 Heavy coat');
  if (c.main.temp > 30) items.push('🩳 Light clothes', '🧴 Sunscreen');
  if (c.main.humidity > 70) items.push('👕 Breathable fabrics');
  
  if (items.length === 0) items.push('✅ Pack as usual');

  $('packing-content').innerHTML = `<ul class="packing-list">` + 
    items.map(item => `<li onclick="this.classList.toggle('checked')">${item}</li>`).join('') + 
  `</ul>`;

  // 4. Forecast (3 days)
  const today = new Date().toISOString().split('T')[0];
  const days = Object.values(f.list.reduce((acc, curr) => {
    const date = curr.dt_txt.split(' ')[0];
    if (date !== today && !acc[date] && curr.dt_txt.includes('12:00:00')) acc[date] = curr;
    return acc;
  }, {})).slice(0, 3);

  $('forecast-strip').innerHTML = days.map(d => `
    <div class="forecast-card">
      <div>${new Date(d.dt_txt).toLocaleDateString('en-US', {weekday:'short'})}</div>
      <div style="font-size:2rem">${ICONS[d.weather[0].main] || '🌡️'}</div>
      <div>${Math.round(d.main.temp)}°</div>
    </div>
  `).join('');

  $('weather-section').hidden = false;
  $('empty-state').hidden = true;
}

// --- Event Listeners ---
$('search-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const city = $('city-input').value.trim();
  if (!city) return;

  $('error-banner').hidden = true;
  $('loading-overlay').hidden = false;

  try {
    const data = await fetchWeather(city);
    state.lastCurrent = data.current;
    state.lastForecast = data.forecast;
    renderWeather();
  } catch (err) {
    $('error-banner').textContent = err.message;
    $('error-banner').hidden = false;
  } finally {
    $('loading-overlay').hidden = true;
  }
});

// Unit Toggle logic (Re-fetch for simplicity to avoid complex client-side math tracking)
function setUnit(unit) {
  if (state.unit === unit) return;
  state.unit = unit;
  $('btn-celsius').classList.toggle('active', unit === 'metric');
  $('btn-fahrenheit').classList.toggle('active', unit === 'imperial');
  if ($('city-input').value) $('search-form').dispatchEvent(new Event('submit'));
}

$('btn-celsius').addEventListener('click', () => setUnit('metric'));
$('btn-fahrenheit').addEventListener('click', () => setUnit('imperial'));
