// 泡泡單字大作戰 — 國中英文單字遊戲（p5.js Web Editor 版）
// 使用方式：把這個檔案的內容完整貼到 p5.js Editor 的 sketch.js，保留預設 index.html 即可。
// 新增的單字與學習進度會存在使用者的瀏覽器 localStorage 裡。

const SEED = [
  ["because","因為","be + cause：有原因，所以「因為」"],
  ["important","重要的","import（進口）+ ant（螞蟻）：進口的螞蟻很重要"],
  ["different","不同的","diff- 像「不一樣」的開頭，different 就是不同的"],
  ["usually","通常","usual 是平常的，usually 就是通常"],
  ["exercise","運動；練習","ex- 出去動一動，就是運動"],
  ["healthy","健康的","health 健康 + y，healthy 健康的"],
  ["remember","記得","re- 再一次 + member 成員：再想起成員，就是記得"],
  ["question","問題","quest 是探索，question 是提出問題"],
  ["answer","答案","an- + swer，聽到問題後給出答案"],
  ["library","圖書館","lib- 像書，library 是放書的地方"],
  ["science","科學","sci- 想到實驗室，science 是科學"],
  ["history","歷史","his + story：他的故事，就是歷史"],
  ["geography","地理","geo 是地球，geography 是研究地球的地理"],
  ["language","語言","lang- 像舌頭，語言用舌頭說"],
  ["practice","練習","prac- 一直做，practice 就是練習"],
  ["finish","完成","fin 是結束，finish 就是完成"],
  ["arrive","到達","a + rrive，終於抵達目的地"],
  ["decide","決定","de- + cide，切下去做決定"],
  ["prepare","準備","pre- 事先 + pare，先準備好"],
  ["invite","邀請","in- 進來 + vite，請人進來就是邀請"],
  ["visit","拜訪","vis- 看，去看朋友就是拜訪"],
  ["travel","旅行","trav- 走很遠，就是旅行"],
  ["weather","天氣","wea- 想到外面，天氣在外面變化"],
  ["season","季節","sea + son，海邊的兒子也分四季"],
  ["vegetable","蔬菜","vege- 植物，vegetable 是蔬菜"],
  ["delicious","美味的","de- + licious，吃了想再吃就是美味"],
  ["expensive","昂貴的","ex- + pensive，花很多錢就是昂貴"],
  ["popular","受歡迎的","pop- 人群，大家都喜歡就是受歡迎"],
  ["famous","有名的","fam- 名聲，有名聲就是有名的"],
  ["careful","小心的","care 小心 + ful，充滿小心"],
  ["quiet","安靜的","qui- 輕輕的，quiet 是安靜的"],
  ["strong","強壯的","str- 用力，strong 是強壯的"],
  ["weak","虛弱的","weak 唸起來軟軟的，就是虛弱"],
  ["brave","勇敢的","brave 的 b 像挺起胸膛，勇敢向前"],
  ["clever","聰明的","clever 的 c 像腦袋轉彎，聰明"],
  ["honest","誠實的","honest 不說謊，誠實最重要"],
  ["polite","有禮貌的","po- 輕聲說請和謝謝，就是有禮貌"],
  ["future","未來","fu- 往前看，future 是未來"],
  ["dream","夢想；夢","dream 是睡覺的夢，也是心中的夢想"],
  ["success","成功","suc- + cess，一步一步走向成功"]
];

let words = [];
let screen = "home"; // home | bubble | flash | spell | bank | progress
let panel, listDiv, msgDiv;
let inEn, inZh, inLesson, inTip, inBulk, inBackup;
let stats = { correct: 0, attempts: 0, games: 0, lastPlayed: "", wrong: [] };
let scope = "全部單字"; // 全部單字 | 待加強 | 課別名稱
let storageOk = true, lastSavedAt = "";

// bubble game
let deck = [], roundNo = 0, score = 0, hearts = 3, combo = 0;
let current = null, bubbles = [], particles = [];
let feedback = "", feedbackUntil = 0, pendingNext = false, gameOver = false;

// flash
let flashDeck = [], flashIdx = 0, flipped = false;

// spell
let spellWord = null, tiles = [], picked = [], spellMsg = "", spellScore = 0, spellCount = 0, showHint = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont("sans-serif");
  loadWords();
  buildPanel();
}

