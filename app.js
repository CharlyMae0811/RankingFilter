'use strict';

const W = 720, H = 1280;
const MAX_RANK = 10;
const LS_DATA = 'rf.datasets', LS_SET = 'rf.settings';
const TIER_COLORS = ['#ff7f7f', '#ffbf7f', '#ffdf7f', '#ffff7f', '#bfff7f', '#7fff7f', '#7fffff', '#7fbfff', '#bf7fff', '#ff7fdf'];
const BIN_COLORS = ['#5fe08a', '#ff6b7f'];
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

const $ = (s) => document.querySelector(s);

/* ---------- storage ---------- */

function load(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v == null ? fallback : v;
  } catch (e) {
    return fallback;
  }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage full or blocked */ }
}

const DEFAULT_DATASETS = [
  { id: 'd1', name: 'Pizza toppings', items: ['Pepperoni', 'Mushrooms', 'Pineapple', 'Olives', 'Onions', 'Ham', 'Extra cheese', 'Peppers', 'Tuna', 'Rocket', 'Sweetcorn', 'Anchovies'] },
  { id: 'd2', name: 'Fruits', items: ['Apple', 'Banana', 'Mango', 'Strawberry', 'Watermelon', 'Grapes', 'Pineapple', 'Orange', 'Kiwi', 'Cherry', 'Peach', 'Pear'] },
  { id: 'd3', name: 'Holiday activities', items: ['Beach day', 'Hiking', 'City sightseeing', 'Museum', 'Road trip', 'Camping', 'Skiing', 'Spa day', 'Theme park', 'Food tour'] },
];

let datasets = load(LS_DATA, null);
if (!Array.isArray(datasets)) datasets = DEFAULT_DATASETS;

const settings = Object.assign({
  mode: 'rank', datasetId: datasets[0] ? datasets[0].id : '',
  count: { rank: 5, binary: '', tier: '' },
  binA: 'Yes', binB: 'No', tiers: 'S, A, B, C, D, F', title: '',
}, load(LS_SET, {}));

function currentDataset() {
  return datasets.find((d) => d.id === settings.datasetId) || datasets[0] || null;
}

/* ---------- setup screen ---------- */

const el = {
  setup: $('#setup'), play: $('#play'), dataset: $('#dataset'), dsInfo: $('#dsInfo'),
  count: $('#count'), countLabel: $('#countLabel'), binaryOpts: $('#binaryOpts'), tierOpts: $('#tierOpts'),
  binA: $('#binA'), binB: $('#binB'), tiers: $('#tiers'), title: $('#title'),
  cv: $('#cv'), camNote: $('#camNote'), rec: $('#rec'), go: $('#go'), flip: $('#flip'),
  dsDialog: $('#dsDialog'), dsName: $('#dsName'), dsItems: $('#dsItems'), dsDelete: $('#dsDelete'),
  recDialog: $('#recDialog'), recVideo: $('#recVideo'), recSave: $('#recSave'), recShare: $('#recShare'),
};

function renderSetup() {
  document.querySelectorAll('input[name=mode]').forEach((r) => { r.checked = r.value === settings.mode; });

  el.dataset.textContent = '';
  for (const d of datasets) {
    const o = document.createElement('option');
    o.value = d.id;
    o.textContent = d.name + ' (' + d.items.length + ')';
    el.dataset.appendChild(o);
  }
  const ds = currentDataset();
  if (ds) { settings.datasetId = ds.id; el.dataset.value = ds.id; }
  $('#dsEdit').disabled = !ds;

  const n = ds ? ds.items.length : 0;
  const rank = settings.mode === 'rank';
  el.countLabel.textContent = rank
    ? 'Number of ranking fields (2 to ' + MAX_RANK + ')'
    : 'Number of items to go through (empty = all)';
  el.count.min = rank ? 2 : 1;
  el.count.max = rank ? Math.min(MAX_RANK, Math.max(2, n)) : Math.max(1, n);
  el.count.placeholder = rank ? '5' : 'all';
  el.count.value = settings.count[settings.mode];
  el.binaryOpts.hidden = settings.mode !== 'binary';
  el.tierOpts.hidden = settings.mode !== 'tier';
  el.binA.value = settings.binA;
  el.binB.value = settings.binB;
  el.tiers.value = settings.tiers;
  el.title.value = settings.title;
  el.title.placeholder = ds ? 'Ranking ' + ds.name.toLowerCase() : '';
  el.dsInfo.textContent = !ds ? 'Create a data set to begin.'
    : rank && n < 2 ? 'This data set needs at least 2 items for a rank list.'
    : 'Each round draws random items from this data set.';
}

