'use strict';

const cars = [
  { id: 'starter', name: 'Boshlovchi', emoji: '🚗', price: 0, speed: 180, handling: 70, color: '#ff5a36' },
  { id: 'sprint', name: 'Sprint GT', emoji: '🏎️', price: 12000, speed: 215, handling: 74, color: '#47c7ff' },
  { id: 'vortex', name: 'Vortex R', emoji: '🚙', price: 18000, speed: 235, handling: 79, color: '#d05bff' },
  { id: 'falcon', name: 'Falcon S', emoji: '🚘', price: 24000, speed: 255, handling: 80, color: '#ffe05b' },
  { id: 'blaze', name: 'Blaze X', emoji: '🏁', price: 30000, speed: 275, handling: 76, color: '#ff6548' },
  { id: 'phantom', name: 'Phantom', emoji: '🚗', price: 36000, speed: 295, handling: 86, color: '#c4c9d4' },
  { id: 'titan', name: 'Titan 4x4', emoji: '🚙', price: 42000, speed: 315, handling: 92, color: '#72d68a' },
  { id: 'comet', name: 'Comet', emoji: '🏎️', price: 48000, speed: 335, handling: 82, color: '#ff9a39' },
  { id: 'neon', name: 'Neon Drift', emoji: '🚘', price: 55000, speed: 355, handling: 95, color: '#65f5d0' },
  { id: 'thunder', name: 'Thunder', emoji: '🏎️', price: 62000, speed: 375, handling: 84, color: '#ffcc3d' },
  { id: 'racer', name: 'Racer Pro', emoji: '🚗', price: 70000, speed: 395, handling: 92, color: '#ee3f68' },
  { id: 'legend', name: 'Legend X', emoji: '🏎️', price: 85000, speed: 420, handling: 97, color: '#b8ff65' },
  { id: 'nightwolf', name: 'Night Wolf', emoji: '🏁', price: 120000, speed: 500, handling: 88, color: '#6975ff' },
  { id: 'solar', name: 'Solar A7', emoji: '🚀', price: 180000, speed: 620, handling: 91, color: '#ffb43b' },
  { id: 'quantum', name: 'Quantum RS', emoji: '🛸', price: 260000, speed: 760, handling: 94, color: '#8b72ff' },
  { id: 'cypher', name: 'Cypher 900', emoji: '🏎️', price: 350000, speed: 900, handling: 96, color: '#34d7ff' },
  { id: 'hyper', name: 'Infinity Hyper', emoji: '⚡', price: null, speed: 1000, handling: 100, color: '#ffffff' }
];
const botNames = ['Chaqmoq', 'Uchqun', 'Bo‘ron'];
const UNLIMITED_COIN_THRESHOLD = 1e42;
const maps = [
  { id: 'city', name: 'Shahar kechasi', description: 'Yorqin nurlar va tekis yo‘l', bg: 'linear-gradient(135deg,#172d52,#382a52 55%,#10151d)', accent: '#67cfff' },
  { id: 'openworld', name: 'Mega City — ochiq dunyo', description: 'Erkin haydash, 3 missiya va do‘stlar bilan onlayn', bg: 'linear-gradient(135deg,#1c4a64,#487c87 55%,#1b252b)', accent: '#71efff' },
  { id: 'desert', name: 'Qizil cho‘l', description: 'Issiq qumlar va tez egri yo‘llar', bg: 'linear-gradient(135deg,#8d4b24,#d49a52 55%,#4a3023)', accent: '#ffd66b' },
  { id: 'forest', name: 'O‘rmon', description: 'Yashil marshrut va qorong‘i daraxtlar', bg: 'linear-gradient(135deg,#1d4c35,#6d7f3d 55%,#15251d)', accent: '#87e59c' },
  { id: 'snow', name: 'Qorli Alp', description: 'Muzli aylana va toza atmosfera', bg: 'linear-gradient(135deg,#9cc5d8,#eef2ef 55%,#587189)', accent: '#e7fbff' }
];
const state = readSave();
let race = null;
let view = 'home';
let panelRefresh;
let lastFrame = 0;
const $ = selector => document.querySelector(selector);
const overlay = $('#panelOverlay');
const dialog = $('#panelDialog');
const canvas = $('#raceCanvas');
const ctx = canvas.getContext('2d');
const gameWidth = 960;
const gameHeight = 540;
const pixelRatio = Math.min(Math.max(window.devicePixelRatio || 1, window.innerWidth / gameWidth, 1.25), 2);
canvas.width = gameWidth * pixelRatio;
canvas.height = gameHeight * pixelRatio;
ctx.scale(pixelRatio, pixelRatio);

function readSave() {
  try {
    const saved = JSON.parse(localStorage.getItem('turbo-poyga-save') || '{}');
    return {
      coins: Number.isFinite(saved.coins) ? Math.max(0, saved.coins) : 20000,
      owned: Array.isArray(saved.owned) ? [...new Set(['starter', ...saved.owned.filter(id => cars.some(car => car.id === id))])] : ['starter'],
      selected: cars.some(car => car.id === saved.selected) ? saved.selected : 'starter',
      name: String(saved.name || 'Haydovchi').slice(0, 20),
      adminUnlocked: saved.adminUnlocked === true,
      unlimitedCoins: saved.unlimitedCoins === true,
      unlimitedSpeed: saved.unlimitedSpeed === true,
      customSpeed: Number.isFinite(saved.customSpeed) ? Math.max(0, Math.min(1000, saved.customSpeed)) : 420,
      mapId: maps.some(map => map.id === saved.mapId) ? saved.mapId : 'city',
      paint: /^#[0-9a-f]{6}$/i.test(saved.paint) ? saved.paint : '',
      upgrades: saved.upgrades && typeof saved.upgrades === 'object' ? { engine: Math.max(0, Math.min(5, Number(saved.upgrades.engine) || 0)), turbo: Math.max(0, Math.min(5, Number(saved.upgrades.turbo) || 0)), handling: Math.max(0, Math.min(5, Number(saved.upgrades.handling) || 0)) } : { engine: 0, turbo: 0, handling: 0 }
    };
  } catch {
    return { coins: 20000, owned: ['starter'], selected: 'starter', name: 'Haydovchi', adminUnlocked: false, unlimitedCoins: false, unlimitedSpeed: false, customSpeed: 420, mapId: 'city', paint: '', upgrades: { engine: 0, turbo: 0, handling: 0 } };
  }
}

function save() {
  if (!state.unlimitedCoins && Number(state.coins) >= UNLIMITED_COIN_THRESHOLD) {
    state.unlimitedCoins = true;
    showUnlimitedCoinToast();
  }
  localStorage.setItem('turbo-poyga-save', JSON.stringify(state));
  $('#wallet').textContent = state.unlimitedCoins ? '∞' : state.coins.toLocaleString('uz-UZ');
  $('#profileButton').textContent = state.name;
  $('#selectedCarName').textContent = carById(state.selected).name;
  renderStrip();
}

function showUnlimitedCoinToast() {
  const toast = $('#coinToast');
  if (!toast) return;
  toast.textContent = 'SMS: Pulingiz cheksiz bo‘ldi · ∞';
  toast.classList.add('show');
  window.clearTimeout(showUnlimitedCoinToast.timer);
  showUnlimitedCoinToast.timer = window.setTimeout(() => toast.classList.remove('show'), 5000);
}