function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function loadWords() {
  try {
    const raw = localStorage.getItem("bubbleWordsV1");
    if (raw) words = JSON.parse(raw);
    const rawStats = localStorage.getItem("bubbleStatsV1");
    if (rawStats) stats = Object.assign(stats, JSON.parse(rawStats));
    scope = localStorage.getItem("bubbleScopeV1") || "全部單字";
  } catch (e) { storageOk = false; }
  if (!words.length) {
    words = SEED.map(s => ({ en: s[0], zh: s[1], tip: s[2], lesson: "範例單字", box: 0 }));
    saveWords();
  }
}
function saveWords() {
  // 每次新增單字或作答後都自動儲存：單字、熟練度、統計與練習範圍
  try {
    localStorage.setItem("bubbleWordsV1", JSON.stringify(words));
    localStorage.setItem("bubbleStatsV1", JSON.stringify(stats));
    localStorage.setItem("bubbleScopeV1", scope);
    storageOk = true;
    const d = new Date();
    lastSavedAt = nf(d.getHours(), 2) + ":" + nf(d.getMinutes(), 2) + ":" + nf(d.getSeconds(), 2);
  } catch (e) { storageOk = false; }
}
function recordAnswer(word, ok) {
  stats.attempts++;
  if (ok) stats.correct++;
  else if (!stats.wrong.includes(word.en)) stats.wrong = [word.en, ...stats.wrong].slice(0, 12);
  if (ok) stats.wrong = stats.wrong.filter(en => en !== word.en);
  const d = new Date();
  stats.lastPlayed = d.getFullYear() + "/" + (d.getMonth() + 1) + "/" + d.getDate();
  saveWords();
}
function scopePool() {
  if (scope === "待加強") return words.filter(w => w.box < 3);
  if (scope !== "全部單字") {
    const pool = words.filter(w => (w.lesson || "我的單字") === scope);
    if (pool.length) return pool;
  }
  return words;
}
function scopeOptions() {
  const lessons = [...new Set(words.map(w => w.lesson || "我的單字"))];
  return ["全部單字", "待加強", ...lessons];
}
function speak(text) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US"; u.rate = 0.85;
    speechSynthesis.speak(u);
  } catch (e) {}
}
function pickDeck(n) {
  let pool = scopePool();
  if (!pool.length) pool = words;
  return [...pool].sort((a, b) => (a.box + Math.random() * 2) - (b.box + Math.random() * 2)).slice(0, min(n, pool.length));
}
function distractors(word, n) {
  return shuffle(words.filter(w => w.en !== word.en)).slice(0, n);
}

