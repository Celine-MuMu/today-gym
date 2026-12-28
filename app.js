// 畫面。規則在 logic.js，課表和器材在 data.js。
const KEY = 'todayGym';
const track = document.getElementById('track'), dock = document.getElementById('dock'), corner = document.getElementById('corner');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MODES = { gym: '健身房', run: '慢跑', dance: '跳舞', aerobic: '有氧日', rest: '休息' };
const AEROBIC = {
  慢跑: '跑到還能說話的速度就好。腳踝不舒服就換飛輪。',
  飛輪: '對腳踝最輕鬆，阻力不用太重。',
  橢圓機: '腳掌踩穩，背打直。',
  划船機: '用腿推，不要只用手拉。腿後側會緊就換一種。',
};
// 背景照片（Unsplash，可免費使用）。換照片改這裡就好
const PHOTOS = [
  '1554629947-334ff61d85dc', // 粉色雪山
  '1514241516423-6c0a5e031aa2', // 晨霧山谷
  '1489589947464-ac72e1abd198', // 海浪
  '1600340053706-32d1278206ef', // 陽光森林
  '1594329852649-012d9528deda', // 秋天湖邊
].map(id => `https://images.unsplash.com/photo-${id}?w=900&q=70&fm=jpg&fit=crop`);
const bg = document.querySelector('.bg');
bg.innerHTML = PHOTOS.map(p => `<i style="background-image:url('${p}')"></i>`).join('');
const icon = (d, c = '') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const LEFT = icon('M15 5l-7 7 7 7'), RIGHT = icon('M9 5l7 7-7 7'), PLUS = icon('M12 5v14M5 12h14'), MINUS = icon('M5 12h14');
const TICK = icon('M5 12.5l4.5 4.5L19 7.5', 'tick');

const todayKey = () => Logic.dateKey(new Date());
let state = load();
let draft = {};          // 還沒按圓圈的數字
let pages = [], at = 0;
let intro = 'greet';     // greet 早安｜title 今天的部位｜change 換狀況
let timer = 0;
let view = 'train', trainAt = 0; // train 訓練｜food 吃什麼

function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return Logic.newState(todayKey());
  try { return JSON.parse(raw); } catch {
    localStorage.setItem(KEY + '-broken', raw); // 壞掉也留一份，不直接蓋掉
    return Logic.newState(todayKey());
  }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { alert('沒有存成功，手機的瀏覽器可能沒有空間或在私密模式。'); }
}

const workout = () => Logic.current(state);
const peek = slot => state.today.entries[workout()]?.[slot.id] || { equip: null, sets: [], pain: false };
const entry = slot => ((state.today.entries[workout()] ||= {})[slot.id] ||= { equip: null, sets: [], pain: false });
const weighted = ex => EX[ex].type === 'kg' || EX[ex].type === 'assist';
const setText = x => EX[x.e].type === 'sec' ? `${x.reps} 秒`
  : `${x.kg != null ? `${EX[x.e].type === 'assist' ? '輔助 ' : ''}${x.kg} kg × ` : ''}${x.reps} 下`;

function draftFor(ex, sets) {
  if (!draft[ex]) {
    const prev = [...sets].reverse().find(x => x.e === ex) || Logic.history(state, ex)[0]?.sets[0];
    draft[ex] = { kg: prev?.kg ?? '', reps: prev?.reps ?? (EX[ex].type === 'sec' ? 30 : 10) };
  }
  return draft[ex];
}

// ---------- 今天有哪些頁 ----------
function buildPages() {
  const t = state.today;
  if (view === 'food') return foodPages();
  if (t.finished) return [{ type: 'finished' }];
  if (t.mode === 'rest') return [{ type: 'intro' }];
  if (t.mode === 'aerobic') return [{ type: 'intro' }, { type: 'wear' }, t.pick
    ? { type: 'check', id: 'aerobic', big: [t.pick], sub: '30–40 分鐘', note: AEROBIC[t.pick], ends: true, swap: true }
    : { type: 'aerobic' }];
  if (t.mode !== 'gym') return [{ type: 'intro' }, { type: 'check', id: t.mode, ...(t.mode === 'run'
    ? { big: ['慢跑'], sub: '20–30 分鐘', note: '跑到還能說話的速度就好。腳踝不舒服就改騎飛輪。' }
    : { big: ['跳舞'], sub: '跳舞就是今天的運動', note: '不用再去健身房。' }), ends: true }];
  return [
    { type: 'intro' },
    { type: 'check', id: 'eat', big: ['先吃', '一點'], sub: '鮮奶茶，少糖', note: '想吃地瓜就吃小的一條，運動前 1 小時吃完。來不及就留到運動後。', label: '吃了' },
    { type: 'wear' },
    { type: 'check', id: 'warm', big: ['暖身'], sub: '5 分鐘', note: '飛輪或橢圓機，先不要慢跑。' },
    ...WORKOUTS[workout()].slots.map(slot => ({ type: 'slot', slot })),
    { type: 'check', id: 'ankle', big: ['腳踝'], sub: '3 分鐘', note: '單腳站，每邊 30 秒做 2 次。提踵 15 下做 2 次。' },
    ...(t.ball ? [] : [{ type: 'check', id: 'cardio', big: ['還有', '體力？'], sub: '15–20 分鐘', note: '輕鬆慢跑或飛輪，沒力就直接滑過去。' }]),
    { type: 'end' },
  ];
}