function readSetup() {
  settings.count[settings.mode] = el.count.value.trim();
  settings.binA = el.binA.value.trim() || 'Yes';
  settings.binB = el.binB.value.trim() || 'No';
  settings.tiers = el.tiers.value;
  settings.title = el.title.value.trim();
  save(LS_SET, settings);
}

document.querySelectorAll('input[name=mode]').forEach((r) => r.addEventListener('change', () => {
  readSetup();
  settings.mode = r.value;
  save(LS_SET, settings);
  renderSetup();
}));
el.dataset.addEventListener('change', () => {
  readSetup();
  settings.datasetId = el.dataset.value;
  save(LS_SET, settings);
  renderSetup();
});

/* data set editor */

let editingId = null;
function openEditor(ds) {
  editingId = ds ? ds.id : null;
  $('#dsDialogTitle').textContent = ds ? 'Edit data set' : 'New data set';
  el.dsName.value = ds ? ds.name : '';
  el.dsItems.value = ds ? ds.items.join('\n') : '';
  el.dsDelete.hidden = !ds;
  el.dsDialog.showModal();
}
$('#dsNew').addEventListener('click', () => { readSetup(); openEditor(null); });
$('#dsEdit').addEventListener('click', () => { readSetup(); openEditor(currentDataset()); });
$('#dsCancel').addEventListener('click', () => el.dsDialog.close());
$('#dsSave').addEventListener('click', () => {
  const name = el.dsName.value.trim();
  const items = [...new Set(el.dsItems.value.split('\n').map((s) => s.trim()).filter(Boolean))];
  if (!name) { el.dsName.focus(); return; }
  if (!items.length) { el.dsItems.focus(); return; }
  if (editingId) {
    const ds = datasets.find((d) => d.id === editingId);
    ds.name = name;
    ds.items = items;
  } else {
    const ds = { id: 'd' + Date.now().toString(36), name, items };
    datasets.push(ds);
    settings.datasetId = ds.id;
  }
  save(LS_DATA, datasets);
  save(LS_SET, settings);
  el.dsDialog.close();
  renderSetup();
});
el.dsDelete.addEventListener('click', () => {
  const ds = datasets.find((d) => d.id === editingId);
  if (!ds || !confirm('Delete "' + ds.name + '"?')) return;
  datasets = datasets.filter((d) => d !== ds);
  settings.datasetId = datasets[0] ? datasets[0].id : '';
  save(LS_DATA, datasets);
  save(LS_SET, settings);
  el.dsDialog.close();
  renderSetup();
});

/* ---------- game ---------- */

let game = null;   // board for the current round
let config = null; // validated options the round was built from

function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildConfig() {
  const ds = currentDataset();
  if (!ds || !ds.items.length) return { error: 'Create a data set with some items first.' };
  const mode = settings.mode;
  const n = ds.items.length;
  const raw = parseInt(settings.count[mode], 10);
  let count, groups;
  if (mode === 'rank') {
    if (n < 2) return { error: 'A rank list needs a data set with at least 2 items.' };
    count = Math.max(2, Math.min(isNaN(raw) ? 5 : raw, MAX_RANK, n));
    groups = [];
  } else {
    count = Math.max(1, Math.min(isNaN(raw) ? n : raw, n));
    if (mode === 'binary') {
      groups = [settings.binA, settings.binB].map((label, i) => ({ label, color: BIN_COLORS[i] }));
    } else {
      const labels = settings.tiers.split(',').map((s) => s.trim()).filter(Boolean).slice(0, TIER_COLORS.length);
      if (labels.length < 2) return { error: 'Enter at least 2 tiers, separated by commas.' };
      groups = labels.map((label, i) => ({ label, color: TIER_COLORS[i] }));
    }
  }
  return { mode, count, groups, items: ds.items, title: settings.title || 'Ranking ' + ds.name.toLowerCase() };
}

function newGame(started) {
  game = {
    mode: config.mode,
    title: config.title,
    slots: new Array(config.mode === 'rank' ? config.count : 0).fill(null),
    groups: config.groups.map((g) => ({ label: g.label, color: g.color, items: [] })),
    queue: shuffle(config.items).slice(0, config.count),
    current: null,
    phase: 'idle', // idle -> rolling -> choose -> ... -> done
    rollUntil: 0,
    regions: [],
  };
  if (started) nextItem();
  el.go.textContent = started ? 'Restart' : 'Start';
}