// ---------- DOM panel for word bank ----------
function buildPanel() {
  panel = createDiv("");
  panel.style("position", "fixed"); panel.style("left", "50%");
  panel.style("transform", "translateX(-50%)"); panel.style("bottom", "10px");
  panel.style("width", "min(94vw, 580px)"); panel.style("max-height", "72vh");
  panel.style("overflow", "auto"); panel.style("background", "rgba(255,255,255,0.97)");
  panel.style("border-radius", "16px"); panel.style("padding", "14px");
  panel.style("box-shadow", "0 8px 30px rgba(0,0,0,0.25)");
  panel.style("font-family", "sans-serif"); panel.style("display", "none");
  panel.style("box-sizing", "border-box"); panel.style("z-index", "10");

  const title = createDiv("<b>新增課本單字</b>"); title.parent(panel);
  inEn = makeInput("英文單字，例如 elephant");
  inZh = makeInput("中文意思，例如 大象");
  inLesson = makeInput("課別（可留空），例如 Lesson 3");
  inTip = makeInput("記憶口訣（可留空）");
  const addBtn = makeButton("＋ 加入單字", addWord);
  const bulkTitle = createDiv("<b style='display:block;margin-top:12px'>一次匯入整課</b>每行一個：英文,中文,課別,口訣");
  bulkTitle.parent(panel);
  inBulk = createElement("textarea");
  inBulk.attribute("placeholder", "apple,蘋果,Lesson 1,紅紅的蘋果\nbanana,香蕉,Lesson 1,彎彎的香蕉");
  inBulk.parent(panel); styleField(inBulk); inBulk.style("height", "84px");
  const importBtn = makeButton("匯入整課單字", importBulk);
  const resetBtn = makeButton("還原範例單字", () => {
    if (confirm("確定要還原成範例單字嗎？新增的單字和進度會被清除。")) {
      localStorage.removeItem("bubbleWordsV1"); localStorage.removeItem("bubbleStatsV1");
      words = []; stats = { correct: 0, attempts: 0, games: 0, lastPlayed: "", wrong: [] };
      loadWords(); refreshList(); setMsg("已還原範例單字");
    }
  });
  const backupTitle = createDiv("<b style='display:block;margin-top:12px'>備份／換裝置</b>把備份碼複製起來，在另一台裝置貼上匯入，單字和進度就會跟著走。");
  backupTitle.parent(panel);
  inBackup = createElement("textarea");
  inBackup.attribute("placeholder", "備份碼會出現在這裡；匯入時把備份碼貼到這裡");
  inBackup.parent(panel); styleField(inBackup); inBackup.style("height", "64px");
  makeButton("產生備份碼", () => {
    inBackup.value(JSON.stringify({ words, stats, scope }));
    inBackup.elt.select();
    setMsg("備份碼已產生，請複製保存");
  });
  makeButton("匯入備份碼", () => {
    try {
      const data = JSON.parse(inBackup.value());
      if (!Array.isArray(data.words) || !data.words.length) throw new Error("bad");
      words = data.words; stats = Object.assign(stats, data.stats || {});
      scope = data.scope || "全部單字"; saveWords(); refreshList();
      setMsg("匯入成功：共 " + words.length + " 個單字，進度已還原");
    } catch (e) { setMsg("備份碼格式不對，請確認有完整貼上"); }
  });
  msgDiv = createDiv(""); msgDiv.parent(panel);
  msgDiv.style("color", "#0a7a42"); msgDiv.style("margin", "8px 0"); msgDiv.style("font-weight", "bold");
  listDiv = createDiv(""); listDiv.parent(panel);
  refreshList();
}
function makeInput(ph) {
  const i = createInput(""); i.attribute("placeholder", ph); i.parent(panel); styleField(i); return i;
}
function styleField(el) {
  el.style("display", "block"); el.style("width", "100%"); el.style("box-sizing", "border-box");
  el.style("margin", "6px 0"); el.style("padding", "10px"); el.style("font-size", "16px");
  el.style("border", "1px solid #bbb"); el.style("border-radius", "10px");
}
function makeButton(label, fn) {
  const b = createButton(label); b.parent(panel);
  b.style("margin", "6px 6px 6px 0"); b.style("padding", "10px 16px");
  b.style("font-size", "16px"); b.style("border", "none"); b.style("border-radius", "999px");
  b.style("background", "#ff8fab"); b.style("color", "white"); b.style("cursor", "pointer");
  b.mousePressed(fn); return b;
}
function setMsg(t) { if (msgDiv) msgDiv.html(t); }
function addWord() {
  const en = inEn.value().trim().toLowerCase(), zh = inZh.value().trim();
  if (!en || !zh) { setMsg("請填英文和中文喔"); return; }
  if (words.some(w => w.en === en)) { setMsg(en + " 已經在單字庫裡了"); return; }
  words.push({ en, zh, lesson: inLesson.value().trim() || "我的單字", tip: inTip.value().trim(), box: 0 });
  saveWords(); inEn.value(""); inZh.value(""); inTip.value("");
  setMsg("已加入 " + en + "（共 " + words.length + " 個單字）"); refreshList();
}
function importBulk() {
  const lines = inBulk.value().split("\n").map(s => s.trim()).filter(Boolean);
  let added = 0;
  for (const rowText of lines) {
    let parts = rowText.split(/[,，\t]/).map(s => s.trim());
    if (parts.length < 2) { const sp = rowText.split(/\s+/); parts = [sp[0], sp.slice(1).join(" ")]; }
    const en = (parts[0] || "").toLowerCase(), zh = parts[1] || "";
    if (!en || !zh || words.some(w => w.en === en)) continue;
    words.push({ en, zh, lesson: parts[2] || "我的單字", tip: parts[3] || "", box: 0 }); added++;
  }
  saveWords(); inBulk.value("");
  setMsg("匯入完成，新增 " + added + " 個單字（共 " + words.length + " 個）"); refreshList();
}
function refreshList() {
  if (!listDiv) return;
  listDiv.html("");
  const head = createDiv("<b>單字庫（" + words.length + " 個）</b>"); head.parent(listDiv);
  words.slice().reverse().forEach(w => {
    const row = createDiv("");
    row.parent(listDiv);
    row.style("display", "flex"); row.style("justify-content", "space-between");
    row.style("align-items", "center"); row.style("padding", "6px 2px");
    row.style("border-bottom", "1px solid #eee"); row.style("font-size", "15px");
    const label = createSpan(w.en + "　" + w.zh + "　<span style='color:#888'>" + (w.lesson || "") + " · 熟練度 " + w.box + "/5</span>");
    label.parent(row);
    const del = createButton("刪除"); del.parent(row);
    del.style("border", "none"); del.style("border-radius", "999px");
    del.style("padding", "4px 10px"); del.style("cursor", "pointer");
    del.mousePressed(() => { words = words.filter(x => x.en !== w.en); saveWords(); refreshList(); });
  });
}

