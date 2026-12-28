// 規則：輪到哪一天、完成、跨日、加重建議。這裡不碰畫面。
(function (root) {
  const D = typeof module !== 'undefined' ? require('./data.js') : { EX, WORKOUTS, WEEK };
  const TOP_REPS = 12;

  const dateKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const newToday = key => {
    const [y, m, d] = key.split('-').map(Number);
    return { date: key, mode: D.WEEK[new Date(y, m - 1, d).getDay()], ball: false, entries: {}, checks: {}, finished: null };
  };
  const newState = key => ({ v: 1, queue: Object.keys(D.WORKOUTS), log: [], today: newToday(key) });

  // 打球日跳過臀腿，臀腿仍留在最前面，下次再做
  const current = s => (s.today.ball && s.queue.find(w => !D.WORKOUTS[w].legs)) || s.queue[0];

  const setsOf = (s, w, slotId) => s.today.entries[w]?.[slotId]?.sets || [];

  function record(s, w, complete) {
    const e = s.today.entries[w] || {};
    const sets = [], pain = [];
    for (const id in e) {
      e[id].sets.forEach(x => sets.push({ s: id, ...x }));
      if (e[id].pain) pain.push(id);
    }
    if (complete || sets.length) s.log.push({ date: s.today.date, type: 'gym', workout: w, complete, sets, pain, cardio: complete && !!s.today.checks.cardio });
  }

  function finish(s) {
    const t = s.today, undo = { queue: [...s.queue], logLength: s.log.length };
    const w = t.mode === 'gym' ? current(s) : null;
    for (const k in t.entries) if (k !== w) record(s, k, false);
    if (w) {
      record(s, w, true);
      s.queue = [...s.queue.filter(x => x !== w), w];
    } else if (t.mode !== 'rest') {
      s.log.push({ date: t.date, type: t.mode, complete: true, ...(t.mode === 'aerobic' && { pick: t.pick }) });
    }
    t.finished = { type: t.mode, workout: w, undo };
  }

  function undoFinish(s) {
    const u = s.today.finished?.undo;
    if (!u) return;
    s.queue = u.queue;
    s.log.length = u.logLength;
    s.today.finished = null;
  }

  function rollover(s, key) {
    if (s.today.date === key) return false;
    if (!s.today.finished) {
      const w = current(s), slots = D.WORKOUTS[w].slots.filter(x => !x.optional);
      const did = slots.filter(x => setsOf(s, w, x.id).length).length;
      if (s.today.mode === 'gym' && did * 2 >= slots.length) finish(s);
      else for (const k in s.today.entries) record(s, k, false);
    }
    s.today = newToday(key);
    return true;
  }

  // 某個動作過去的紀錄，新的在前
  function history(s, ex) {
    const out = [];
    for (let i = s.log.length - 1; i >= 0; i--) {
      const l = s.log[i];
      if (l.type !== 'gym' || l.date === s.today.date) continue;
      const sets = l.sets.filter(x => x.e === ex);
      if (sets.length) out.push({ date: l.date, sets, pain: l.pain.includes(sets[0].s) });
    }
    return out;
  }

  // 回傳 up / down / null
  function advice(s, slot, ex) {
    const type = D.EX[ex].type, h = history(s, ex);
    if (!h.length) return null;
    if (slot.careful && h[0].pain) return 'down';
    if (type !== 'kg' && type !== 'assist') return null;
    const top = h[0].sets.length >= Math.min(3, slot.sets) && h[0].sets.every(x => x.reps >= TOP_REPS);
    if (!top) return null;
    if (slot.careful && (!h[1] || h[1].pain)) return null;
    return 'up';
  }

  // 看體感溫度決定穿什麼。w：{ temp, feels, rain 現在雨量, wind, pop 下午最高降雨機率 }
  function wear(w) {
    const big = w.feels < 14 ? ['長褲', '厚外套'] : w.feels < 19 ? ['長褲', '外套'] : w.feels < 24 ? ['短褲', '薄外套'] : ['短褲', '短袖'];
    const notes = [];
    if (w.feels < 24) notes.push('裡面穿短袖，到了再脫外套。');
    if (w.rain > 0) notes.push('外面在下雨，帶傘。');
    else if (w.pop >= 50) notes.push('下午可能下雨，帶傘。');
    if (w.wind >= 30) notes.push('今天風大，外套拉起來。');
    if (w.feels >= 30) notes.push('很熱，多帶水。');
    return { big, note: notes.join('') };
  }

  const api = { wear, dateKey, newState, current, setsOf, finish, undoFinish, rollover, history, advice };
  if (typeof module !== 'undefined') module.exports = api; else root.Logic = api;
})(this);