function nextItem() {
  if (!game.queue.length) {
    game.current = null;
    game.phase = 'done';
    return;
  }
  game.current = game.queue.pop();
  game.phase = 'rolling';
  game.rollUntil = performance.now() + (game.queue.length ? 800 : 300);
}

function place(i) {
  if (!game || game.phase !== 'choose') return;
  if (game.mode === 'rank') {
    if (i < 0 || i >= game.slots.length || game.slots[i] !== null) return;
    game.slots[i] = game.current;
  } else {
    if (i < 0 || i >= game.groups.length) return;
    game.groups[i].items.push(game.current);
  }
  nextItem();
}

el.cv.addEventListener('pointerdown', (e) => {
  if (!game) return;
  const r = el.cv.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width;
  const y = (e.clientY - r.top) * H / r.height;
  const hit = game.regions.find((g) => x >= g.x && x <= g.x + g.w && y >= g.y && y <= g.y + g.h);
  if (hit) place(hit.i);
});
document.addEventListener('keydown', (e) => {
  if (el.play.hidden || document.querySelector('dialog[open]')) return;
  if (/^[0-9]$/.test(e.key)) place(e.key === '0' ? 9 : Number(e.key) - 1);
  else if (e.key === 'ArrowLeft') place(0);
  else if (e.key === 'ArrowRight') place(1);
});

/* ---------- drawing ---------- */

const ctx = el.cv.getContext('2d');
const video = document.createElement('video');
video.muted = true;
video.playsInline = true;

let facing = 'user';
let camStream = null;
let rafId = 0;

function setFont(size, weight) { ctx.font = (weight || 800) + ' ' + size + 'px ' + FONT; }