// ---------- drawing helpers ----------
function draw() {
  drawSky();
  if (panel) panel.style("display", screen === "bank" ? "block" : "none");
  if (screen === "home") drawHome();
  else if (screen === "bubble") drawBubble();
  else if (screen === "flash") drawFlash();
  else if (screen === "spell") drawSpell();
  else if (screen === "bank") drawBank();
  else if (screen === "progress") drawProgress();
  drawParticles();
}
function drawSky() {
  for (let y = 0; y < height; y += 4) {
    const t = y / max(height, 1);
    stroke(lerpColor(color(135, 206, 250), color(255, 240, 245), t));
    line(0, y, width, y);
  }
  noStroke(); fill(255, 255, 255, 140);
  for (let i = 0; i < 6; i++) {
    const x = ((i * 263 + frameCount * 0.25) % (width + 240)) - 120;
    const y = 50 + (i % 3) * 70;
    ellipse(x, y, 110, 36); ellipse(x + 36, y - 14, 76, 34);
  }
}
function btn(x, y, w, h, label, col) {
  const hover = mouseX > x && mouseX < x + w && mouseY > y && mouseY < y + h;
  noStroke(); fill(0, 0, 0, 35); rect(x, y + 4, w, h, 18);
  fill(col); if (hover) fill(lerpColor(col, color(255), 0.18));
  rect(x, y, w, h, 18);
  fill(255); textAlign(CENTER, CENTER); textStyle(BOLD);
  textSize(min(24, w / max(label.length, 1) * 1.5)); text(label, x + w / 2, y + h / 2);
  textStyle(NORMAL);
  return hover;
}
function inRect(x, y, w, h) { return mouseX > x && mouseX < x + w && mouseY > y && mouseY < y + h; }
function backBtn() { btn(16, 14, 92, 42, "← 首頁", color(120, 130, 160)); }
function titleText(t, y, size) {
  fill(40, 60, 110); textAlign(CENTER, CENTER); textStyle(BOLD); textSize(size);
  text(t, width / 2, y); textStyle(NORMAL);
}

// ---------- home ----------
function homeLayout() {
  const w = min(width * 0.82, 430), x = width / 2 - w / 2, h = 54, gap = 11;
  const y0 = height * 0.40;
  return [0, 1, 2, 3, 4].map(i => ({ x, y: y0 + i * (h + gap), w, h }));
}
function scopeBtnRect() {
  const w = min(width * 0.82, 430);
  return { x: width / 2 - w / 2, y: height * 0.40 - 52, w, h: 40 };
}
function drawHome() {
  titleText("🫧 泡泡單字大作戰", height * 0.11, min(44, width / 11));
  fill(70, 90, 130); textAlign(CENTER, CENTER); textSize(17);
  const due = words.filter(w => w.box < 3).length;
  const mastered = words.filter(w => w.box >= 4).length;
  const pct = words.length ? round(mastered / words.length * 100) : 0;
  text("單字庫 " + words.length + " 個 · 已熟練 " + mastered + " 個 · 待加強 " + due + " 個",
    width / 2, height * 0.11 + 42);
  // 熟練度進度條
  const bw = min(width * 0.82, 430), bx = width / 2 - bw / 2, by = height * 0.11 + 62;
  noStroke(); fill(255, 255, 255, 190); rect(bx, by, bw, 18, 9);
  fill(80, 200, 140); if (pct > 0) rect(bx, by, bw * pct / 100, 18, 9);
  fill(50, 80, 110); textSize(13); text("熟練度 " + pct + "%", width / 2, by + 9);
  fill(100, 120, 150); textSize(13);
  text(storageOk
    ? "進度自動儲存在這台裝置" + (lastSavedAt ? " · 上次儲存 " + lastSavedAt : "")
    : "⚠️ 這台裝置無法儲存進度，請用單字庫的備份碼保存",
    width / 2, by + 34);
  const S = scopeBtnRect();
  btn(S.x, S.y, S.w, S.h, "練習範圍：" + scope + " ▸", color(140, 120, 220));
  const L = homeLayout();
  btn(L[0].x, L[0].y, L[0].w, L[0].h, "🫧 泡泡遊戲", color(255, 120, 160));
  btn(L[1].x, L[1].y, L[1].w, L[1].h, "🃏 閃卡記憶", color(90, 170, 255));
  btn(L[2].x, L[2].y, L[2].w, L[2].h, "🔤 拼字挑戰", color(90, 200, 150));
  btn(L[3].x, L[3].y, L[3].w, L[3].h, "📚 新增課本單字／單字庫", color(255, 170, 70));
  btn(L[4].x, L[4].y, L[4].w, L[4].h, "📈 學習進度", color(90, 190, 210));
}
function clickHome() {
  const S = scopeBtnRect();
  if (inRect(S.x, S.y, S.w, S.h)) {
    const opts = scopeOptions();
    scope = opts[(opts.indexOf(scope) + 1) % opts.length];
    saveWords(); return;
  }
  const L = homeLayout();
  if (inRect(L[0].x, L[0].y, L[0].w, L[0].h)) startBubble();
  else if (inRect(L[1].x, L[1].y, L[1].w, L[1].h)) startFlash();
  else if (inRect(L[2].x, L[2].y, L[2].w, L[2].h)) startSpell();
  else if (inRect(L[3].x, L[3].y, L[3].w, L[3].h)) { screen = "bank"; refreshList(); }
  else if (inRect(L[4].x, L[4].y, L[4].w, L[4].h)) screen = "progress";
}

