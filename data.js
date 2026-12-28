// 課表和器材都在這裡。要增減器材，改 EX 和下面的 use 就好，不用動其他檔案。
// type：kg 記重量｜assist 輔助重量（越少越難）｜body 徒手｜sec 計時
const EX = {
  pulldown:   { name: '滑輪下拉機', type: 'kg', step: 2.5, tip: '手肘往口袋方向拉，胸口微抬' },
  assistPull: { name: '輔助引體向上機', type: 'assist', step: 2.5, tip: '數字是輔助重量，越少越難。拉到下巴過槓' },
  dbRow:      { name: '啞鈴划船', type: 'kg', step: 1, tip: '單手重量，每邊都做。背打平，手肘往後拉' },
  cableRow:   { name: '滑輪划船', type: 'kg', step: 2.5, tip: '肩胛先往後收，再拉手' },
  bbRow:      { name: '槓鈴划船', type: 'kg', step: 2.5, tip: '含槓重量。腿後側會緊就改選其他兩個' },
  facePull:   { name: '滑輪面拉', type: 'kg', step: 2.5, tip: '用繩索，拉向額頭，手肘打開' },
  rearFly:    { name: '啞鈴俯身飛鳥', type: 'kg', step: 1, tip: '單手重量。胸口靠在斜椅上比較穩' },
  dbCurl:     { name: '啞鈴彎舉', type: 'kg', step: 1, tip: '單手重量。手肘固定在身側' },
  cableCurl:  { name: '滑輪彎舉', type: 'kg', step: 2.5, tip: '手肘固定，慢慢放下' },

  rackSquat:  { name: '深蹲架深蹲', type: 'kg', step: 2.5, tip: '含槓重量。先把保護架調好' },
  smithSquat: { name: '史密斯深蹲', type: 'kg', step: 2.5, tip: '腳略往前站，膝蓋對腳尖' },
  goblet:     { name: '壺鈴高腳杯深蹲', type: 'kg', step: 2, tip: '壺鈴抱在胸前，腳掌踩滿' },
  bridge:     { name: '徒手臀橋', type: 'body', tip: '用屁股推，腳跟靠近臀部，腿後側比較不會緊' },
  dbBridge:   { name: '啞鈴臀橋', type: 'kg', step: 1, tip: '啞鈴放在髖部，頂端停 1 秒' },
  smithThrust:{ name: '史密斯臀推', type: 'kg', step: 2.5, tip: '上背靠椅子，槓下墊軟墊' },
  legCurl:    { name: '腿後勾機', type: 'kg', step: 2.5, tip: '從最輕的開始，放下時數 3 秒' },
  ballCurl:   { name: '抗力球腿後勾', type: 'body', tip: '幅度小一點沒關係，慢慢來' },
  abductor:   { name: '髖外展機', type: 'kg', step: 2.5, tip: '往外打開，回來時不要放掉' },
  cableAbd:   { name: '滑輪側抬腿', type: 'kg', step: 2.5, tip: '每邊都做，扶著架子' },
  sideRaise:  { name: '側躺抬腿', type: 'body', tip: '每邊都做，腳尖朝前' },
  legExt:     { name: '腿伸展機', type: 'kg', step: 2.5, tip: '頂端停 1 秒，慢慢放下' },
  adductor:   { name: '髖內收機', type: 'kg', step: 2.5, tip: '往內夾，張開幅度以不緊繃為準' },
  ballSqueeze:{ name: '抗力球夾球', type: 'sec', tip: '躺著用膝蓋夾球' },

  dbPress:    { name: '啞鈴臥推', type: 'kg', step: 1, tip: '單手重量。肩胛夾住椅面' },
  smithPress: { name: '史密斯臥推', type: 'kg', step: 2.5, tip: '把椅子搬進去，槓落在胸部中間' },
  bbPress:    { name: '槓鈴臥推', type: 'kg', step: 2.5, tip: '椅子搬進深蹲架，含槓重量，保護架先調好' },
  dbShoulder: { name: '啞鈴肩推', type: 'kg', step: 1, tip: '單手重量。椅背打直，不要拱腰' },
  smithShoulder:{ name: '史密斯肩推', type: 'kg', step: 2.5, tip: '槓從下巴前面經過' },
  dbLateral:  { name: '啞鈴側平舉', type: 'kg', step: 1, tip: '單手重量。抬到肩膀高度就好' },
  cableLateral:{ name: '滑輪側平舉', type: 'kg', step: 1, tip: '每邊都做，滑輪放最低' },
  pushdown:   { name: '滑輪下壓', type: 'kg', step: 2.5, tip: '手肘固定在身側' },
  dbOverhead: { name: '啞鈴過頭伸展', type: 'kg', step: 1, tip: '雙手握一顆，手肘朝前' },

  pallof:     { name: '滑輪 Pallof press', type: 'kg', step: 2.5, tip: '每邊都做。往前推時身體不要被拉轉' },
  deadbug:    { name: '死蟲式', type: 'body', tip: '下背貼地，手腳慢慢伸' },
  plank:      { name: '棒式', type: 'sec', tip: '屁股夾緊，不要塌腰' },
  situp:      { name: '下斜仰臥起坐椅', type: 'body', tip: '慢慢下去，不要用甩的' },
};