// 吃什麼：運動前、運動後、午餐、下午點心、晚餐
const recipeNow = () => {
  const [y, m, d] = state.today.date.split('-').map(Number);
  return RECIPES[(Math.floor(Date.UTC(y, m - 1, d) / 864e5) + (state.today.recipe || 0)) % RECIPES.length];
};
function foodPages() {
  const t = state.today, active = t.ball || t.mode === 'dance';
  const rice = active ? '今天活動多，飯吃滿一碗。' : '飯半碗到一碗。';
  const list = [
    { type: 'check', meal: 'before', id: 'eat', big: ['運動前'], sub: '鮮奶茶，少糖', note: '想吃地瓜就吃小的一條，運動前 1 小時吃完。', label: '吃了', stay: true },
    { type: 'check', meal: 'after', id: 'after', big: ['運動後'], sub: '1–2 顆水煮蛋', note: '早上沒吃的地瓜也可以現在吃。', label: '吃了', stay: true },
  ];
  if (t.lunch === 'cook') {
    const r = recipeNow();
    list.push({ type: 'recipe', meal: 'lunch', r, rice }, ...r.steps.map((text, i) => ({ type: 'step', text, n: i + 1, of: r.steps.length })),
      { type: 'check', id: 'lunch', big: ['開動'], sub: rice, note: '先吃肉和菜，再吃飯。', label: '吃了', stay: true });
  } else if (PLACES[t.lunch]) {
    const [sub, note] = PLACES[t.lunch];
    list.push({ type: 'check', meal: 'lunch', id: 'lunch', big: t.lunch === '跟朋友吃' ? ['跟朋友', '吃'] : t.lunch.length > 3 ? [t.lunch.slice(0, 2), t.lunch.slice(2)] : [t.lunch], sub, note: `${note}${t.lunch === '跟朋友吃' ? '' : rice}`, label: '吃了', stay: true, relunch: true });
  } else list.push({ type: t.lunch === 'out' ? 'places' : 'lunch', meal: 'lunch' });
  list.push({ type: 'check', meal: 'snack', id: 'snack', big: ['下午', '餓了'], sub: '無糖豆漿、香蕉或茶葉蛋，選一個', note: `${t.ball ? '打球前 1 小時吃香蕉最剛好。' : '餓了就吃，不用忍。'}不餓就滑過去。`, label: '吃了', stay: true });
  list.push({ type: 'check', meal: 'dinner', id: 'dinner', big: ['晚餐'], sub: '先夾肉、魚或豆腐，再夾菜', note: `${rice}吃到八分飽，想再吃就多夾菜。`, label: '吃了', stay: true });
  return list;
}
// 打開時先看現在該吃的那一餐
function mealNow() {
  const t = state.today, h = new Date().getHours();
  const meal = h >= 17 ? 'dinner' : h >= 14 ? 'snack' : h >= 12 ? 'lunch' : t.finished ? 'after' : h >= 11 ? 'lunch' : 'before';
  return foodPages().findIndex(p => p.meal === meal);
}
function foodHTML(p) {
  if (p.type === 'lunch') return `${huge(['午餐'])}<div class="list"><button data-act="lunch" data-id="cook">自己煮</button><button data-act="lunch" data-id="out">外食</button></div>`;
  if (p.type === 'places') return `${huge(['去哪吃'])}<div class="list left">${Object.keys(PLACES).map(k => `<button data-act="lunch" data-id="${k}">${k}</button>`).join('')}<button data-act="lunch" data-id="cook">自己煮</button></div>`;
  if (p.type === 'recipe') return `${huge(p.r.big)}<p class="sub">${p.r.min} 分鐘，蛋白質約 ${p.r.protein} g</p><p class="note">${p.r.need}。${p.r.need.includes('飯 1 碗') ? '' : p.rice}</p><div class="links"><button data-act="recipe">換一道</button><button data-act="lunch" data-id="out">改成外食</button></div>`;
  return `<p class="sub">第 ${p.n} 步，共 ${p.of} 步</p><p class="step">${p.text}</p>`;
}