// ---------- bubble game ----------
function startBubble() {
  screen = "bubble"; deck = pickDeck(10); roundNo = 0; score = 0; hearts = 3; combo = 0; gameOver = false;
  nextBubble();
}
function nextBubble() {
  if (roundNo >= deck.length || hearts <= 0) { if (!gameOver) { stats.games++; saveWords(); } gameOver = true; return; }
  current = deck[roundNo];
  const options = shuffle([current, ...distractors(current, 3)]);
  const cols = [0.26, 0.74], rows = [0.46, 0.74];
  bubbles = options.map((w, i) => ({
    word: w, x: width * cols[i % 2], y: height * rows[floor(i / 2)],
    r: constrain(34 + w.en.length * 7, 58, min(104, width * 0.21)),
    phase: random(TWO_PI), wrong: false, popped: false
  }));
  feedback = ""; pendingNext = false;
}
function drawBubble() {
  backBtn();
  fill(40, 60, 110); textAlign(RIGHT, CENTER); textSize(20); textStyle(BOLD);
  text("分數 " + score + "　" + "❤️".repeat(max(hearts, 0)), width - 18, 35);
  textAlign(LEFT, CENTER); text("第 " + min(roundNo + 1, deck.length) + " / " + deck.length + " 題", 122, 35);
  textStyle(NORMAL);
  if (gameOver) {
    titleText(hearts > 0 ? "🎉 完成挑戰！" : "💪 再接再厲！", height * 0.34, 40);
    fill(60, 80, 120); textAlign(CENTER, CENTER); textSize(24);
    text("總分 " + score, width / 2, height * 0.34 + 58);
    const w = min(width * 0.7, 340);
    btn(width / 2 - w / 2, height * 0.52, w, 60, "再玩一次", color(255, 120, 160));
    btn(width / 2 - w / 2, height * 0.52 + 76, w, 60, "回首頁", color(120, 130, 160));
    return;
  }
  if (!current) return;
  titleText("「" + current.zh + "」的英文是？", height * 0.17, min(36, width / 14));
  fill(80, 100, 140); textAlign(CENTER, CENTER); textSize(16);
  text("點破正確的泡泡 · 連對加分", width / 2, height * 0.17 + 42);
  for (const b of bubbles) {
    if (b.popped) continue;
    const y = b.y + sin(frameCount * 0.03 + b.phase) * 10;
    b.cy = y;
    noStroke();
    fill(b.wrong ? color(255, 90, 90, 170) : color(255, 255, 255, 150));
    circle(b.x, y, b.r * 2);
    fill(255, 255, 255, 170); ellipse(b.x - b.r * 0.35, y - b.r * 0.4, b.r * 0.55, b.r * 0.3);
    stroke(120, 190, 255, 200); noFill(); strokeWeight(2); circle(b.x, y, b.r * 2); noStroke();
    fill(35, 60, 110); textAlign(CENTER, CENTER); textStyle(BOLD);
    textSize(constrain(b.r * 2.4 / max(b.word.en.length, 1), 17, 30));
    text(b.word.en, b.x, y); textStyle(NORMAL);
  }
  if (feedback) {
    fill(255, 255, 255, 235); rect(width / 2 - min(width * 0.44, 330), height * 0.855, min(width * 0.88, 660), 74, 16);
    fill(40, 90, 60); textAlign(CENTER, CENTER); textSize(19);
    text(feedback, width / 2 - min(width * 0.42, 315), height * 0.855 + 6, min(width * 0.84, 630), 64);
  }
  if (pendingNext && millis() > feedbackUntil) { roundNo++; nextBubble(); }
}
function clickBubble() {
  if (inRect(16, 14, 92, 42)) { screen = "home"; return; }
  if (gameOver) {
    const w = min(width * 0.7, 340);
    if (inRect(width / 2 - w / 2, height * 0.52, w, 60)) startBubble();
    else if (inRect(width / 2 - w / 2, height * 0.52 + 76, w, 60)) screen = "home";
    return;
  }
  if (pendingNext) return;
  for (const b of bubbles) {
    if (b.popped || b.wrong) continue;
    if (dist(mouseX, mouseY, b.x, b.cy || b.y) < b.r) {
      if (b.word.en === current.en) {
        b.popped = true; combo++; score += 100 + (combo - 1) * 20;
        current.box = min(5, current.box + 1); recordAnswer(current, true); speak(current.en);
        burst(b.x, b.cy || b.y);
        feedback = "✅ " + current.en + " " + current.zh + (current.tip ? "｜" + current.tip : "");
        feedbackUntil = millis() + 1800; pendingNext = true;
      } else {
        b.wrong = true; hearts--; combo = 0;
        current.box = max(0, current.box - 1); recordAnswer(current, false);
        feedback = "❌ 不是 " + b.word.en + "（" + b.word.zh + "），再想想！";
        feedbackUntil = millis() + 1400;
        if (hearts <= 0) { pendingNext = true; feedbackUntil = millis() + 1400; }
      }
      return;
    }
  }
}
function burst(x, y) {
  for (let i = 0; i < 26; i++) particles.push({
    x, y, vx: random(-3.4, 3.4), vy: random(-3.4, 1.5), life: 42,
    col: color(random([255, 120, 90]), random([140, 200, 255]), random([160, 220, 255]))
  });
}
function drawParticles() {
  particles = particles.filter(p => p.life > 0);
  for (const p of particles) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.life--;
    noStroke(); fill(red(p.col), green(p.col), blue(p.col), p.life * 6);
    circle(p.x, p.y, 9);
  }
}