function carById(id) { return cars.find(car => car.id === id) || cars[0]; }
function owned(id) { return state.owned.includes(id); }
function renderStrip() {
  $('#garageStrip').innerHTML = cars.filter(car => owned(car.id)).map(car =>
    `<div class="car-mini"><div class="car-emoji">${car.emoji}</div><strong>${escapeHtml(car.name)}</strong><small>Maks. ${car.speed} km/soat · ${car.id === state.selected ? 'Tanlangan' : 'Garajda'}</small></div>`
  ).join('');
}
function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function closePanel() { overlay.classList.remove('open'); clearInterval(panelRefresh); panelRefresh = null; }
function openPanel(content, wide) {
  closePanel();
  dialog.classList.toggle('wide', Boolean(wide));
  dialog.innerHTML = content;
  overlay.classList.add('open');
  dialog.querySelector('.close')?.addEventListener('click', closePanel);
}
function header(title, subtitle = '') {
  return `<div class="dialog-head"><div><div class="eyebrow">Turbo Poyga</div><h2>${title}</h2>${subtitle ? `<div class="muted">${subtitle}</div>` : ''}</div><button class="close" aria-label="Yopish">×</button></div>`;
}
function showCars(mode) {
  const title = mode === 'shop' ? 'Mashinalar do‘koni' : 'Garaj';
  openPanel(`${header(title, 'Senga mos mashinani tanla — faqat birinchi mashina bepul.')}` +
    `<div class="car-grid">${cars.map(car => {
      const isOwned = owned(car.id);
      const selected = state.selected === car.id;
      const priceLabel = car.price === null ? 'CHEKSIZ' : `● ${car.price.toLocaleString('uz-UZ')}`;
      const unavailable = car.price === null && !state.unlimitedCoins;
      return `<article class="car-card ${selected ? 'selected' : ''}"><div class="car-art" style="color:${car.color}">${car.emoji}</div><strong>${escapeHtml(car.name)}</strong><div class="car-stats">⚡ Maks. ${state.unlimitedSpeed ? '∞' : car.speed} km/soat · ↗ ${car.handling} boshqaruv</div><button class="btn ${isOwned ? (selected ? 'lime' : 'secondary') : ''}" data-car="${car.id}" ${unavailable || (!isOwned && !state.unlimitedCoins && car.price !== null && state.coins < car.price) ? 'disabled' : ''}>${selected ? 'Tanlangan' : isOwned ? 'Tanlash' : priceLabel}</button></article>`;
    }).join('')}</div>`, true);
  dialog.querySelectorAll('[data-car]').forEach(button => button.addEventListener('click', () => {
    const car = carById(button.dataset.car);
    if (owned(car.id)) state.selected = car.id;
    else if ((car.price === null && state.unlimitedCoins) || state.unlimitedCoins || (car.price !== null && state.coins >= car.price)) {
      if (!state.unlimitedCoins && car.price !== null) state.coins -= car.price;
      state.owned.push(car.id); state.selected = car.id;
    }
    save(); showCars(mode);
  }));
}

function showTuning() {
  const u = state.upgrades || (state.upgrades = { engine: 0, turbo: 0, handling: 0 });
  const items = [
    ['engine', 'Dvigatel', 'Maksimal tezlik +12 km/soat', 4500, '⚙️'],
    ['turbo', 'Turbo', 'Tezlanish +10%', 6000, '💨'],
    ['handling', 'Boshqaruv', 'Burilish +5', 3500, '🛞']
  ];
  openPanel(`${header('🔧 Tuning markazi', 'Mashina imkoniyatlarini bosqichma-bosqich kuchaytir.')}` +
    `<div class="car-card" style="margin-bottom:12px"><strong>Bo‘yoq rangi · 3 500 tanga</strong><div class="row" style="margin-top:9px"><input id="paintColor" type="color" value="${state.paint || carById(state.selected).color}" style="width:70px;height:42px;padding:3px"><button class="btn lime" id="applyPaint">Bo‘yash</button></div></div>` +
    `<div class="car-grid">${items.map(([id, name, desc, price, icon]) => `<article class="car-card"><div class="car-art">${icon}</div><strong>${name}</strong><div class="car-stats">${desc}</div><div class="car-stats">Daraja: ${u[id]}/5</div><button class="btn ${u[id] >= 5 ? 'secondary' : 'lime'}" data-upgrade="${id}" ${u[id] >= 5 ? 'disabled' : ''}>${u[id] >= 5 ? 'Maksimal' : `Yaxshilash · ${price.toLocaleString('uz-UZ')} tanga`}</button></article>`).join('')}</div>`, true);
  $('#applyPaint').addEventListener('click', () => {
    if (state.coins < 3500 && !state.unlimitedCoins) { window.alert('Tanga yetarli emas!'); return; }
    if (!state.unlimitedCoins) state.coins -= 3500;
    state.paint = $('#paintColor').value;
    save(); showTuning();
  });
  dialog.querySelectorAll('[data-upgrade]').forEach(button => button.addEventListener('click', () => {
    const id = button.dataset.upgrade;
    const price = id === 'engine' ? 4500 : id === 'turbo' ? 6000 : 3500;
    if (state.coins < price && !state.unlimitedCoins) { window.alert('Tanga yetarli emas!'); return; }
    if (!state.unlimitedCoins) state.coins -= price;
    state.upgrades[id] = Math.min(5, (state.upgrades[id] || 0) + 1);
    save(); showTuning();
  }));
}