const huge = (lines, cls = '') => `<h1 class="huge ${cls}" style="--l:${lines.length};--c:${Math.max(2, ...lines.map(x => x.length))}">${lines.map(x => `<span>${x}</span>`).join('')}</h1>`;

const isWeekend = () => { const [y, m, d] = state.today.date.split('-').map(Number); return [0, 6].includes(new Date(y, m - 1, d).getDay()); };
function introHTML() {
  const t = state.today, h = new Date().getHours();
  if (intro === 'greet') return `<button class="greet" data-act="open">${huge([h < 12 ? '早安' : h < 18 ? '午安' : '晚上好'])}<p class="sub">今天要${t.mode === 'gym' ? '練' : '做'}什麼？</p><p class="note">點一下</p></button>`;
  if (intro === 'change') return `<h2 class="sub">今天想做什麼？</h2><div class="list">${Object.entries(MODES).filter(([k]) => k !== 'aerobic' || isWeekend()).map(([k, v]) => `<button data-act="mode" data-id="${k}">${v}</button>`).join('')}</div>`;
  const gym = t.mode === 'gym', lines = gym ? WORKOUTS[workout()].big : [MODES[t.mode]];
  return `<div class="grow">${huge(lines)}</div>
    ${gym || t.mode === 'run' || t.mode === 'aerobic' ? `<p class="note grow two" id="rain">${rainText()}</p>` : ''}
    ${t.mode === 'rest' ? '<p class="sub grow two">課表會等你，下次去再繼續。</p>' : ''}
    <div class="opts grow two">${gym ? `<button class="pill" data-act="ball" role="switch" aria-checked="${t.ball}">${t.ball ? '下午打球，已避開臀腿' : '下午可能打球'}</button>` : ''}
    ${t.mode === 'rest' && isWeekend() ? '<button class="pill" data-act="mode" data-id="aerobic">想動一動</button>' : ''}
    <button class="pill" data-act="change">${gym ? '今天不去健身房' : '改做別的'}</button></div>`;
}

function numBox(ex, field, label, value, step) {
  return `<div class="num"><label for="${field}-${ex}">${label}</label>
    <input id="${field}-${ex}" type="text" inputmode="decimal" autocomplete="off" placeholder="–" data-ex="${ex}" data-field="${field}" value="${value}">
    <div><button data-act="step" data-ex="${ex}" data-field="${field}" data-by="${-step}" aria-label="${label}減少">${MINUS}</button><button data-act="step" data-ex="${ex}" data-field="${field}" data-by="${step}" aria-label="${label}增加">${PLUS}</button></div></div>`;
}

function slotHTML({ slot }) {
  const e = peek(slot), ex = e.equip;
  const head = huge([slot.name]);
  if (!ex) return `${head}<p class="sub">${slot.optional ? '有空再做。' : ''}${slot.careful ? '輕輕做，會痛就停。' : ''}哪個有空？</p>
    <div class="list">${slot.use.map(x => `<button data-act="equip" data-ex="${x}">${EX[x].name}</button>`).join('')}</div>`;
  const info = EX[ex], d = draftFor(ex, e.sets), last = Logic.history(state, ex)[0], adv = Logic.advice(state, slot, ex);
  const advice = adv === 'down' ? '上次會痛，這次減輕或換一種。' : adv === 'up' ? (info.type === 'assist' ? '上次都做滿了，減一點輔助。' : '上次都做滿了，加一點重量。') : '';
  return `${head}<p class="pick">${info.name}</p>
    <p class="note">${info.tip}</p>
    ${advice ? `<p class="note"><b>${advice}</b></p>` : last ? `<p class="note">上次 <b>${setText(last.sets[last.sets.length - 1])}</b></p>` : ''}
    <div class="nums">${weighted(ex) ? numBox(ex, 'kg', info.type === 'assist' ? '輔助 kg' : 'kg', d.kg, info.step) : ''}${numBox(ex, 'reps', info.type === 'sec' ? '秒' : '下', d.reps, info.type === 'sec' ? 5 : 1)}</div>
    <div class="links"><button data-act="swap">換一個</button>${e.sets.length ? '<button data-act="back">退一組</button>' : ''}${slot.careful && e.sets.length ? `<button data-act="pain" aria-pressed="${!!e.pain}">${e.pain ? '已記下會痛，點我取消' : '這個會痛'}</button>` : ''}</div>`;
}