// Largest font size between max and min at which the text fits maxW.
function fitFont(text, maxW, max, min) {
  let size = max;
  setFont(size);
  while (size > min && ctx.measureText(text).width > maxW) { size -= 2; setFont(size); }
  return size;
}
function clip(text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  while (text.length > 1 && ctx.measureText(text + '…').width > maxW) text = text.slice(0, -1);
  return text + '…';
}
function outlined(text, x, y, fill) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(4, parseInt(ctx.font.match(/(\d+)px/)[1], 10) / 6);
  ctx.strokeStyle = 'rgba(0,0,0,.85)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill || '#fff';
  ctx.fillText(text, x, y);
}
function box(x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawCamera() {
  const vw = video.videoWidth, vh = video.videoHeight;
  if (camStream && vw && vh) {
    const s = Math.max(W / vw, H / vh);
    const dw = vw * s, dh = vh * s;
    ctx.save();
    if (facing === 'user') { ctx.translate(W, 0); ctx.scale(-1, 1); } // mirror the selfie camera
    ctx.drawImage(video, (W - dw) / 2, (H - dh) / 2, dw, dh);
    ctx.restore();
  } else {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#3a1c71');
    g.addColorStop(0.5, '#d76d77');
    g.addColorStop(1, '#ffaf7b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawHeader(now) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitFont(game.title, W - 80, 46, 24);
  outlined(clip(game.title, W - 80), W / 2, 80);

  let text, color = '#fff';
  if (game.phase === 'idle') { text = 'Tap Record or Start'; color = 'rgba(255,255,255,.8)'; }
  else if (game.phase === 'done') { text = 'Done!'; }
  else if (game.phase === 'rolling') {
    if (now >= game.rollUntil) { game.phase = 'choose'; game.shownAt = now; text = game.current; }
    else {
      const pool = game.queue.concat(game.current);
      text = pool[Math.floor(now / 70) % pool.length];
      color = 'rgba(255,255,255,.75)';
    }
  } else text = game.current;

  const size = fitFont(text, W - 140, 60, 30);
  text = clip(text, W - 140);
  const tw = ctx.measureText(text).width;
  // short pop when the drawn item lands
  const pop = game.phase === 'choose' ? 1 + 0.15 * Math.max(0, 1 - (now - game.shownAt) / 200) : 1;
  ctx.save();
  ctx.translate(W / 2, 200);
  ctx.scale(pop, pop);
  box(-tw / 2 - 30, -size / 2 - 22, tw + 60, size + 44, 28, game.phase === 'choose' ? '#ff3b6b' : 'rgba(0,0,0,.55)');
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 2);
  ctx.restore();
}

function drawRank() {
  const n = game.slots.length;
  const top = 320, rowH = Math.min(100, (H - 60 - top) / n);
  const size = Math.min(48, rowH * 0.52);
  ctx.textBaseline = 'middle';
  game.slots.forEach((item, i) => {
    const y = top + i * rowH;
    const open = item === null;
    box(30, y + 4, W - 60, rowH - 8, 16, open && game.phase === 'choose' ? 'rgba(0,0,0,.4)' : 'rgba(0,0,0,.22)');
    ctx.textAlign = 'right';
    setFont(size);
    outlined((i + 1) + '.', 118, y + rowH / 2);
    if (!open) {
      ctx.textAlign = 'left';
      fitFont(item, W - 190, size, 18);
      outlined(clip(item, W - 190), 134, y + rowH / 2);
    }
    if (open) game.regions.push({ x: 30, y, w: W - 60, h: rowH, i });
  });
}

function drawBinary() {
  const top = 720, h = H - 50 - top, w = (W - 90) / 2;
  game.groups.forEach((g, i) => {
    const x = 30 + i * (w + 30);
    box(x, top, w, h, 22, 'rgba(0,0,0,.4)');
    box(x, top, w, 84, 22, g.color);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitFont(g.label, w - 30, 40, 18);
    ctx.fillStyle = '#111';
    ctx.fillText(clip(g.label, w - 30), x + w / 2, top + 44);
    const lineH = Math.min(46, (h - 104) / Math.max(1, g.items.length));
    g.items.forEach((item, k) => {
      fitFont(item, w - 28, Math.min(30, lineH * 0.72), 12);
      outlined(clip(item, w - 28), x + w / 2, top + 96 + lineH * (k + 0.5));
    });
    game.regions.push({ x, y: top, w, h, i });
  });
}

// Wraps the chips of one tier row; returns their positions, or null if they do not fit.
function layoutChips(items, size, x0, maxW, maxH) {
  setFont(size, 700);
  const padX = size * 0.5, chipH = size * 1.6, gap = size * 0.3;
  const out = [];
  let x = 0, y = 0;
  for (const item of items) {
    const text = clip(item, maxW - padX * 2);
    const w = ctx.measureText(text).width + padX * 2;
    if (x > 0 && x + w > maxW) { x = 0; y += chipH + gap; }
    out.push({ text, x: x0 + x, y, w, h: chipH });
    x += w + gap;
  }
  return y + chipH <= maxH ? out : null;
}

function drawTiers() {
  const n = game.groups.length;
  const top = 400, rowH = Math.min(140, (H - 50 - top) / n);
  const labelW = Math.min(120, rowH);
  game.groups.forEach((g, i) => {
    const y = top + i * rowH;
    box(30, y + 3, W - 60, rowH - 6, 14, 'rgba(0,0,0,.4)');
    box(30, y + 3, labelW, rowH - 6, 14, g.color);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitFont(g.label, labelW - 14, Math.min(56, rowH * 0.5), 14);
    ctx.fillStyle = '#111';
    ctx.fillText(clip(g.label, labelW - 14), 30 + labelW / 2, y + rowH / 2 + 2);

    const x0 = 30 + labelW + 12, maxW = W - 42 - x0, maxH = rowH - 22;
    let size = 26, chips = null;
    while (!(chips = layoutChips(g.items, size, x0, maxW, maxH)) && size > 10) size -= 2;
    if (!chips) chips = layoutChips(g.items, size, x0, maxW, Infinity).filter((c) => c.y + c.h <= maxH);
    ctx.textAlign = 'left';
    for (const c of chips) {
      box(c.x, y + 11 + c.y, c.w, c.h, c.h / 2, 'rgba(255,255,255,.92)');
      ctx.fillStyle = '#111';
      ctx.fillText(c.text, c.x + size * 0.5, y + 11 + c.y + c.h / 2 + 1);
    }
    game.regions.push({ x: 30, y, w: W - 60, h: rowH, i });
  });
}

function frame(now) {
  drawCamera();
  if (game) {
    game.regions = [];
    drawHeader(now);
    if (game.mode === 'rank') drawRank();
    else if (game.mode === 'binary') drawBinary();
    else drawTiers();
  }
  rafId = requestAnimationFrame(frame);
}

/* ---------- camera ---------- */

function stopCamera() {
  if (camStream) camStream.getTracks().forEach((t) => t.stop());
  camStream = null;
  video.srcObject = null;
}

async function startCamera() {
  stopCamera();
  el.camNote.hidden = true;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    el.camNote.textContent = 'Camera is not available here. The camera needs an https address or localhost.';
    el.camNote.hidden = false;
    return;
  }
  const videoOpts = { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } };
  let stream = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: videoOpts, audio: true });
  } catch (e) {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: videoOpts });
      el.camNote.textContent = 'Microphone is blocked, so videos are recorded without sound.';
      el.camNote.hidden = false;
    } catch (e2) {
      el.camNote.textContent = 'Camera is blocked or missing. You can still play and record on the coloured background.';
      el.camNote.hidden = false;
    }
  }
  if (el.play.hidden) { // user left while the permission prompt was open
    if (stream) stream.getTracks().forEach((t) => t.stop());
    return;
  }
  camStream = stream;
  if (stream) {
    video.srcObject = stream;
    video.play().catch(() => {});
  }
}