// ---------- flashcards ----------
function startFlash() { screen = "flash"; flashDeck = pickDeck(20); flashIdx = 0; flipped = false; }
function drawFlash() {
  backBtn();
  const w = flashDeck[flashIdx % max(flashDeck.length, 1)];
  if (!w) return;
  titleText("閃卡記憶 " + (flashIdx + 1) + " / " + flashDeck.length, 92, 26);
  const cw = min(width * 0.84, 520), ch = min(height * 0.42, 320);
  const x = width / 2 - cw / 2, y = height * 0.24;
  noStroke(); fill(0, 0, 0, 30); rect(x, y + 6, cw, ch, 24);
  fill(255); rect(x, y, cw, ch, 24);
  textAlign(CENTER, CENTER);
  if (!flipped) {
    fill(35, 60, 110); textStyle(BOLD); textSize(min(54, cw / max(w.en.length, 1) * 1.4));
    text(w.en, width / 2, y + ch * 0.42); textStyle(NORMAL);
    fill(130); textSize(17); text("先想想中文意思，點卡片翻面", width / 2, y + ch * 0.72);
  } else {
    fill(35, 60, 110); textStyle(BOLD); textSize(44); text(w.zh, width / 2, y + ch * 0.3);
    textSize(28); text(w.en, width / 2, y + ch * 0.52); textStyle(NORMAL);
    fill(90, 110, 150); textSize(17);
    text(w.tip || "", x + 24, y + ch * 0.64, cw - 48, ch * 0.3);
  }
  const bw = min(width * 0.38, 220), by = y + ch + 26;
  btn(width / 2 - bw - 10, by, bw, 58, "還不熟", color(255, 150, 90));
  btn(width / 2 + 10, by, bw, 58, "記住了 ✓", color(80, 200, 140));
  btn(width / 2 - 70, by + 74, 140, 46, "🔊 發音", color(90, 170, 255));
}
function clickFlash() {
  if (inRect(16, 14, 92, 42)) { screen = "home"; return; }
  const w = flashDeck[flashIdx % max(flashDeck.length, 1)]; if (!w) return;
  const cw = min(width * 0.84, 520), ch = min(height * 0.42, 320);
  const x = width / 2 - cw / 2, y = height * 0.24;
  const bw = min(width * 0.38, 220), by = y + ch + 26;
  if (inRect(width / 2 - 70, by + 74, 140, 46)) { speak(w.en); return; }
  if (inRect(width / 2 - bw - 10, by, bw, 58)) { w.box = max(0, w.box - 1); recordAnswer(w, false); nextFlash(); }
  else if (inRect(width / 2 + 10, by, bw, 58)) { w.box = min(5, w.box + 1); recordAnswer(w, true); nextFlash(); }
  else if (inRect(x, y, cw, ch)) { flipped = !flipped; if (flipped) speak(w.en); }
}
function nextFlash() {
  flashIdx++; flipped = false;
  if (flashIdx >= flashDeck.length) { flashDeck = pickDeck(20); flashIdx = 0; }
}