function endHTML() {
  const left = pages.map((p, i) => [p, i]).filter(([p]) => p.type === 'slot' && !p.slot.optional && peek(p.slot).sets.length < p.slot.sets);
  return left.length
    ? `${huge(['還差'])}<div class="list left">${left.map(([p, i]) => `<button data-act="jump" data-i="${i}">${p.slot.name}　${peek(p.slot).sets.length}/${p.slot.sets}</button>`).join('')}</div><p class="note">不做了也可以直接收工。</p>`
    : `${huge(['都', '做完了'])}<p class="sub">按下面的圓圈收工。</p>`;
}

function pageHTML(p) {
  if (p.type === 'intro') return introHTML();
  if (['lunch', 'places', 'recipe', 'step'].includes(p.type)) return foodHTML(p);
  if (p.type === 'wear') return wearHTML();
  if (p.type === 'slot') return slotHTML(p);
  if (p.type === 'aerobic') return `${huge(['哪個', '有空？'])}<div class="list left">${Object.keys(AEROBIC).map(k => `<button data-act="pick" data-id="${k}">${k}</button>`).join('')}</div>`;
  if (p.type === 'end') return endHTML();
  if (p.type === 'finished') {
    const f = state.today.finished;
    return `<div class="grow">${huge(['做得', '好'])}</div>${f.workout ? '<p class="sub grow two">回家吃 1–2 顆水煮蛋。</p><p class="note grow two">早上沒吃的地瓜也可以現在吃。</p>' : '<p class="sub grow two">今天這樣就夠了。</p>'}
      <div class="links"><button data-act="undo">按錯了，回去</button></div>`;
  }
  return `${huge(p.big)}<p class="sub">${p.sub}</p><p class="note">${p.note}</p>${state.today.checks[p.id] ? '<div class="links"><button data-act="uncheck">取消完成</button></div>' : ''}${p.relunch ? '<div class="links"><button data-act="lunch" data-id="">換別的</button></div>' : ''}${p.swap ? '<div class="links"><button data-act="pick" data-id="">換一個</button></div>' : ''}`;
}

// ---------- 天氣（Open-Meteo，免費、不用 key）----------
const PLACE = { latitude: 24.80, longitude: 120.97 }; // 新竹市
const WKEY = 'todayGymWeather', HALF_HOUR = 30 * 60 * 1000;
let weather = null, weatherState = 'loading'; // loading｜ok｜fail
async function getWeather() {
  try { weather = JSON.parse(localStorage.getItem(WKEY)); } catch { weather = null; }
  if (weather?.day !== todayKey()) weather = null;
  if (weather && Date.now() - weather.at < HALF_HOUR) { weatherState = 'ok'; return drawWeather(); }
  try {
    const q = new URLSearchParams({ ...PLACE, current: 'temperature_2m,apparent_temperature,precipitation,wind_speed_10m', hourly: 'precipitation_probability', timezone: 'Asia/Taipei', forecast_days: 1 });
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error(res.status);
    const { current: c, hourly: h } = await res.json();
    weather = { day: todayKey(), at: Date.now(), temp: c.temperature_2m, feels: c.apparent_temperature, rain: c.precipitation, wind: c.wind_speed_10m, pop: Math.max(...h.precipitation_probability.slice(13, 19)) };
    localStorage.setItem(WKEY, JSON.stringify(weather));
    weatherState = 'ok';
  } catch { weatherState = weather ? 'ok' : 'fail'; } // 沒網路就用今天稍早抓到的
  drawWeather();
}
const rainText = () => !weather ? '' : weather.rain > 0 ? '外面正在下雨。' : `下午降雨機率 ${weather.pop}%${weather.pop >= 50 ? '，可能打不成球' : ''}。`;
function wearHTML() {
  if (!weather) return weatherState === 'loading' ? `${huge(['看看', '天氣'])}<p class="sub">正在抓…</p>`
    : `${huge(['帶件', '外套'])}<p class="sub">抓不到天氣，先帶著比較保險。</p><div class="links"><button data-act="weather">再試一次</button></div>`;
  const w = Logic.wear(weather);
  return `${huge(w.big)}<p class="sub">現在 ${Math.round(weather.temp)} 度，體感 ${Math.round(weather.feels)} 度</p><p class="note">${w.note}</p>`;
}
function drawWeather() {
  const i = pages.findIndex(p => p.type === 'wear');
  if (i >= 0) drawPage(i);
  const r = document.getElementById('rain');
  if (r) r.textContent = rainText();
}