/* ---------- recording ---------- */

let recorder = null, recChunks = [], recStart = 0, recTimer = 0, recUrl = '', recFile = null;

function pickMime() {
  const types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  return types.find((t) => MediaRecorder.isTypeSupported(t)) || '';
}

function startRecording() {
  if (!window.MediaRecorder || !el.cv.captureStream) {
    alert('This browser cannot record video. Try Chrome.');
    return;
  }
  const stream = el.cv.captureStream(30);
  if (camStream) camStream.getAudioTracks().forEach((t) => stream.addTrack(t));
  const mime = pickMime();
  try {
    recorder = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 5000000 } : undefined);
  } catch (e) {
    alert('Recording could not start: ' + e.message);
    recorder = null;
    return;
  }
  recChunks = [];
  recorder.ondataavailable = (e) => { if (e.data && e.data.size) recChunks.push(e.data); };
  recorder.onstop = finishRecording;
  recorder.start();
  recStart = Date.now();
  el.rec.classList.add('on');
  el.flip.disabled = true; // switching camera would drop the audio track mid-recording
  const tick = () => {
    const s = Math.floor((Date.now() - recStart) / 1000);
    el.rec.textContent = 'Stop ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
  tick();
  recTimer = setInterval(tick, 500);
  if (game.phase === 'idle' || game.phase === 'done') newGame(true);
}

function stopRecording() {
  if (recorder && recorder.state !== 'inactive') recorder.stop();
}

function finishRecording() {
  clearInterval(recTimer);
  el.rec.classList.remove('on');
  el.rec.textContent = 'Record';
  el.flip.disabled = false;
  const type = (recorder.mimeType || 'video/webm').split(';')[0];
  recorder = null;
  const blob = new Blob(recChunks, { type });
  recChunks = [];
  if (!blob.size) return;
  const slug = (config ? config.title : 'ranking').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ranking';
  const d = new Date();
  const stamp = [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()]
    .map((n) => String(n).padStart(2, '0')).join('');
  const name = slug + '-' + stamp + (type === 'video/mp4' ? '.mp4' : '.webm');
  recFile = new File([blob], name, { type });
  recUrl = URL.createObjectURL(blob);
  el.recVideo.src = recUrl;
  el.recSave.href = recUrl;
  el.recSave.download = name;
  el.recShare.hidden = !(navigator.canShare && navigator.canShare({ files: [recFile] }));
  el.recDialog.showModal();
}

el.rec.addEventListener('click', () => { if (recorder) stopRecording(); else startRecording(); });
el.recShare.addEventListener('click', () => {
  navigator.share({ files: [recFile], title: recFile.name }).catch(() => {});
});
$('#recClose').addEventListener('click', () => el.recDialog.close());
el.recDialog.addEventListener('close', () => {
  el.recVideo.pause();
  el.recVideo.removeAttribute('src');
  el.recVideo.load();
  // Give a just-clicked download time to start before the blob is released.
  const url = recUrl;
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  recFile = null;
});

/* ---------- screen switching ---------- */

$('#start').addEventListener('click', () => {
  readSetup();
  const c = buildConfig();
  if (c.error) { alert(c.error); return; }
  config = c;
  newGame(false);
  el.setup.hidden = true;
  el.play.hidden = false;
  cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(frame);
  startCamera();
});

el.go.addEventListener('click', () => newGame(true));
el.flip.addEventListener('click', () => {
  facing = facing === 'user' ? 'environment' : 'user';
  startCamera();
});
$('#back').addEventListener('click', () => {
  stopRecording(); // the finished clip still opens in the save dialog
  cancelAnimationFrame(rafId);
  stopCamera();
  game = null;
  el.play.hidden = true;
  el.setup.hidden = false;
  renderSetup();
});

renderSetup();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