function showSettings() {
  openPanel(`${header('Sozlamalar', 'Poygada ko‘rinadigan haydovchi nomini kiriting.')}` +
    `<div class="settings"><label>Haydovchi nomi<input id="nameInput" maxlength="20" value="${escapeHtml(state.name)}" placeholder="Ismingiz"></label><div><button class="btn lime" id="saveName">Saqlash</button></div></div>`);
  $('#saveName').addEventListener('click', () => {
    state.name = $('#nameInput').value.trim().slice(0, 20) || 'Haydovchi';
    save(); closePanel();
  });
}
function showMapPicker(nextMode = 'bots') {
  openPanel(`${header('Xaritani tanlang', 'Poyga boshlanishidan oldin marshrutni tanlang.')}` +
    `<div class="map-grid">${maps.map(map => `<button class="map-card ${state.mapId === map.id ? 'selected' : ''}" data-map="${map.id}" style="--map-bg:${map.bg}"><strong>${escapeHtml(map.name)}</strong><small>${escapeHtml(map.description)}</small></button>`).join('')}</div>` +
    `<div class="btn-row" style="margin-top:14px"><button class="btn lime" id="startOnMap">Poygani boshlash</button></div>`, true);
  let selectedMap = state.mapId;
  dialog.querySelectorAll('[data-map]').forEach(button => button.addEventListener('click', () => {
    selectedMap = button.dataset.map;
    dialog.querySelectorAll('[data-map]').forEach(card => card.classList.toggle('selected', card.dataset.map === selectedMap));
  }));
  $('#startOnMap').addEventListener('click', () => {
    state.mapId = selectedMap;
    save();
    closePanel();
    if (nextMode === 'online') showOnline();
    else if (nextMode === 'choose') showQuickMode();
    else startBotRace();
  });
}
function showQuickMode() {
  openPanel(`${header('Poyga rejimini tanlang', 'Botlar bilan yoki Wi-Fi do‘sti bilan o‘ynang.')}` +
    `<div class="btn-row"><button class="btn lime" id="quickBots">🤖 Botlarga qarshi</button><button class="btn secondary" id="quickOnline">🌐 Wi-Fi poygasi</button></div>`);
  $('#quickBots').addEventListener('click', startBotRace);
  $('#quickOnline').addEventListener('click', showOnline);
}
function showOpenWorld() {
  state.mapId = 'openworld';
  save();
  openPanel(`${header('Mega City · Ochiq dunyo', 'Poyga shart emas: shahar bo‘ylab erkin haydang, do‘stlaringiz bilan uchrashing va shaharni o‘rganing.')}` +
    `<div class="status">🌆 Erkin rejim: istalgan ko‘chaga buriling, shaharni aylaning. Missiyalar ixtiyoriy.</div>` +
    `<div class="status">🚦 Keng ko‘chalar, chorrahalar, piyodalar, do‘konlar va park hududlari.</div>` +
    `<div class="status">💵 Shaharda 5 000 tangalik pullar ko‘cha bo‘ylab sochilgan</div>` +
    `<div class="btn-row"><button class="btn lime" id="freeRoam">🚗 Erkin haydash</button><button class="btn secondary" id="cityTuning">🔧 Tuning garaji</button><button class="btn secondary" id="cityOnline">🌐 Do‘stlar bilan onlayn</button></div>`);
  $('#freeRoam').addEventListener('click', () => { closePanel(); startOpenWorld(false); });
  $('#cityTuning').addEventListener('click', () => { closePanel(); showTuning(); });
  $('#cityOnline').addEventListener('click', showOnline);
}
async function api(url, data) {
  const response = await fetch(url, {
    method: data ? 'POST' : 'GET',
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: data ? JSON.stringify(data) : undefined
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Server bilan aloqa uzildi');
  return result;
}
function showOnline() {
  openPanel(`${header('🌐 Internet orqali onlayn', 'Xona yarat va havolani do‘stlaringga yubor. Bir shaharda birga haydang.')}` +
    `<div class="status" id="serverAddress">Internetdagi o‘yin manzili yuklanmoqda…</div>` +
    `<div class="btn-row"><button class="btn lime" id="createRoom">Xona yaratish</button><button class="btn secondary" id="refreshRooms">Xonalarni yangilash</button></div>` +
    `<div id="onlineStatus" class="status">Ochiq xonalar yuklanmoqda…</div><div id="roomList"></div>` +
    `<div class="row" style="margin-top:14px"><input id="roomCode" maxlength="6" placeholder="Xona kodi" style="text-transform:uppercase;width:150px"><button class="btn secondary" id="joinCode">Kod bilan qo‘shilish</button></div>`);
  showServerAddresses();
  $('#createRoom').addEventListener('click', async () => {
    try {
      const result = await api('/api/rooms/create', { name: state.name, carId: state.selected, mapId: state.mapId });
      closePanel(); startOnlineRace(result.room, result.playerId);
    } catch (error) { setOnlineError(error); }
  });
  $('#joinCode').addEventListener('click', () => joinRoom($('#roomCode').value));
  $('#refreshRooms').addEventListener('click', refreshRooms);
  refreshRooms();
  panelRefresh = setInterval(refreshRooms, 5000);
}
async function showServerAddresses() {
  const element = $('#serverAddress');
  if (!element) return;
  try {
    const result = await api('/api/info');
    const currentHost = location.hostname.toLowerCase();
    const isHosted = !['localhost', '127.0.0.1', '::1'].includes(currentHost);
    if (isHosted) {
      const link = document.createElement('a');
      link.href = location.origin;
      link.textContent = location.origin;
      link.target = '_blank';
      link.rel = 'noopener';
      element.replaceChildren(document.createTextNode('Internetdagi o‘yin manzili: '), link, document.createElement('br'), document.createTextNode('Xona havolasini nusxalab do‘stlaringizga yuboring.'));
      return;
    }
    const lanUrls = new Set(result.lanUrls || []);
    if (!lanUrls.size) {
      element.textContent = 'Mahalliy manzil aniqlanmadi. Server ishga tushganini tekshiring.';
      return;
    }
    element.replaceChildren(document.createTextNode('Mahalliy sinov uchun Wi-Fi manzili: '));
    for (const address of lanUrls) {
      const link = document.createElement('a');
      link.href = address;
      link.textContent = address;
      link.target = '_blank';
      link.rel = 'noopener';
      element.append(link, document.createElement('br'));
    }
    element.append(document.createTextNode('Internet orqali do‘stlar bilan o‘ynash uchun Render manzilidan foydalaning.'));
  } catch {
    element.textContent = 'LAN manzili aniqlanmadi. Server terminalida ko‘rsatilgan Wi-Fi manzilidan foydalaning.';
  }
}
function setOnlineError(error) {
  const status = $('#onlineStatus');
  if (status) { status.textContent = error.message; status.classList.add('error'); }
}
async function refreshRooms() {
  if (!overlay.classList.contains('open')) return;
  try {
    const result = await api('/api/rooms');
    const list = $('#roomList');
    if (!list) return;
    $('#onlineStatus').textContent = result.rooms.length ? 'Qo‘shilish mumkin bo‘lgan xonalar:' : 'Hozircha ochiq xona yo‘q. Yangi xona och!';
    list.innerHTML = result.rooms.map(room =>
      `<div class="room-card"><div><strong>Xona ${room.code}</strong><div class="muted">${escapeHtml(room.players[0]?.name || 'Haydovchi')} · ${room.players.length}/8 o‘yinchi</div></div><button class="btn secondary" data-join="${room.code}">Qo‘shilish</button></div>`
    ).join('');
    list.querySelectorAll('[data-join]').forEach(button => button.addEventListener('click', () => joinRoom(button.dataset.join)));
  } catch (error) { setOnlineError(error); }
}
async function joinRoom(code) {
  try {
    const result = await api('/api/rooms/join', { code: code.trim().toUpperCase(), name: state.name, carId: state.selected, mapId: state.mapId, openworld: state.mapId === 'openworld' });
    closePanel(); startOnlineRace(result.room, result.playerId);
  } catch (error) { setOnlineError(error); }
}

function showRaceOverlay() {
  $('#raceOverlay').classList.add('open');
  const map = maps.find(item => item.id === (race.mapId || state.mapId)) || maps[0];
  $('#raceTitle').textContent = `${race.mode === 'openworld' ? '🏙️ Mega City' : race.mode === 'openworld-online' ? `🏙️ Mega City · Xona ${race.code}` : race.mode === 'online' ? `🏁 Xona ${race.code}` : '🏁 Botlarga qarshi poyga'} · ${map.name}`;
  $('#raceStatus').textContent = race.mode === 'online' ? 'Do‘st kutilyapti…' : 'Poyga boshlandi! 3 aylana.';
}
function startOnlineRace(room, playerId) {
  if ((room.mapId || state.mapId) === 'openworld') {
    startOpenWorld(true, room, playerId);
    return;
  }
  const raceCar = { ...carById(state.selected), color: state.paint || carById(state.selected).color, speed: state.unlimitedSpeed ? 299792458 : Math.max(carById(state.selected).speed + (state.upgrades?.engine || 0) * 12, state.customSpeed), handling: carById(state.selected).handling + (state.upgrades?.handling || 0) * 5 };
  race = {
    mode: 'online', code: room.code, playerId, players: room.players, started: room.started, mapId: room.mapId || state.mapId,
    progress: 0, lane: 0, speed: 0, opponents: [], lastSync: 0, awarding: false,
    winner: room.winner, car: raceCar, keys: new Set(), touch: new Set()
  };
  showRaceOverlay();
  const share = document.createElement('button');
  share.className = 'btn lime';
  share.textContent = '🔗 Do‘stga havola';
  share.style.margin = '8px 0';
  share.onclick = async () => {
    const url = new URL(location.href);
    url.searchParams.set('room', race.code);
    try { await navigator.clipboard.writeText(url.toString()); share.textContent = 'Havola nusxalandi ✓'; }
    catch { window.prompt('Havolani nusxalang:', url.toString()); }
  };
  $('#raceStatus').parentElement.appendChild(share);
  race.loop = requestAnimationFrame(frame);
  race.poll = setInterval(syncOnline, 400);
  syncOnline();
}
function startBotRace() {
  const raceCar = { ...carById(state.selected), color: state.paint || carById(state.selected).color, speed: state.unlimitedSpeed ? 299792458 : Math.max(carById(state.selected).speed + (state.upgrades?.engine || 0) * 12, state.customSpeed), handling: carById(state.selected).handling + (state.upgrades?.handling || 0) * 5 };
  race = {
    mode: 'bots', progress: 0, lane: 0, speed: 0, winner: null, awarding: false,
    car: raceCar, mapId: state.mapId, keys: new Set(), touch: new Set(),
    bots: botNames.map((name, i) => ({ id: `bot${i}`, name, progress: 0, lane: (i - 1) * .28, speed: 0, max: raceCar.speed * (.68 + i * .1) })),
    started: true
  };
  showRaceOverlay();
  race.loop = requestAnimationFrame(frame);
}

function startOpenWorld(online = false, room = null, playerId = null) {
  const base = carById(state.selected);
  const raceCar = { ...base, color: state.paint || base.color, speed: state.unlimitedSpeed ? 299792458 : Math.max(base.speed + (state.upgrades?.engine || 0) * 12, state.customSpeed), handling: base.handling + (state.upgrades?.handling || 0) * 5 };
  race = {
    mode: online ? 'openworld-online' : 'openworld',
    code: room?.code || null,
    playerId,
    players: room?.players || [],
    opponents: [],
    started: true,
    winner: null,
    mapId: 'openworld',
    progress: 0,
    lane: 0,
    speed: 0,
    worldX: 0,
    worldZ: -12,
    yaw: Math.PI,
    missionIndex: 0,
    missionDone: false,
    missions: [
      { name: 'Portga yeting', x: -78, z: 62 },
      { name: 'Ko‘prikdan o‘ting', x: 82, z: 5 },
      { name: 'Markaz maydoniga qayting', x: 0, z: 0 }
    ],
    pickups: [
      [-68,62],[40,-40],[82,20],[-40,40],[68,82],[-82,-62],
      [20,40],[40,82],[-40,-82],[82,-40],[0,62],[-68,-20]
    ].map(([x,z], i) => ({ id:i, x, z, collected:false })),
    awarding: false,
    car: raceCar,
    keys: new Set(),
    touch: new Set()
  };
  showRaceOverlay();
  if (online) {
    const share = document.createElement('button');
    share.className = 'btn lime';
    share.textContent = '🔗 Do‘stga havola';
    share.style.margin = '8px 0';
    share.onclick = async () => {
      const url = new URL(location.href);
      url.searchParams.set('room', race.code);
      try { await navigator.clipboard.writeText(url.toString()); share.textContent = 'Havola nusxalandi ✓'; }
      catch { window.prompt('Havolani nusxalang:', url.toString()); }
    };
    $('#raceStatus').parentElement.appendChild(share);
    race.loop = requestAnimationFrame(frame);
    race.poll = setInterval(syncOnline, 400);
    syncOnline();
  } else {
    race.loop = requestAnimationFrame(frame);
  }
}
async function syncOnline() {
  if (!race || !['online', 'openworld-online'].includes(race.mode)) return;
  try {
    const result = await api('/api/rooms/drive', {
      code: race.code, playerId: race.playerId, progress: race.progress, lane: race.lane, speed: race.speed,
      x: race.worldX, z: race.worldZ, yaw: race.yaw
    });
    race.players = result.room.players;
    race.started = result.room.started;
    race.winner = result.room.winner;
    const me = race.players.find(player => player.id === race.playerId);
    race.opponents = race.players.filter(player => player.id !== race.playerId);
    if (race.started && me && me.progress < 0.0001 && race.progress < 0.0001) {
      race.startedAt = race.startedAt || performance.now();
    }
    if (race.winner) finishRace(race.winner);
    updateStatus();
  } catch (error) {
    const status = $('#raceStatus');
    if (status) status.textContent = error.message;
  }
}
function updateStatus() {
  if (!race) return;
  if (race.mode === 'openworld' || race.mode === 'openworld-online') {
    const mission = race.missions[race.missionIndex];
    const speedText = state.unlimitedSpeed ? '∞' : `${Math.round(race.speed)} km/soat`;
    const onlineText = race.mode === 'openworld-online' ? ` · ${race.players.length} o‘yinchi` : '';
    $('#raceStatus').textContent = mission
      ? `🎯 ${race.missionIndex + 1}/3: ${mission.name} · ${speedText}${onlineText}`
      : `🏆 Barcha missiyalar bajarildi · ${speedText}${onlineText}`;
    return;
  }
  if (race.mode === 'online' && !race.started) {
    $('#raceStatus').textContent = 'Do‘st kutilyapti — xona kodi: ' + race.code;
    return;
  }
  const lap = Math.min(3, Math.floor(race.progress) + 1);
  const position = race.mode === 'bots' ? [race, ...race.bots].sort((a, b) => b.progress - a.progress).findIndex(item => item === race) + 1 : 0;
  const speedText = state.unlimitedSpeed ? '∞' : `${Math.round(race.speed)} km/soat`;
  $('#raceStatus').textContent = `Aylana ${lap}/3${race.mode === 'bots' ? ` · ${position}-o‘rin` : ''} · ${speedText}`;
}
function cityBuildingCollision(x, z) {
  for (let gx = -3; gx <= 3; gx++) {
    for (let gz = -3; gz <= 3; gz++) {
      const cx = gx * 40;
      const cz = gz * 40;
      if (Math.abs(cx) < 12 && Math.abs(cz) < 12) continue;
      for (let i = 0; i < 3; i++) {
        const bx = cx - 8 + i * 8;
        const bz = cz + (i % 2 ? 4 : -4);
        const halfW = 4.2;
        const halfD = 6;
        if (Math.abs(x - bx) < halfW + 1.25 && Math.abs(z - bz) < halfD + 1.25) return true;
      }
    }
  }
  return false;
}
function frame(timestamp) {
  if (!race) return;
  const dt = Math.min(40, timestamp - (lastFrame || timestamp));
  lastFrame = timestamp;
  simulate(dt);
  updateStatus();
  draw();
  if (race.mode === 'bots') {
    if (race.progress >= 3 && !race.winner) finishRace(race.playerId || 'me');
    const botWinner = race.bots.find(bot => bot.progress >= 3);
    if (botWinner && !race.winner) finishRace(botWinner.id);
  } else if (race.mode === 'online' && race.started && race.progress >= 3 && !race.finishSent) {
    race.finishSent = true;
    api('/api/rooms/finish', { code: race.code, playerId: race.playerId }).then(result => {
      race.winner = result.room.winner; finishRace(race.winner);
    }).catch(error => { $('#raceStatus').textContent = error.message; });
  }
  if (race) race.loop = requestAnimationFrame(frame);
}
function simulate(dt) {
  if (!race || !race.started || race.winner) return;
  const keys = race.keys;
  const gas = keys.has('ArrowUp') || keys.has('w') || race.touch.has('gas');
  const brake = keys.has('ArrowDown') || keys.has('s') || race.touch.has('brake');
  const left = keys.has('ArrowLeft') || keys.has('a') || race.touch.has('left');
  const right = keys.has('ArrowRight') || keys.has('d') || race.touch.has('right');
  const turn = (right ? 1 : 0) - (left ? 1 : 0);
  if (race.mode === 'openworld' || race.mode === 'openworld-online') {
    const maxSpeed = race.car.speed;
    race.speed += (gas ? (600 + maxSpeed * 1.15) * (1 + (state.upgrades?.turbo || 0) * 0.1) : -120) * dt / 1000;
    if (brake) race.speed -= 420 * dt / 1000;
    race.speed = Math.max(0, Math.min(maxSpeed, race.speed));
    race.yaw += turn * (race.car.handling / 70) * dt / 1000 * (0.55 + race.speed / maxSpeed);
    const oldX = race.worldX;
    const oldZ = race.worldZ;
    race.worldX += Math.sin(race.yaw) * race.speed * dt / 1000 * 0.055;
    race.worldZ += Math.cos(race.yaw) * race.speed * dt / 1000 * 0.055;
    if (cityBuildingCollision(race.worldX, race.worldZ)) {
      race.worldX = oldX;
      race.worldZ = oldZ;
      race.speed = Math.max(0, race.speed * 0.25);
    }
    race.worldX = Math.max(-105, Math.min(105, race.worldX));
    race.worldZ = Math.max(-105, Math.min(105, race.worldZ));
    race.pickups.forEach(pickup => {
      if (!pickup.collected && Math.hypot(race.worldX - pickup.x, race.worldZ - pickup.z) < 5) {
        pickup.collected = true;
        if (!state.unlimitedCoins) state.coins += 5000;
        save();
      }
    });
    const mission = race.missions[race.missionIndex];
    if (mission) {
      const distance = Math.hypot(race.worldX - mission.x, race.worldZ - mission.z);
      if (distance < 7 && !race.missionDone) {
        race.missionDone = true;
        race.missionIndex += 1;
        if (race.missionIndex >= race.missions.length) {
          if (!state.unlimitedCoins) state.coins += 5000;
          save();
          race.missionDone = false;
        } else {
          race.missionDone = false;
        }
      }
    }
    return;
  }
  const maxSpeed = race.car.speed;
  race.speed += (gas ? (600 + maxSpeed * 1.15) * (1 + (state.upgrades?.turbo || 0) * 0.1) : -12) * dt / 1000;
  if (brake) race.speed -= 320 * dt / 1000;
  race.speed = Math.max(0, Math.min(maxSpeed, race.speed));
  race.lane += turn * (race.car.handling / 80) * dt / 1000 * (0.25 + race.speed / maxSpeed);
  race.lane = Math.max(-1.08, Math.min(1.08, race.lane));
  const offroad = Math.abs(race.lane) > .84;
  if (offroad) race.speed = Math.max(55, race.speed - 120 * dt / 1000);
  if (race.mode === 'online') {
    if (race.started) race.progress = Math.min(3, race.progress + race.speed * 0.00000048 * dt);
  } else {
    race.progress = Math.min(3, race.progress + race.speed * 0.00000048 * dt);
    race.bots.forEach(bot => {
      if (bot.stopped) { bot.speed = 0; return; }
      bot.speed = Math.min(bot.max, bot.speed + 140 * dt / 1000);
      bot.progress = Math.min(3, bot.progress + bot.speed * 0.00000048 * dt);
    });
  }
}
function drawTrack() {
  const w = gameWidth, h = gameHeight;
  const mapId = race?.mapId || state.mapId;
  const palettes = {
    city: ['#294637', '#36543b', '#1d3a32'],
    desert: ['#9b5b35', '#b97a43', '#684231'],
    forest: ['#1b492f', '#315d3b', '#153426'],
    snow: ['#a6bdc7', '#d7e2df', '#718892']
  };
  const palette = palettes[mapId] || palettes.city;
  const grass = ctx.createLinearGradient(0, 0, w, h);
  grass.addColorStop(0, palette[0]); grass.addColorStop(.52, palette[1]); grass.addColorStop(1, palette[2]);
  ctx.fillStyle = grass; ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 34) {
    ctx.fillStyle = y % 68 ? '#a4d47b08' : '#071a1720';
    ctx.fillRect(0, y, w, 17);
  }
  const cx = w / 2, cy = h / 2 + 5;

  const stands = ctx.createLinearGradient(0, 0, 0, 74);
  stands.addColorStop(0, '#171e2b'); stands.addColorStop(1, '#39414a');
  ctx.fillStyle = stands;
  ctx.fillRect(74, 13, 812, 54);
  ctx.fillRect(74, h - 67, 812, 54);
  for (let row = 0; row < 3; row++) {
    for (let x = 88; x < 878; x += 17) {
      ctx.fillStyle = ['#ff6d55', '#f8ca62', '#83d7f0', '#dbd8ee'][(x + row * 7) % 4];
      ctx.globalAlpha = .45 + row * .12;
      ctx.beginPath(); ctx.arc(x + (row % 2) * 7, 27 + row * 11, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + (row % 2) * 7, h - 25 - row * 11, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const x of [48, 912]) {
    ctx.fillStyle = '#101a22'; ctx.fillRect(x - 5, 58, 10, 54);
    ctx.save(); ctx.shadowColor = '#b7ebff'; ctx.shadowBlur = 20;
    ctx.fillStyle = '#e6fbff'; ctx.fillRect(x - 17, 55, 34, 5);
    ctx.restore();
    ctx.fillStyle = '#798e98'; ctx.fillRect(x - 13, 60, 26, 3);
  }

  ctx.save();
  ctx.shadowColor = '#080d10'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 14;
  ctx.beginPath();
  if (mapId === 'city') {
    ctx.moveTo(130, 170); ctx.lineTo(760, 170); ctx.quadraticCurveTo(815, 170, 815, 225);
    ctx.lineTo(815, 430); ctx.lineTo(150, 430); ctx.lineTo(150, 170); ctx.closePath();
  } else if (mapId === 'desert') {
    ctx.moveTo(795, 250); ctx.bezierCurveTo(845, 390, 660, 465, 470, 420);
    ctx.bezierCurveTo(260, 405, 170, 300, 220, 170); ctx.bezierCurveTo(315, 55, 620, 70, 795, 250); ctx.closePath();
  } else if (mapId === 'forest') {
    ctx.moveTo(150, 250); ctx.bezierCurveTo(190, 90, 390, 95, 500, 165);
    ctx.bezierCurveTo(650, 255, 820, 120, 820, 330); ctx.bezierCurveTo(820, 470, 590, 455, 470, 390);
    ctx.bezierCurveTo(320, 310, 120, 420, 150, 250); ctx.closePath();
  } else {
    ctx.moveTo(480, 70); ctx.lineTo(780, 275); ctx.lineTo(480, 480); ctx.lineTo(180, 275); ctx.closePath();
  }
  ctx.fillStyle = '#4b5055'; ctx.fill();
  ctx.restore();

  const asphalt = ctx.createLinearGradient(0, cy - 210, 0, cy + 210);
  asphalt.addColorStop(0, mapId === 'snow' ? '#e8edf0' : '#777a7b');
  asphalt.addColorStop(.48, mapId === 'desert' ? '#69584a' : '#565a60');
  asphalt.addColorStop(1, mapId === 'forest' ? '#3d4640' : '#41464d');
  ctx.save();
  ctx.beginPath();
  if (mapId === 'city') {
    ctx.moveTo(130, 170); ctx.lineTo(760, 170); ctx.quadraticCurveTo(815, 170, 815, 225);
    ctx.lineTo(815, 430); ctx.lineTo(150, 430); ctx.lineTo(150, 170); ctx.closePath();
  } else if (mapId === 'desert') {
    ctx.moveTo(795, 250); ctx.bezierCurveTo(845, 390, 660, 465, 470, 420);
    ctx.bezierCurveTo(260, 405, 170, 300, 220, 170); ctx.bezierCurveTo(315, 55, 620, 70, 795, 250); ctx.closePath();
  } else if (mapId === 'forest') {
    ctx.moveTo(150, 250); ctx.bezierCurveTo(190, 90, 390, 95, 500, 165);
    ctx.bezierCurveTo(650, 255, 820, 120, 820, 330); ctx.bezierCurveTo(820, 470, 590, 455, 470, 390);
    ctx.bezierCurveTo(320, 310, 120, 420, 150, 250); ctx.closePath();
  } else {
    ctx.moveTo(480, 70); ctx.lineTo(780, 275); ctx.lineTo(480, 480); ctx.lineTo(180, 275); ctx.closePath();
  }
  ctx.fillStyle = asphalt; ctx.fill();
  ctx.lineJoin = 'round'; ctx.setLineDash([18, 14]); ctx.lineWidth = 9;
  ctx.strokeStyle = mapId === 'desert' ? '#ffe2a1' : '#f2f1e9'; ctx.stroke();
  ctx.restore();

  // Map landmarks
  if (mapId === 'city') {
    for (let i = 0; i < 7; i++) {
      const x = 245 + i * 68;
      ctx.fillStyle = i % 2 ? '#26374c' : '#1b2939';
      ctx.fillRect(x, 245, 42, 92); ctx.fillStyle = i % 2 ? '#74d6ff' : '#ffd36a';
      for (let wy = 258; wy < 325; wy += 18) ctx.fillRect(x + 8, wy, 5, 7);
    }
  } else if (mapId === 'desert') {
    for (const [x, y] of [[250, 220], [330, 135], [610, 420], [730, 180]]) {
      ctx.fillStyle = '#c68a4f'; ctx.beginPath(); ctx.moveTo(x - 28, y + 22); ctx.lineTo(x, y - 28); ctx.lineTo(x + 35, y + 22); ctx.closePath(); ctx.fill();
    }
  } else if (mapId === 'forest') {
    for (let i = 0; i < 16; i++) {
      const x = 120 + (i * 67) % 720, y = 110 + (i * 47) % 330;
      ctx.fillStyle = '#183724'; ctx.fillRect(x - 3, y + 12, 6, 22);
      ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(x - 16, y + 18); ctx.lineTo(x + 16, y + 18); ctx.closePath(); ctx.fill();
    }
  } else {
    for (const [x, y] of [[480, 130], [260, 260], [700, 280]]) {
      ctx.fillStyle = '#eef7f8'; ctx.beginPath(); ctx.moveTo(x - 70, y + 55); ctx.lineTo(x, y - 60); ctx.lineTo(x + 70, y + 55); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#94aabd'; ctx.beginPath(); ctx.moveTo(x, y - 60); ctx.lineTo(x + 30, y + 5); ctx.lineTo(x + 70, y + 55); ctx.closePath(); ctx.fill();
    }
  }
  ctx.save(); ctx.shadowColor = '#d5ff8466'; ctx.shadowBlur = 20;
  ctx.fillStyle = '#d5ff84'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#f3edda'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('TURBO  •  CIRCUIT', cx, cy - 35);
  ctx.fillStyle = '#c1e49b'; ctx.font = '10px system-ui';
  ctx.fillText('RACE CLUB', cx, cy + 43);

  ctx.fillStyle = '#f4f0e2'; ctx.fillRect(cx + 370, cy - 24, 16, 48);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#22252a' : '#ef5949';
    ctx.fillRect(cx + 370, cy - 24 + i * 8, 16, 8);
  }
  ctx.fillStyle = '#eff5ec'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('START', cx + 361, cy - 31);
  return { cx, cy };
}
function pointOnRoute(progress, lane) {
  const fraction = ((progress % 1) + 1) % 1;
  const mapId = race?.mapId || state.mapId;
  if (mapId === 'city') {
    const corners = [[750, 250], [750, 410], [210, 410], [210, 250]];
    const t = fraction * 4;
    const segment = Math.min(3, Math.floor(t));
    const local = t - segment;
    const a = corners[segment], b = corners[(segment + 1) % 4];
    return { x: a[0] + (b[0] - a[0]) * local + lane * (segment % 2 ? 18 : 0), y: a[1] + (b[1] - a[1]) * local + lane * (segment % 2 ? 0 : 18), angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  }
  if (mapId === 'desert') {
    const points = [[790, 275], [690, 440], [470, 420], [300, 335], [210, 180], [430, 115], [690, 155]];
    const t = fraction * points.length;
    const segment = Math.min(points.length - 1, Math.floor(t));
    const local = t - segment;
    const a = points[segment], b = points[(segment + 1) % points.length];
    return { x: a[0] + (b[0] - a[0]) * local + lane * 16, y: a[1] + (b[1] - a[1]) * local - lane * 9, angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  }
  if (mapId === 'forest') {
    const angle = fraction * Math.PI * 2 - Math.PI / 2;
    const rx = 340 + Math.sin(angle * 3) * 42 + lane * 18;
    const ry = 170 + Math.cos(angle * 2) * 35 + lane * 14;
    return { x: 480 + Math.cos(angle) * rx, y: 275 + Math.sin(angle) * ry, angle: angle + Math.PI / 2 };
  }
  const angle = fraction * Math.PI * 2 - Math.PI / 2;
  const radius = 310 + lane * 19;
  return { x: 480 + Math.cos(angle) * radius, y: 275 + Math.sin(angle) * radius * .58, angle: angle + Math.PI / 2 };
}
function drawCar(progress, lane, color, label, playerCar) {
  const carId = playerCar ? race.car.id : null;
  const route = pointOnRoute(progress, lane);
  const x = route.x, y = route.y;
  ctx.save(); ctx.translate(x, y); ctx.rotate(route.angle);
  if (playerCar && race.speed > 210) {
    ctx.globalAlpha = Math.min(.5, (race.speed - 210) / 450);
    ctx.strokeStyle = '#d7f3ff'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const offset = (i - 1.5) * 7;
      ctx.beginPath(); ctx.moveTo(offset, 13); ctx.lineTo(offset, 24 + i % 2 * 8); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#090c10a8'; ctx.beginPath(); ctx.ellipse(1, 4, 20, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = playerCar ? color : '#000'; ctx.shadowBlur = playerCar ? 13 : 4;
  ctx.fillStyle = '#111419';
  for (const side of [-1, 1]) for (const axle of [-1, 1]) {
    ctx.beginPath(); ctx.roundRect(side * 13 - 3, axle * 8 - 3, 7, 12, 2); ctx.fill();
    ctx.fillStyle = '#8b9098'; ctx.fillRect(side * 13 - 1, axle * 8, 3, 6);
    ctx.fillStyle = '#111419';
  }
  ctx.shadowBlur = 0;
  const paint = ctx.createLinearGradient(-14, -15, 14, 15);
  paint.addColorStop(0, '#ffffff'); paint.addColorStop(.18, color); paint.addColorStop(.72, color); paint.addColorStop(1, '#17191e');
  ctx.fillStyle = paint;
  ctx.beginPath(); ctx.moveTo(-8, -17); ctx.quadraticCurveTo(0, -20, 8, -17);
  ctx.lineTo(13, -7); ctx.lineTo(14, 8); ctx.quadraticCurveTo(12, 17, 0, 18);
  ctx.quadraticCurveTo(-12, 17, -14, 8); ctx.lineTo(-13, -7); ctx.closePath(); ctx.fill();
  if (carId === 'falcon' || carId === 'legend' || carId === 'racer') {
    ctx.fillStyle = '#20252b'; ctx.fillRect(-15, 13, 30, 4);
    ctx.fillStyle = '#d9e2e8'; ctx.fillRect(-12, 14, 24, 1);
  }
  if (carId === 'titan' || carId === 'vortex') {
    ctx.fillStyle = '#1a2023'; ctx.beginPath(); ctx.roundRect(-15, -3, 30, 12, 4); ctx.fill();
    ctx.fillStyle = color; ctx.fillRect(-13, -8, 26, 5);
  }
  if (carId === 'neon' || carId === 'phantom') {
    ctx.fillStyle = '#7fffee'; ctx.globalAlpha = .8; ctx.fillRect(-13, 4, 26, 2); ctx.globalAlpha = 1;
  }
  if (carId === 'thunder' || carId === 'comet') {
    ctx.fillStyle = '#11151a'; ctx.fillRect(-13, -14, 26, 3);
    ctx.fillStyle = '#fff6d5'; ctx.fillRect(-2, -18, 4, 7);
  }
  if (carId === 'hyper' || carId === 'cypher') {
    ctx.save();
    ctx.shadowColor = carId === 'hyper' ? '#bfffff' : '#34d7ff';
    ctx.shadowBlur = 18;
    ctx.fillStyle = carId === 'hyper' ? '#efffff' : '#9beaff';
    ctx.beginPath(); ctx.moveTo(-17, 10); ctx.lineTo(-7, 4); ctx.lineTo(7, 4); ctx.lineTo(17, 10); ctx.lineTo(12, 16); ctx.lineTo(-12, 16); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = '#ffffff88'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#15232c';
  ctx.beginPath(); ctx.moveTo(-7, -12); ctx.lineTo(7, -12); ctx.lineTo(9, -4); ctx.lineTo(-9, -4); ctx.closePath(); ctx.fill();
  const glass = ctx.createLinearGradient(0, -11, 0, 1);
  glass.addColorStop(0, '#d7f5ff'); glass.addColorStop(1, '#41738c');
  ctx.fillStyle = glass; ctx.beginPath(); ctx.moveTo(-7, -11); ctx.lineTo(7, -11); ctx.lineTo(8, -5); ctx.lineTo(-8, -5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#26313a'; ctx.beginPath(); ctx.roundRect(-8, -2, 16, 9, 3); ctx.fill();
  ctx.fillStyle = '#ffffff55'; ctx.fillRect(-10, 0, 20, 1);
  ctx.fillStyle = '#fff4bd'; ctx.shadowColor = '#fff0a0'; ctx.shadowBlur = 7;
  ctx.beginPath(); ctx.roundRect(-11, -16, 5, 3, 1); ctx.roundRect(6, -16, 5, 3, 1); ctx.fill();
  ctx.shadowBlur = 0; ctx.fillStyle = '#ff534e';
  ctx.beginPath(); ctx.roundRect(-10, 12, 5, 3, 1); ctx.roundRect(5, 12, 5, 3, 1); ctx.fill();
  ctx.fillStyle = '#11151a'; ctx.fillRect(-9, 16, 18, 2);
  ctx.restore();
  ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center';
  const nameWidth = Math.min(115, ctx.measureText(label).width + 16);
  ctx.fillStyle = '#11151cdd'; ctx.beginPath(); ctx.roundRect(x - nameWidth / 2, y - 33, nameWidth, 16, 8); ctx.fill();
  ctx.fillStyle = playerCar ? '#e5ffac' : '#f2f4f7'; ctx.fillText(label, x, y - 22);
}
function draw() {
  const { cx, cy } = drawTrack();
  if (!race) return;
  // Open-world single-player has no bot list; only draw opponents when present.
  if (race.mode === 'online' || race.mode === 'openworld-online') {
    (race.opponents || []).forEach(player => {
      const opponentCar = carById(player.carId || 'starter');
      drawCar(player.progress || 0, player.lane || 0, opponentCar.color, player.name || 'Do‘st', false);
    });
  } else if (race.mode === 'bots') {
    (race.bots || []).forEach(bot => drawCar(bot.progress, bot.lane, ['#56d8ff', '#e3b2ff', '#ffcf52'][Number(String(bot.id).slice(-1))] || '#56d8ff', bot.name, false));
  }
  drawCar(race.progress, race.lane, race.car.color, state.name, true);
  const hud = ctx.createLinearGradient(22, 20, 230, 102);
  hud.addColorStop(0, '#131821ed'); hud.addColorStop(1, '#29313be8');
  ctx.fillStyle = hud; ctx.beginPath(); ctx.roundRect(21, 19, 214, 82, 15); ctx.fill();
  ctx.strokeStyle = '#ffffff28'; ctx.lineWidth = 1; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#a9b5b7'; ctx.font = 'bold 10px system-ui'; ctx.fillText('AYLANA', 38, 40);
  ctx.fillStyle = '#f7f7f2'; ctx.font = 'bold 27px system-ui'; ctx.fillText(`${Math.min(3, Math.floor(race.progress) + 1)}`, 38, 72);
  ctx.fillStyle = '#929da4'; ctx.font = 'bold 14px system-ui'; ctx.fillText('/ 3', 57, 72);
  ctx.fillStyle = '#a9b5b7'; ctx.font = 'bold 10px system-ui'; ctx.fillText(`TEZLIK  /  MAX ${state.unlimitedSpeed ? '∞' : race.car.speed}`, 111, 40);
  ctx.fillStyle = '#d5ff84'; ctx.font = 'bold 23px system-ui'; ctx.fillText(state.unlimitedSpeed ? '∞' : `${Math.round(race.speed)}`, 111, 69);
  ctx.fillStyle = '#d2d6d4'; ctx.font = '11px system-ui'; ctx.fillText(state.unlimitedSpeed ? 'c • yorug‘lik' : 'km/soat', 158, 69);
  ctx.fillStyle = '#435049'; ctx.beginPath(); ctx.roundRect(38, 83, 179, 6, 3); ctx.fill();
  const speedFill = Math.max(0, Math.min(1, race.speed / race.car.speed));
  const speedBar = ctx.createLinearGradient(38, 0, 217, 0);
  speedBar.addColorStop(0, '#83cf58'); speedBar.addColorStop(1, '#d5ff84');
  ctx.fillStyle = speedBar; ctx.beginPath(); ctx.roundRect(38, 83, 179 * speedFill, 6, 3); ctx.fill();
  if (race.mode === 'online' && !race.started) {
    ctx.fillStyle = '#11131ddd'; ctx.beginPath(); ctx.roundRect(cx - 200, cy - 40, 400, 80, 14); ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 20px system-ui'; ctx.fillText(`Do‘st kutilyapti · Kod: ${race.code}`, cx, cy + 7);
  }
}
function finishRace(winnerId) {
  if (!race || race.winnerProcessed) return;
  race.winner = winnerId;
  race.winnerProcessed = true;
  const won = race.mode === 'bots' ? winnerId === 'me' : winnerId === race.playerId;
  if (won) { if (!state.unlimitedCoins) state.coins += 10000; save(); }
  if (race.mode === 'bots') race.bots.forEach(bot => { bot.progress = Math.min(3, bot.progress); });
  const winnerName = race.mode === 'bots' ? (winnerId === 'me' ? state.name : race.bots.find(bot => bot.id === winnerId)?.name || 'Raqib') : race.players.find(player => player.id === winnerId)?.name || state.name;
  $('#raceStatus').textContent = winnerName === state.name ? 'Sen g‘olib bo‘lding! +10 000 tanga' : `${winnerName} g‘olib bo‘ldi.`;
  showResult(winnerName === state.name);
}
function showResult(won) {
  setTimeout(() => {
    if (!race) return;
    const result = document.createElement('div');
    result.className = 'overlay open';
    result.innerHTML = `<section class="dialog result"><div class="trophy">${won ? '🏆' : '🏁'}</div><h2>${won ? 'G‘alaba!' : 'Poyga tugadi'}</h2><p>${won ? 'Hisobingga 10 000 tanga qo‘shildi.' : 'Keyingi poygada omad!'}</p><div class="btn-row" style="justify-content:center"><button class="btn lime" id="resultHome">Menyuga qaytish</button></div></section>`;
    document.body.appendChild(result);
    $('#resultHome').addEventListener('click', () => { result.remove(); endRace(); });
  }, 450);
}
function endRace() {
  if (!race) return;
  if (race.loop) cancelAnimationFrame(race.loop);
  clearInterval(race.poll);
  const old = race;
  race = null; lastFrame = 0;
  $('#raceOverlay').classList.remove('open');
  if (old.mode === 'online' && !old.winnerProcessed) {
    api('/api/rooms/state', { code: old.code, playerId: old.playerId }).catch(() => {});
  }
}
document.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', () => {
  const action = button.dataset.action;
  if (action === 'garage' || action === 'shop') showCars(action);
  else if (action === 'online') showMapPicker('online');
  else if (action === 'bots') showMapPicker('bots');
  else if (action === 'openworld') showOpenWorld();
  else if (action === 'play') showMapPicker('choose');
  else if (action === 'settings') showSettings();
  else if (action === 'tuning') showTuning();
}));
$('#profileButton').addEventListener('click', showSettings);
$('#raceClose').addEventListener('click', endRace);
overlay.addEventListener('click', event => { if (event.target === overlay) closePanel(); });
window.addEventListener('keydown', event => {
  if (!race) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(key)) event.preventDefault();
  race.keys.add(key);
});
window.addEventListener('keyup', event => { if (race) race.keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key); });
document.querySelectorAll('[data-control]').forEach(button => {
  const control = button.dataset.control;
  button.addEventListener('pointerdown', event => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    if (race) race.touch.add(control);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(name => button.addEventListener(name, () => {
    if (race) race.touch.delete(control);
  }));
});
window.addEventListener('blur', () => {
  if (race) { race.keys.clear(); race.touch.clear(); }
});
$('#secretAdmin').addEventListener('click', () => {
  if (!state.adminUnlocked) {
    const code = window.prompt('Maxfiy kodni kiriting');
    if (code !== '1113') {
      if (code !== null) window.alert('Kod noto‘g‘ri');
      return;
    }
    state.adminUnlocked = true;
    save();
  }
  $('#adminPanel').classList.add('open');
});
$('#adminClose').addEventListener('click', () => $('#adminPanel').classList.remove('open'));
$('#adminCoins').addEventListener('click', () => {
  state.unlimitedCoins = !state.unlimitedCoins;
  if (state.unlimitedCoins) {
    state.coins = UNLIMITED_COIN_THRESHOLD;
    showUnlimitedCoinToast();
  }
  save();
  $('#adminCoins').textContent = state.unlimitedCoins ? 'Pul: cheksiz ✓' : 'Pul: cheksiz';
});
$('#adminSpeed').addEventListener('click', () => {
  state.unlimitedSpeed = !state.unlimitedSpeed;
  save();
  $('#adminSpeed').textContent = state.unlimitedSpeed ? 'Tezlik: ∞ ✓' : 'Tezlik: ∞';
});
$('#adminAllCars').addEventListener('click', () => {
  state.owned = cars.map(car => car.id);
  save();
  window.alert('Barcha mashinalar garajga qo‘shildi');
});
$('#adminCustomSpeed').value = String(state.customSpeed);
$('#adminCustomSpeed').addEventListener('change', event => {
  state.customSpeed = Math.max(0, Math.min(1000, Number(event.target.value) || 0));
  event.target.value = String(state.customSpeed);
  state.unlimitedSpeed = false;
  save();
});
$('#adminStop').addEventListener('click', () => {
  const botId = $('#adminStopBot').value;
  if (!race || race.mode !== 'bots') {
    window.alert('Avval botlarga qarshi poygani boshlang');
    return;
  }
  const bot = race.bots.find(item => item.id === botId);
  if (bot) { bot.speed = 0; bot.stopped = true; }
  $('#adminStop').textContent = 'To‘xtadi ✓';
  setTimeout(() => { $('#adminStop').textContent = 'To‘xtatish'; }, 1200);
});
save();

// Shared room links: the friend opens the same deployed game URL and joins by room code.
window.addEventListener('load', () => {
  const roomCode = new URLSearchParams(location.search).get('room');
  if (roomCode) setTimeout(() => joinRoom(roomCode), 700);
});

// Public bridge used by the optional Three.js renderer.
window.__turboGame = () => ({ race, state, cars, carById });