// ---------- 下方的圓圈 ----------
function ring(done, total, label) {
  const full = done >= total, R = 56, C = 2 * Math.PI * R, gap = total > 1 ? 7 : 0, len = C / total - gap;
  const arcs = Array.from({ length: total }, (_, i) => `<circle class="${i < done ? 'on' : ''}" cx="62" cy="62" r="${R}" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-i * (len + gap)}"/>`).join('');
  return `<button class="ring ${full ? 'full' : ''}" data-act="ring" aria-label="${full ? '已完成，到下一頁' : `${label}，已完成 ${done}，共 ${total}`}"><svg viewBox="0 0 124 124" aria-hidden="true">${arcs}</svg>
    ${full ? TICK : `<div>${total > 1 ? `<b>${done}/${total}</b>` : ''}<span>${label}</span></div>`}</button>`;
}

function drawDock() {
  const greet = view === 'train' && pages[at].type === 'intro' && intro === 'greet';
  corner.innerHTML = greet ? '' : `<button class="pill" data-act="${view === 'food' ? 'train' : 'food'}">${view === 'food' ? '回到訓練' : '吃什麼'}</button>`;
  const p = pages[at], hide = p.type === 'finished' || (p.type === 'intro' && (intro !== 'title' || pages.length === 1));
  if (hide) { dock.innerHTML = ''; return; }
  let mid = '<span></span>';
  if (p.type === 'check') mid = ring(state.today.checks[p.id] ? 1 : 0, 1, p.label || '做完了');
  if (p.type === 'end') mid = ring(0, 1, '收工');
  if (p.type === 'slot') { const e = peek(p.slot); mid = e.equip ? ring(e.sets.length, p.slot.sets, '做完一組') : '<span class="hint">都有人就先滑過去</span>'; }
  dock.innerHTML = `<button class="arrow" data-act="prev" aria-label="上一頁" ${at === 0 ? 'style="visibility:hidden"' : ''}>${LEFT}</button>${mid}<button class="arrow" data-act="next" aria-label="下一頁" ${at === pages.length - 1 ? 'style="visibility:hidden"' : ''}>${RIGHT}</button>`;
}

// ---------- 畫頁面 ----------
const drawPage = i => { track.children[i].firstElementChild.innerHTML = pageHTML(pages[i]); };
function drawAll(to = 0) {
  clearTimeout(timer);
  pages = buildPages();
  at = Math.min(to, pages.length - 1);
  track.innerHTML = pages.map(() => '<section class="page"><div class="in"></div></section>').join('');
  pages.forEach((_, i) => drawPage(i));
  track.scrollTo({ left: at * track.clientWidth, behavior: 'instant' });
  arrive();
}
function arrive() {
  [...track.children].forEach((el, i) => { el.inert = i !== at; });
  if (pages[at].type === 'end') drawPage(at);
  paint(at);
  drawDock();
}
function go(i) {
  clearTimeout(timer);
  if (i < 0 || i >= pages.length) return;
  track.scrollTo({ left: i * track.clientWidth, behavior: calm ? 'instant' : 'smooth' });
}
track.addEventListener('scroll', () => {
  const i = Math.max(0, Math.min(pages.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
  if (i !== at) { clearTimeout(timer); at = i; arrive(); }
}, { passive: true });
addEventListener('resize', () => track.scrollTo({ left: at * track.clientWidth, behavior: 'instant' }));

let color = 0;
function paint(i) {
  color = i;
  [...bg.children].forEach((el, k) => el.classList.toggle('on', k === i % PHOTOS.length));
}
// 開場和收工頁會自己一直換照片
if (!calm) setInterval(() => { if (!document.hidden && ['intro', 'finished'].includes(pages[at].type)) paint(color + 1); }, 5000);

// ---------- 按鈕 ----------
const number = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) && n >= 0 ? Math.min(n, 999) : 0; };
const refresh = () => { drawPage(at); drawDock(); };
const nextSoon = () => { const from = at; timer = setTimeout(() => { if (at === from) go(from + 1); }, 900); };