// ---------- spelling ----------
function startSpell() { screen = "spell"; spellScore = 0; spellCount = 0; nextSpell(); }
function nextSpell() {
  spellWord = pickDeck(1)[0]; picked = []; spellMsg = ""; showHint = false;
  tiles = shuffle(spellWord.en.split("").map(ch => ({ ch, used: false })));
}
function tileLayout() {
  const size = min(56, (width * 0.9) / max(tiles.length, 1) - 8);
  const total = tiles.length * (size + 8) - 8;
  return tiles.map((t, i) => ({ x: width / 2 - total / 2 + i * (size + 8), y: height * 0.56, s: size }));
}
function drawSpell() {
  backBtn();
  titleText("拼字挑戰", 92, 30);
  fill(60, 80, 120); textAlign(CENTER, CENTER); textSize(18);
  text("答對 " + spellScore + " / " + spellCount, width / 2, 128);
  titleText("「" + spellWord.zh + "」", height * 0.24, 40);
  const answer = picked.map(i => tiles[i].ch).join("");
  const slots = spellWord.en.split("").map((_, i) => answer[i] || "_").join(" ");
  fill(35, 60, 110); textStyle(BOLD); textSize(min(44, width / max(spellWord.en.length, 1) * 0.9));
  text(slots, width / 2, height * 0.38); textStyle(NORMAL);
  if (showHint) {
    fill(90, 110, 150); textSize(17);
    text("提示：" + (spellWord.tip || ("第一個字母是 " + spellWord.en[0])),
      width / 2 - min(width * 0.42, 320), height * 0.44, min(width * 0.84, 640), 54);
  }
  const L = tileLayout();
  tiles.forEach((t, i) => {
    const { x, y, s } = L[i];
    noStroke(); fill(t.used ? color(200) : color(255));
    rect(x, y, s, s, 12);
    fill(t.used ? 150 : 35, t.used ? 150 : 60, t.used ? 150 : 110);
    textAlign(CENTER, CENTER); textStyle(BOLD); textSize(s * 0.52);
    text(t.ch, x + s / 2, y + s / 2); textStyle(NORMAL);
  });
  if (spellMsg) {
    fill(40, 90, 60); textAlign(CENTER, CENTER); textSize(20);
    text(spellMsg, width / 2, height * 0.56 + 92);
  }
  const bw = min(width * 0.27, 170), by = height * 0.78;
  btn(width / 2 - bw * 1.5 - 16, by, bw, 54, "⌫ 退格", color(150, 160, 190));
  btn(width / 2 - bw / 2, by, bw, 54, "💡 提示", color(255, 180, 80));
  btn(width / 2 + bw / 2 + 16, by, bw, 54, spellMsg.startsWith("✅") ? "下一題 →" : "檢查", color(80, 200, 140));
}
function clickSpell() {
  if (inRect(16, 14, 92, 42)) { screen = "home"; return; }
  const L = tileLayout();
  for (let i = 0; i < tiles.length; i++) {
    const { x, y, s } = L[i];
    if (!tiles[i].used && inRect(x, y, s, s)) {
      if (picked.length < spellWord.en.length) { tiles[i].used = true; picked.push(i); spellMsg = ""; }
      return;
    }
  }
  const bw = min(width * 0.27, 170), by = height * 0.78;
  if (inRect(width / 2 - bw * 1.5 - 16, by, bw, 54)) {
    const i = picked.pop(); if (i !== undefined) tiles[i].used = false;
  } else if (inRect(width / 2 - bw / 2, by, bw, 54)) {
    showHint = true; speak(spellWord.en);
  } else if (inRect(width / 2 + bw / 2 + 16, by, bw, 54)) {
    if (spellMsg.startsWith("✅")) { nextSpell(); return; }
    const answer = picked.map(i => tiles[i].ch).join("");
    spellCount++;
    if (answer === spellWord.en) {
      spellScore++; spellWord.box = min(5, spellWord.box + 1); recordAnswer(spellWord, true); speak(spellWord.en);
      spellMsg = "✅ 答對了！ " + spellWord.en + " " + spellWord.zh;
      burst(width / 2, height * 0.4);
    } else {
      spellWord.box = max(0, spellWord.box - 1); recordAnswer(spellWord, false);
      spellMsg = "❌ 再試一次，正確拼法先不要偷看喔";
      tiles.forEach(t => t.used = false); picked = [];
    }
  }
}

