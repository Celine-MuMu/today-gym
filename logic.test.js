// 執行：node logic.test.js
const a = require('assert'), L = require('./logic.js');
const put = (s, w, id, e, reps, n = 3, pain = false) => {
  (s.today.entries[w] ||= {})[id] = { equip: e, pain, sets: Array.from({ length: n }, () => ({ e, kg: 10, reps })) };
};
let s = L.newState('2026-12-28');                       // 星期一
a.equal(s.today.mode, 'gym'); a.equal(L.current(s), 'A');
L.finish(s); a.deepEqual(s.queue, ['B', 'C', 'D', 'A']);
L.undoFinish(s); a.deepEqual(s.queue, ['A', 'B', 'C', 'D']); a.equal(s.log.length, 0);
L.finish(s);
L.rollover(s, '2026-12-29'); a.equal(s.today.mode, 'dance');
L.finish(s); a.equal(s.queue[0], 'B');                  // 跳舞不前進
L.rollover(s, '2026-12-30'); s.today.ball = true;
a.equal(L.current(s), 'C'); L.finish(s);                // 打球日換上半身
a.deepEqual(s.queue, ['B', 'D', 'A', 'C']);             // 臀腿留到下次
L.rollover(s, '2026-12-31'); L.rollover(s, '2027-01-04');
a.equal(L.current(s), 'B');                             // 沒去就順延
put(s, 'B', 'ham', 'legCurl', 12);
L.rollover(s, '2027-01-06'); a.equal(L.current(s), 'B'); // 只做一點，不前進但有紀錄
const ham = { id: 'ham', sets: 3, careful: true };
a.equal(L.history(s, 'legCurl').length, 1);
a.equal(L.advice(s, ham, 'legCurl'), null);             // 腿後側要連兩次
put(s, 'B', 'ham', 'legCurl', 12); put(s, 'B', 'squat', 'goblet', 12); put(s, 'B', 'glute', 'bridge', 12);
L.rollover(s, '2027-01-07'); a.equal(L.current(s), 'D'); // 忘了按完成，過半就算
a.equal(L.advice(s, ham, 'legCurl'), 'up');
a.equal(L.advice(s, { sets: 4 }, 'goblet'), 'up');
s.queue = ['B', 'D', 'A', 'C'];
put(s, 'B', 'ham', 'legCurl', 12, 3, true); L.rollover(s, '2027-01-08');
a.equal(L.advice(s, ham, 'legCurl'), 'down');           // 會痛就減輕
const { EX, WORKOUTS } = require('./data.js');
for (const w of Object.values(WORKOUTS)) for (const x of w.slots) for (const e of x.use) a.ok(EX[e], e);
console.log('全部通過');

const day = { temp: 20, feels: 19.2, rain: 0, wind: 10, pop: 0 };
a.deepEqual(L.wear(day).big, ['短褲', '薄外套']);
a.deepEqual(L.wear({ ...day, feels: 12 }).big, ['長褲', '厚外套']);
a.deepEqual(L.wear({ ...day, feels: 18.9 }).big, ['長褲', '外套']);
a.deepEqual(L.wear({ ...day, feels: 31 }).big, ['短褲', '短袖']);
a.match(L.wear({ ...day, rain: 1, pop: 90 }).note, /外面在下雨/);
a.match(L.wear({ ...day, pop: 60 }).note, /下午可能下雨/);
console.log('穿著規則通過');

s = L.newState('2027-01-02');                           // 星期六
a.equal(s.today.mode, 'rest');
s.today.mode = 'aerobic'; s.today.pick = '飛輪'; L.finish(s);
a.equal(s.queue[0], 'A');                               // 有氧日不影響重訓順序
a.deepEqual(s.log[0], { date: '2027-01-02', type: 'aerobic', complete: true, pick: '飛輪' });
console.log('有氧日通過');