function pressRing(p) {
  if (p.type === 'end') {
    const none = !Object.values(state.today.entries[workout()] || {}).some(e => e.sets.length);
    if (none && !confirm('還沒記任何一組，仍要算完成嗎？')) return;
    Logic.finish(state); drawAll(); return;
  }
  if (p.type === 'check') {
    if (state.today.checks[p.id]) return go(at + 1);
    state.today.checks[p.id] = true;
    if (p.ends) { Logic.finish(state); drawAll(); return; }
    refresh(); if (!p.stay) nextSoon(); return;
  }
  const e = entry(p.slot);
  if (e.sets.length >= p.slot.sets) return go(at + 1);
  const ex = e.equip, d = draftFor(ex, e.sets), set = { e: ex, reps: Math.max(1, Math.round(number(d.reps))) };
  if (weighted(ex) && String(d.kg).trim() !== '') set.kg = number(d.kg);
  e.sets.push(set);
  refresh();
  if (e.sets.length >= p.slot.sets) nextSoon();
}

const actions = {
  open: () => {
    const show = () => { intro = 'title'; refresh(); };
    if (calm) return show();
    track.querySelector('.greet').classList.add('go');
    paint(color + 1);
    setTimeout(show, 430);
  },
  change: () => { intro = 'change'; refresh(); },
  mode: b => { state.today.mode = b.id; intro = 'title'; drawAll(); },
  food: () => { trainAt = at; view = 'food'; drawAll(mealNow()); },
  train: () => { view = 'train'; if (intro === 'greet') intro = 'title'; drawAll(trainAt); },
  lunch: b => { state.today.lunch = b.id || null; drawAll(foodPages().findIndex(p => p.meal === 'lunch')); },
  recipe: () => { state.today.recipe = (state.today.recipe || 0) + 1; drawAll(at); },
  pick: b => { state.today.pick = b.id || null; drawAll(at); },
  ball: () => { state.today.ball = !state.today.ball; drawAll(); },
  prev: () => go(at - 1),
  next: () => go(at + 1),
  jump: b => go(Number(b.i)),
  ring: (b, p) => pressRing(p),
  equip: (b, p) => { entry(p.slot).equip = b.ex; refresh(); },
  swap: (b, p) => { entry(p.slot).equip = null; refresh(); },
  back: (b, p) => { clearTimeout(timer); entry(p.slot).sets.pop(); refresh(); },
  pain: (b, p) => { const e = entry(p.slot); e.pain = !e.pain; refresh(); },
  weather: () => { weatherState = 'loading'; drawWeather(); getWeather(); },
  uncheck: (b, p) => { clearTimeout(timer); state.today.checks[p.id] = false; refresh(); },
  step: b => {
    const d = draft[b.ex], min = b.field === 'reps' ? 1 : 0;
    d[b.field] = Math.max(min, Math.round((number(d[b.field]) + Number(b.by)) * 100) / 100);
    document.getElementById(`${b.field}-${b.ex}`).value = d[b.field];
  },
  undo: () => {
    const type = state.today.finished.type;
    Logic.undoFinish(state);
    delete state.today.checks[type];
    intro = 'title'; pages = buildPages(); drawAll(pages.length - 1);
  },
};
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act]');
  if (!b || checkDay()) return; // 剛好跨日，先換成新的一天
  actions[b.dataset.act](b.dataset, pages[at]);
  save();
});
track.addEventListener('input', ev => {
  const { ex, field } = ev.target.dataset;
  if (ex) draft[ex][field] = ev.target.value;
});
track.addEventListener('focusin', ev => { if (ev.target.matches('input')) ev.target.select(); });

function checkDay() {
  if (!Logic.rollover(state, todayKey())) return false;
  draft = {}; intro = 'greet'; view = 'train';
  save(); drawAll();
  return true;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkDay(); getWeather(); } });
addEventListener('pageshow', checkDay);

// 練到一半重開：直接回到第一個還沒做完的地方
function start() {
  const t = state.today, begun = ['warm', 'ankle', 'cardio'].some(k => t.checks[k]) || Object.values(t.entries).some(w => Object.values(w).some(e => e.sets.length));
  if (!begun || t.finished || t.mode !== 'gym') return drawAll();
  intro = 'title'; pages = buildPages();
  const i = pages.findIndex(p => p.type === 'slot' ? !p.slot.optional && peek(p.slot).sets.length < p.slot.sets : p.id === 'warm' && !t.checks.warm && !Object.keys(t.entries).length);
  drawAll(i < 0 ? pages.length - 1 : i);
}
if (!checkDay()) { save(); start(); }
getWeather();