// ---------- progress ----------
function drawProgress() {
  backBtn();
  titleText("📈 學習進度", 92, 34);
  const mastered = words.filter(w => w.box >= 4).length;
  const learning = words.filter(w => w.box >= 1 && w.box < 4).length;
  const fresh = words.filter(w => w.box === 0).length;
  const pct = words.length ? round(mastered / words.length * 100) : 0;
  const acc = stats.attempts ? round(stats.correct / stats.attempts * 100) : 0;
  const cw = min(width * 0.9, 560), x = width / 2 - cw / 2;
  let y = 140;
  noStroke(); fill(255, 255, 255, 235); rect(x, y, cw, 196, 20);
  fill(50, 80, 110); textAlign(LEFT, TOP); textSize(19);
  const lines = [
    "熟練度：" + pct + "%（已熟練 " + mastered + " / " + words.length + " 個）",
    "學習中：" + learning + " 個 · 還沒練過：" + fresh + " 個",
    "總作答：" + stats.attempts + " 題 · 答對率：" + acc + "%",
    "完成泡泡遊戲：" + stats.games + " 次",
    "最近練習：" + (stats.lastPlayed || "還沒開始"),
    storageOk ? "儲存狀態：✅ 自動儲存在這台裝置" + (lastSavedAt ? "（" + lastSavedAt + "）" : "")
              : "儲存狀態：⚠️ 這台裝置無法儲存，請用備份碼"
  ];
  lines.forEach((t, i) => text(t, x + 24, y + 18 + i * 29));
  y += 216;
  // 各課別進度
  const lessons = [...new Set(words.map(w => w.lesson || "我的單字"))];
  fill(40, 60, 110); textStyle(BOLD); textSize(20); text("各課別進度", x + 4, y); textStyle(NORMAL);
  y += 34;
  lessons.slice(0, 6).forEach(lesson => {
    const pool = words.filter(w => (w.lesson || "我的單字") === lesson);
    const done = pool.filter(w => w.box >= 4).length;
    const p = pool.length ? done / pool.length : 0;
    fill(60, 80, 120); textSize(16); textAlign(LEFT, CENTER);
    text(lesson + "  " + done + "/" + pool.length, x + 4, y + 9);
    noStroke(); fill(255, 255, 255, 200); rect(x + cw * 0.42, y, cw * 0.56, 18, 9);
    fill(80, 200, 140); if (p > 0) rect(x + cw * 0.42, y, cw * 0.56 * p, 18, 9);
    y += 30;
  });
  y += 10;
  fill(40, 60, 110); textStyle(BOLD); textSize(20); textAlign(LEFT, TOP);
  text("最近答錯、要加強的單字", x + 4, y); textStyle(NORMAL);
  fill(200, 80, 80); textSize(18);
  text(stats.wrong.length ? stats.wrong.join("、") : "目前沒有，太棒了！",
    x + 4, y + 32, cw - 8, 70);
}

// ---------- bank ----------
function drawBank() {
  backBtn();
  titleText("📚 單字庫", 92, 32);
  fill(70, 90, 130); textAlign(CENTER, CENTER); textSize(17);
  text("把課本單字加進來，遊戲就會用這些單字出題", width / 2, 132);
}

function mousePressed() {
  if (screen === "home") clickHome();
  else if (screen === "bubble") clickBubble();
  else if (screen === "flash") clickFlash();
  else if (screen === "spell") clickSpell();
  else if ((screen === "bank" || screen === "progress") && inRect(16, 14, 92, 42)) screen = "home";
}