const WORKOUTS = {
  A: { name: '背 + 二頭', big: ['背', '二頭'], slots: [
    { id: 'pull',  name: '下拉', sets: 4, use: ['pulldown', 'assistPull'] },
    { id: 'row',   name: '划船', sets: 4, use: ['dbRow', 'cableRow', 'bbRow'] },
    { id: 'rear',  name: '後肩',   sets: 3, use: ['facePull', 'rearFly'] },
    { id: 'bi',    name: '二頭',   sets: 3, use: ['dbCurl', 'cableCurl'] },
  ]},
  B: { name: '臀腿', big: ['臀', '腿'], legs: true, slots: [
    { id: 'squat', name: '深蹲',   sets: 4, use: ['rackSquat', 'smithSquat', 'goblet'] },
    { id: 'glute', name: '臀推', sets: 3, use: ['bridge', 'dbBridge', 'smithThrust'] },
    { id: 'ham',   name: '腿後側', sets: 3, use: ['legCurl', 'ballCurl'], careful: true },
    { id: 'abd',   name: '臀外側', sets: 3, use: ['abductor', 'cableAbd', 'sideRaise'] },
    { id: 'quad',  name: '腿前側', sets: 2, use: ['legExt'] },
    { id: 'add',   name: '大腿內側', sets: 2, use: ['adductor', 'ballSqueeze'], optional: true },
  ]},
  C: { name: '胸 + 肩 + 三頭', big: ['胸', '肩', '三頭'], slots: [
    { id: 'chest', name: '胸推', sets: 4, use: ['dbPress', 'smithPress', 'bbPress'] },
    { id: 'press', name: '肩推', sets: 3, use: ['dbShoulder', 'smithShoulder'] },
    { id: 'side',  name: '側肩',   sets: 3, use: ['dbLateral', 'cableLateral'] },
    { id: 'tri',   name: '三頭',   sets: 3, use: ['pushdown', 'dbOverhead'] },
  ]},
  D: { name: '背 + 核心', big: ['背', '核心'], slots: [
    { id: 'row',   name: '划船', sets: 4, use: ['cableRow', 'dbRow', 'bbRow'] },
    { id: 'pull',  name: '下拉', sets: 3, use: ['assistPull', 'pulldown'] },
    { id: 'anti',  name: '核心穩定', sets: 3, use: ['pallof', 'deadbug'] },
    { id: 'core',  name: '核心',   sets: 3, use: ['plank', 'situp'] },
  ]},
};

// 星期幾的預設（0 = 星期日）
const WEEK = ['rest', 'gym', 'dance', 'gym', 'gym', 'gym', 'rest'];

if (typeof module !== 'undefined') module.exports = { EX, WORKOUTS, WEEK };
