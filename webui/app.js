'use strict';

const $ = (id) => document.getElementById(id);
const LS = 'InferVK.studio.v1';

const el = {
  modelDir: $('modelDir'), scanBtn: $('scanBtn'), scanState: $('scanState'), device: $('device'),
  cleanBtn: $('cleanBtn'),
  unetSel: $('unetSel'), clipLSel: $('clipLSel'), clipGSel: $('clipGSel'), vaeSel: $('vaeSel'),
  loraSel: $('loraSel'), loraScale: $('loraScale'), loraScaleV: $('loraScaleV'),
  steps: $('steps'), cfg: $('cfg'), samplerSel: $('samplerSel'), spacingSel: $('spacingSel'),
  seed: $('seed'), diceBtn: $('diceBtn'), width: $('width'), height: $('height'),
  initFile: $('initFile'), initRow: $('initRow'), initPreview: $('initPreview'), initName: $('initName'),
  useLastBtn: $('useLastBtn'), clearInitBtn: $('clearInitBtn'),
  denoise: $('denoise'), denoiseV: $('denoiseV'),
  maskFile: $('maskFile'), maskRow: $('maskRow'), maskPreview: $('maskPreview'), maskName: $('maskName'),
  clearMaskBtn: $('clearMaskBtn'), maskFeather: $('maskFeather'), maskInvert: $('maskInvert'),
  notice: $('notice'), noticeText: $('noticeText'), noticeClose: $('noticeClose'),
  vpred: $('vpred'), dynthresh: $('dynthresh'), zsnr: $('zsnr'),
  prompt: $('prompt'), negative: $('negative'), stage: $('stage'),
  generateBtn: $('generateBtn'), cancelBtn: $('cancelBtn'), genInfo: $('genInfo'),
  bar: $('bar'), progressWrap: $('progressWrap'), progressText: $('progressText'), progressPct: $('progressPct'),
  result: $('result'), placeholder: $('placeholder'), download: $('download'), openOut: $('openOut'),
  lastOut: $('lastOut'), jobState: $('jobState'), metaSize: $('metaSize'), metaSeed: $('metaSeed'),
  watermark: $('watermark'), wmStyle: $('wmStyle'), wmState: $('wmState'),
  wmLine1: $('wmLine1'), wmLine2: $('wmLine2'),
  wmCard: $('wmCard'), terms: $('terms'), termsBtn: $('termsBtn'),
  metaTime: $('metaTime'), metaSpeed: $('metaSpeed'), log: $('log'), clearLog: $('clearLog'),
  latentFile: $('latentFile'), decodeVae: $('decodeVae'), decodeBtn: $('decodeBtn'),
  decodeStatus: $('decodeStatus'), decodeResultWrap: $('decodeResultWrap'), decodeResult: $('decodeResult'),
  decodeInfo: $('decodeInfo'),
  mobar: $('mobar'), mobGenBtn: $('mobGenBtn'), setupBtn: $('setupBtn'), mobPromptBtn: $('mobPromptBtn'),
  sheet: $('sheet'), sheetBody: $('sheetBody'), sheetTitle: $('sheetTitle'),
  railLeft: document.querySelector('.rail-left'), promptbar: document.querySelector('.promptbar'),
  railRight: document.querySelector('.rail-right'), infoCard: document.querySelector('.info-card'),
  paneSetup: document.querySelector('.pane-setup'), panePrompt: document.querySelector('.pane-prompt'),
  paneInfo: document.querySelector('.pane-info'), layout: document.querySelector('.layout'),
  stagecol: document.querySelector('.stagecol'),
  topbar: document.querySelector('.topbar'), dirBtn: $('dirBtn'), dirLabel: $('dirLabel'),
  mobInfoBtn: $('mobInfoBtn'),
};

let scanData = null;
let jobId = null;
let pollTimer = null;
let lastImage = null;
let lastImg = null;   // decoded bitmap of the current result, for the watermark canvas
let lastMeta = {};
let initRef = null;
let maskRef = null;

function log(msg) {
  const t = new Date().toLocaleTimeString();
  el.log.textContent += `[${t}] ${msg}\n`;
  el.log.scrollTop = el.log.scrollHeight;
}

function setPill(node, text, cls = 'muted') {
  node.textContent = text;
  node.className = 'pill ' + cls;
}

let noticeTimer = null;
function setNotice(msg, cls = 'bad') {
  el.noticeText.textContent = msg;
  el.notice.className = 'notice ' + cls;
  el.notice.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(clearNotice, 6000);
}
function clearNotice() {
  el.notice.hidden = true;
  el.noticeText.textContent = '';
}

async function api(path, opts = {}) {
  const res = await fetch(path, opts);
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { throw new Error(text || ('HTTP ' + res.status)); }
  if (!res.ok && !data.error) throw new Error(text || ('HTTP ' + res.status));
  return data;
}

function base(p) {
  const s = String(p || '').replace(/\\/g, '/');
  return s.slice(s.lastIndexOf('/') + 1);
}

function vpredFromModel(file) {
  return /v-?pred/i.test(base(file));
}

function fillSelect(node, items, placeholder, preferred) {
  node.innerHTML = '';
  if (placeholder !== null) {
    const o = document.createElement('option');
    o.value = '';
    o.textContent = placeholder;
    node.appendChild(o);
  }
  for (const p of items || []) {
    const o = document.createElement('option');
    o.value = p;
    o.textContent = base(p);
    o.title = p;
    node.appendChild(o);
  }
  if (preferred && (items || []).includes(preferred)) node.value = preferred;
  else if (placeholder === null && (items || []).length) node.value = items[0];
}

function save() {
  const data = {};
  for (const k of ['modelDir', 'steps', 'cfg', 'seed', 'width', 'height', 'prompt', 'negative',
                   'samplerSel', 'spacingSel', 'loraScale', 'denoise', 'maskFeather']) {
    data[k] = el[k].value;
  }
  data.vpred = el.vpred.checked;
  data.dynthresh = el.dynthresh.checked;
  data.zsnr = el.zsnr.checked;
  data.maskInvert = el.maskInvert.checked;
  data.watermark = el.watermark.checked;
  data.wmStyle = el.wmStyle.value;
  data.unet = el.unetSel.value;
  data.clipL = el.clipLSel.value;
  data.clipG = el.clipGSel.value;
  data.vae = el.vaeSel.value;
  data.lora = el.loraSel.value;
  localStorage.setItem(LS, JSON.stringify(data));
}

function savedSettings() {
  try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch { return {}; }
}

function pickOption(node, value) {
  if (value && Array.from(node.options).some((o) => o.value === value)) node.value = value;
}

function restore() {
  const data = savedSettings();
  for (const k of ['steps', 'cfg', 'seed', 'width', 'height', 'prompt', 'negative', 'samplerSel',
                   'spacingSel', 'loraScale', 'denoise', 'maskFeather']) {
    if (data[k] !== undefined) el[k].value = data[k];
  }
  if (data.modelDir) el.modelDir.value = data.modelDir;
  el.vpred.checked = data.vpred === true;
  el.dynthresh.checked = !!data.dynthresh;
  el.zsnr.checked = !!data.zsnr;
  el.maskInvert.checked = !!data.maskInvert;
  el.watermark.checked = data.watermark !== false;
  if (['shadow', 'invert', 'frame'].includes(data.wmStyle)) el.wmStyle.value = data.wmStyle;
  el.loraScaleV.textContent = Number(el.loraScale.value).toFixed(2);
  el.denoiseV.textContent = Number(el.denoise.value).toFixed(2);
}

async function scan() {
  const dir = el.modelDir.value.trim();
  if (!dir) { setPill(el.scanState, '请输入目录', 'bad'); return; }
  setPill(el.scanState, '扫描中', 'muted');
  try {
    const d = await api('/api/scan?dir=' + encodeURIComponent(dir));
    scanData = d;
    const unets = (d.unets || []).concat(d.checkpoints || []);
    fillSelect(el.unetSel, unets, null, d.defaults?.unet);
    fillSelect(el.clipLSel, d.clipL || [], '（自动）', d.defaults?.te1);
    fillSelect(el.clipGSel, d.clipG || [], '（自动）', d.defaults?.te2);
    fillSelect(el.vaeSel, d.vaes || [], '（自动）', d.defaults?.vae);
    fillSelect(el.decodeVae, d.vaes || [], '（自动）', d.defaults?.vae);
    fillSelect(el.loraSel, d.loras || [], '（不使用）', null);
    const saved = savedSettings();
    pickOption(el.unetSel, saved.unet);
    pickOption(el.clipLSel, saved.clipL);
    pickOption(el.clipGSel, saved.clipG);
    pickOption(el.vaeSel, saved.vae);
    pickOption(el.loraSel, saved.lora);
    if (el.vaeSel.value) pickOption(el.decodeVae, el.vaeSel.value);
    el.vpred.checked = vpredFromModel(el.unetSel.value);
    setPill(el.scanState, `${unets.length} unet · ${(d.loras || []).length} lora`, 'good');
    log(`扫描 ${dir}: unet ${unets.length}, vae ${(d.vaes || []).length}, clip ${(d.clipL || []).length}/${(d.clipG || []).length}, lora ${(d.loras || []).length}`);
    if (d.error) log('分类提示: ' + d.error);
    save();
  } catch (e) {
    setPill(el.scanState, '扫描失败', 'bad');
    log('扫描失败: ' + e.message);
  }
}

function body() {
  const b = {
    model: el.modelDir.value.trim(),
    prompt: el.prompt.value,
    negative: el.negative.value,
    width: Number(el.width.value),
    height: Number(el.height.value),
    steps: Number(el.steps.value),
    cfg: Number(el.cfg.value),
    seed: Number(el.seed.value),
    sampler: el.samplerSel.value,
    spacing: el.spacingSel.value,
    vpred: el.vpred.checked,
    dynthresh: el.dynthresh.checked,
    zsnr: el.zsnr.checked,
  };
  if (el.unetSel.value) b.unet = el.unetSel.value;
  if (el.clipLSel.value) b.te1 = el.clipLSel.value;
  if (el.clipGSel.value) b.te2 = el.clipGSel.value;
  if (el.vaeSel.value) b.vae = el.vaeSel.value;
  if (el.loraSel.value) { b.lora = el.loraSel.value; b.loraScale = Number(el.loraScale.value); }
  if (initRef) {
    b.init = initRef.path;
    b.denoise = Number(el.denoise.value);
  }
  if (initRef && maskRef) {
    b.mask = maskRef.path;
    b.maskFeather = Number(el.maskFeather.value);
    b.maskInvert = el.maskInvert.checked;
  }
  // 8 GB cards cannot fit the resident weights plus the default 900 MB scratch at 768x1024.
  if (b.width * b.height <= 768 * 1024) b.scratchMb = 512;
  return b;
}

function setRunning(running) {
  el.generateBtn.disabled = running;
  el.cancelBtn.disabled = !running;
  el.generateBtn.textContent = running ? '生成中' : '生成';
  el.mobGenBtn.disabled = running;
  el.mobGenBtn.textContent = running ? '生成中' : '生成';
  el.progressWrap.hidden = !running;
  el.stage.classList.toggle('running', running);
  if (!running) setState('idle', 'muted');
}

const STATE_TEXT = { idle: '空闲', running: '生成中', done: '完成', error: '失败', cancelled: '已取消' };

function setState(text, cls = 'muted') {
  setPill(el.jobState, STATE_TEXT[text] || text, cls);
}

function setProgress(p, text, step, steps, secPerStep) {
  const pct = Math.max(0, Math.min(100, Math.round(p * 100)));
  el.bar.style.width = pct + '%';
  el.progressPct.textContent = pct + '%';
  el.progressText.textContent = text || (step && steps ? `step ${step}/${steps}` : '处理中');
  if (step && steps) el.genInfo.textContent = `step ${step}/${steps}` + (secPerStep ? ` · ${secPerStep.toFixed(2)} s/step` : '');
}

function showImage(path, meta = {}) {
  if (!path) return;
  lastImage = path;
  lastMeta = meta;
  el.useLastBtn.disabled = false;
  const url = '/api/image?path=' + encodeURIComponent(path) + '&t=' + Date.now();
  el.download.href = url;
  el.download.download = base(path) || 'infervk.png';  // no-watermark export keeps the server file's name
  el.download.hidden = false;
  el.openOut.disabled = false;
  el.lastOut.textContent = path;
  if (meta.width) el.metaSize.textContent = `${meta.width}×${meta.height}`;
  if (meta.seed !== undefined) el.metaSeed.textContent = meta.seed;
  if (meta.totalMs !== undefined) el.metaTime.textContent = (meta.totalMs / 1000).toFixed(1) + ' s';
  if (meta.secPerStep !== undefined) el.metaSpeed.textContent = meta.secPerStep.toFixed(2) + ' s/step';
  updateWmSpec();
  const img = new Image();
  img.onload = () => { lastImg = img; drawResult(); };
  img.onerror = () => { lastImg = null; log('结果图片读取失败'); };
  img.src = url;
}

// ---------- watermark ----------
// Logo + two mono lines (steps_widthxheight_model / seed) burned into the bottom-left
// corner at the canvas' native resolution, so the preview is exactly what gets exported.
// The wordmark is filled from the SVG outline paths (same data as WatermarkVector.hpp),
// so the browser preview and the burned-in export share one source of truth.
const WM_VB = { w: 707, h: 119 };
const WM_PATHS = {
  ink: [
    'm0 118.5v-117.7h18.4v117.7z',
    'm58.3 30.5l-0.4 88h-17.6v-117.7h19.2l50.3 64.2 9.5 12.2 3.5 4.6v0.8h0.8v-81.8h17.6v117.7h-13.7l-16.7-21.4-10.1-12.7-5.5-7.1-5.4-6.6-11.6-14.8-11.3-14.3-4.7-5.8z',
    'm158.8 118.5v-117.7h82.2v16.8h-64.6v32.5h57.2v16h-57.2v52.4z',
    'm253.5 118.5v-117.7h82.2v16.8h-64.6v32.5h58.7v16h-58.7v36.4h64.6v16z',
    'm404.9 70c2.7 4.2 35.6 48.5 35.6 48.5h-22.3c0 0-23.2-31-34.8-46.5q-9-0.2-18-0.4c0 15.6 0 46.9 0 46.9h-17.2c0 0 0-42.5 0-63.7 11.8-0.1 42.8-0.2 46.6-0.2 3.4 0 7.3 0.2 10.6-0.8 1.3-0.4 2.4-1 3.6-1.7 3.9-2.3 6.5-5.3 8.2-9.5 0.9-2.4 1.2-4.8 1.2-7.3-0.2-7.8-4.5-13.9-11.9-16.5-5.1-1.8-10.8-1.4-16.1-1.4-3.9 0-32-0.2-42.2-0.2q0-8.2 0-16.4c10.9-0.1 21.7-0.1 32.6-0.1 16.3-0.1 34.5-1.7 46.7 11.3 4 4.3 6.7 9.4 8.1 15 2.4 9.8 1.3 19.7-4.2 28.3-1.7 2.7-3.9 5.4-6.4 7.4-4.3 3.4-10.1 6.1-15.5 7-1.5 0.3-3 0.3-4.6 0.3z',
  ],
  brand: [
    'm704.5 0.4l-48.9 56.3 50.5 62.2h-26.3l-50-61.4 49.3-57.1z',
    'm466.7 0h23.1l51.2 109.9-3 8.6h-16.9z',
    'm601.3 118.5v-118.5h20.8v118.5z',
    'm544.2 103.7l-11.3-24.2 35.2-79.5h22.7z',
    'm490.2 1.2l-9.5-0.6-13.6-0.2v-0.4h22.7z',
  ],
};
const WM_SHAPES = { ink: WM_PATHS.ink.map((d) => new Path2D(d)), brand: WM_PATHS.brand.map((d) => new Path2D(d)) };

function drawWordmark(ctx, x, y, markH, ink, brand) {
  const s = markH / WM_VB.h;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = ink;
  for (const p of WM_SHAPES.ink) ctx.fill(p);
  ctx.fillStyle = brand;
  for (const p of WM_SHAPES.brand) ctx.fill(p);
  ctx.restore();
}

const WM_ASPECT = 707 / 119;  // ivk.svg viewBox

function modelStem() {
  const opt = el.unetSel.selectedOptions && el.unetSel.selectedOptions[0];
  // The server reports the loaded checkpoint in /api/generate; the select is only a fallback.
  let name = String((lastMeta && lastMeta.model) || el.unetSel.value ||
                    (opt ? opt.textContent : '') || '').trim();
  name = name.replace(/\\/g, '/').split('/').pop() || '';
  name = name.replace(/\.(safetensors|ckpt|gguf|bin|pt|pth|sft)$/i, '');
  name = name.replace(/\s+/g, '_');
  return name;
}

// The mark describes the PNG it is burned into, so the server-reported job values win
// over the (possibly already edited) form fields.
function wmLines() {
  const m = lastMeta || {};
  const pick = (a, b) => String(a !== undefined && a !== null && a !== '' ? a : (b !== undefined && b !== null ? b : '')).trim();
  const steps = pick(m.steps, el.steps.value) || '0';
  const w = pick(m.width, el.width.value) || '0';
  const h = pick(m.height, el.height.value) || '0';
  const seed = pick(m.seed, el.seed.value) || '0';
  const model = modelStem();
  const head = [`${steps}`, `${w}x${h}`];
  if (model) head.push(model);
  return [head.join('_'), `seed ${seed}`];
}

function updateWmSpec() {
  const [a, b] = wmLines();
  el.wmLine1.textContent = a;
  el.wmLine2.textContent = b;
  el.wmCard.classList.toggle('wm-off', !el.watermark.checked);
  setPill(el.wmState, el.watermark.checked ? '开启' : '关闭', el.watermark.checked ? 'good' : 'muted');
}

function regionLuma(ctx, x, y, w, h) {
  x = Math.max(0, Math.floor(x));
  y = Math.max(0, Math.floor(y));
  w = Math.min(ctx.canvas.width - x, Math.ceil(w));
  h = Math.min(ctx.canvas.height - y, Math.ceil(h));
  if (w <= 0 || h <= 0) return 0.5;
  let px;
  try { px = ctx.getImageData(x, y, w, h).data; } catch { return 0.5; }
  let sum = 0, n = 0;
  for (let i = 0; i < px.length; i += 28) {
    sum += 2126 * px[i] + 7152 * px[i + 1] + 722 * px[i + 2];
    n++;
  }
  return n ? sum / n / 2550000 : 0.5;
}

function fitWmText(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let s = text;
  while (s.length > 12 && ctx.measureText(s).width > maxW) s = s.slice(0, -1);
  return s.length > 12 ? s.slice(0, -1) + '.' : s;
}

// Sample the background under each glyph before drawing any of them, so a line that
// crosses a light/dark boundary keeps every character readable.
function drawWmTextAuto(ctx, text, x, y, px, pal, shadowStyle) {
  const adv = ctx.measureText('M').width;
  const cw = Math.max(2, Math.ceil(px * 0.62));
  const ch = Math.max(2, Math.ceil(px * 1.1));
  const darks = [];
  for (let i = 0; i < text.length; i++) darks.push(regionLuma(ctx, x + i * adv, y, cw, ch) < 0.5);
  ctx.shadowBlur = shadowStyle ? Math.max(3, px * 0.8) : 0;
  const off = shadowStyle ? 1 : 0;
  ctx.shadowOffsetX = off;
  ctx.shadowOffsetY = off;
  for (let i = 0; i < text.length; i++) {
    ctx.fillStyle = darks[i] ? pal.darkInk : pal.lightInk;
    ctx.shadowColor = darks[i] ? pal.darkHalo : pal.lightHalo;
    ctx.fillText(text[i], x + i * adv, y);
  }
}

function drawWatermark(ctx, w, h) {
  const base = Math.min(w, h);
  const [l1, l2] = wmLines();
  const style = el.wmStyle.value || 'shadow';
  const setFont = (size, weight) => {
    ctx.font = `${weight || 400} ${size}px "Ubuntu Mono", ui-monospace, Consolas, monospace`;
  };
  ctx.save();
  ctx.textBaseline = 'top';

  if (style === 'frame') {
    // Camera-style bottom strip: brand + co-brand badge left, parameters right-aligned.
    const band = Math.max(18, Math.min(Math.round(h * 0.055), Math.max(18, Math.floor(h / 3))));
    const top = h - band;
    const pad = Math.max(10, Math.round(band * 0.32));
    const ink = '#1b1b1c', accent = '#3d6275';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = '#f7f7f4';
    ctx.fillRect(0, top, w, band);
    ctx.fillStyle = 'rgba(61,98,117,.6)';
    ctx.fillRect(0, top, w, 1);

    // Wordmark filled from vector paths, not a raster: sharp at any export size and no
    // fixed-resolution logo asset in the bundle.
    const logoH = Math.max(12, Math.round(band * 0.54));
    let logoHt = logoH;
    let logoW = Math.round(logoHt * WM_ASPECT);
    if (logoW > (w - pad * 2) * 0.46) {
      logoW = Math.round((w - pad * 2) * 0.46);
      logoHt = Math.round(logoW / WM_ASPECT);
    }
    const left = pad;
    const logoY = top + Math.round((band - logoHt) / 2);
    drawWordmark(ctx, left, logoY, logoHt, ink, '#ac162c');

    let px = Math.max(8, Math.round(band * 0.26));
    setFont(px);
    let cursor = left + logoW + pad;

    const right = w - pad;
    let textMax = right - cursor - Math.max(6, Math.round(px * 0.4));
    while (px > 8 && Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) > textMax) {
      px -= 1;
      setFont(px);
      textMax = right - cursor - Math.max(6, Math.round(px * 0.4));
    }
    const a = fitWmText(ctx, l1, textMax), b = fitWmText(ctx, l2, textMax);
    const lh = Math.max(8, Math.round(px * 1.25));
    const innerGap = Math.max(1, Math.round(px * 0.1));
    const textY = top + Math.max(2, Math.round((band - (lh * 2 + innerGap)) / 2));
    setFont(px);
    ctx.textAlign = 'right';
    ctx.fillStyle = ink;
    ctx.fillText(a, right, textY);
    ctx.fillStyle = accent;
    ctx.fillText(b, right, textY + lh);
    ctx.textAlign = 'left';
    ctx.restore();
    return;
  }

  // Corner layouts. Shadow is the default: fixed white ink with a strong dark halo so
  // contrast no longer depends on one region-luma sample. Invert samples each element
  // separately; the wordmark keeps its VK red on both grounds.
  const pad = Math.max(4, Math.round(base * 0.015));
  const maxW = w - pad * 2;
  let px = Math.max(8, Math.round(base / 58));
  setFont(px);
  while (px > 7 && Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) > maxW) {
    px -= 1;
    setFont(px);
  }
  const a = fitWmText(ctx, l1, maxW), b = fitWmText(ctx, l2, maxW);
  const lh = Math.round(px * 1.3);
  let logoH = Math.round(px * 1.35);
  let logoW = logoH * WM_ASPECT;
  if (logoW > maxW) { logoW = maxW; logoH = Math.round(logoW / WM_ASPECT); }
  const gap = Math.round(px * 0.45);
  const blockH = logoH + gap + lh * 2;
  const x = pad;
  const y = h - pad - blockH;
  const darkLogo = regionLuma(ctx, x - px * 0.3, y - px * 0.3, logoW + px, logoH + px) < 0.5;
  const shadowStyle = style !== 'invert';
  const lightHalo = shadowStyle ? 'rgba(0,0,0,.85)' : 'rgba(255,255,255,.55)';
  const darkHalo = shadowStyle ? 'rgba(0,0,0,.85)' : 'rgba(11,11,12,.5)';
  const makePal = (lightInk, darkInk) => ({ lightInk, darkInk, lightHalo, darkHalo });
  const pal1 = makePal('#0b0b0c', '#ffffff');
  const pal2 = makePal('#3d6275', '#a8c8d8');

  // Text first: the glyph sampler must see the image, not the logo halo.
  setFont(px);
  drawWmTextAuto(ctx, a, x, y + logoH + gap, px, pal1, shadowStyle);
  drawWmTextAuto(ctx, b, x, y + logoH + gap + lh, px, pal2, shadowStyle);

  ctx.shadowColor = darkLogo ? darkHalo : lightHalo;
  ctx.shadowBlur = shadowStyle ? Math.max(3, px * 0.8) : 0;
  const off = shadowStyle ? 1 : 0;
  ctx.shadowOffsetX = off;
  ctx.shadowOffsetY = off;
  drawWordmark(ctx, x, y, logoH, darkLogo ? '#ffffff' : '#0b0b0c', '#ac162c');
  ctx.restore();
}

function drawResult() {
  if (!lastImg) return;
  const w = lastImg.naturalWidth, h = lastImg.naturalHeight;
  if (!w || !h) return;
  el.result.width = w;
  el.result.height = h;
  const ctx = el.result.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(lastImg, 0, 0, w, h);
  if (el.watermark.checked) drawWatermark(ctx, w, h);
  el.result.hidden = false;
  el.placeholder.hidden = true;
}

async function poll() {
  if (!jobId) return;
  try {
    const j = await api('/api/job?id=' + encodeURIComponent(jobId));
    const p = Number(j.progress || 0);
    setProgress(p, j.text, j.step, j.steps, j.secPerStep);
    if (j.error) {
      setRunning(false);
      const cancelled = /cancel/i.test(j.error);
      const oom = /OUT_OF_DEVICE_MEMORY|OUT_OF_DEVICE|out of device/i.test(j.error);
      setState(cancelled ? 'cancelled' : 'error', cancelled ? 'muted' : 'bad');
      log(cancelled ? '已取消' : ('生成失败: ' + j.error));
      if (!cancelled)
        setNotice(oom ? '显存不足：降低画布，或先关闭其他占用显卡的程序。'
                      : ('生成失败：' + j.error));
      stopPoll();
      return;
    }
    if (j.done) {
      setRunning(false);
      setState('done', 'good');
      setProgress(1, '完成', j.steps, j.steps, j.secPerStep);
      if (j.outPath) showImage(j.outPath, { ...lastMeta, ...j });
      log(`完成 ${j.outPath || ''} · ${j.totalMs ? (j.totalMs / 1000).toFixed(1) + ' s' : ''}`);
      stopPoll();
    }
  } catch (e) {
    log('轮询失败: ' + e.message);
  }
}

function stopPoll() {
  if (pollTimer) clearTimeout(pollTimer);
  pollTimer = null;
  jobId = null;
}

function fieldError(msg, node) {
  setState('idle', 'muted');
  log(msg);
  setNotice(msg);
  if (node) node.focus();
}

async function generate() {
  const d = el.modelDir.value.trim();
  if (!d) { fieldError('先设置模型目录', el.modelDir); return; }
  if (!el.prompt.value.trim() && !initRef) {
    fieldError('请先输入正向提示词（或选择源图做图生图）', el.prompt);
    return;
  }
  if (maskRef && !initRef) { fieldError('局部重绘需要先选择源图', el.initFile); return; }
  const w = Number(el.width.value), h = Number(el.height.value);
  if (!w || !h || w % 64 || h % 64) {
    fieldError('宽高必须是 64 的倍数', w % 64 ? el.width : el.height);
    return;
  }
  clearNotice();
  save();
  setRunning(true);
  setProgress(0, '排队中…', 0, 0, 0);
  setState('running', 'muted');
  log(initRef ? (maskRef ? '提交局部重绘任务…' : '提交图生图任务…') : '提交生成任务…');
  try {
    const r = await api('/api/generate?async=1', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body()),
    });
    if (!r.id) throw new Error(r.error || '提交失败');
    lastMeta = { ...lastMeta, ...r };  // keeps the actual checkpoint name for the watermark
    stopPoll();
    jobId = r.id;
    setState('running', 'muted');
    log('任务 ' + jobId);
    const tick = async () => { await poll(); if (jobId) pollTimer = setTimeout(tick, 900); };
    pollTimer = setTimeout(tick, 500);
  } catch (e) {
    setRunning(false);
    setState('error', 'bad');
    log('提交失败: ' + e.message);
  }
}

async function cancel() {
  if (!jobId) return;
  try {
    await api('/api/cancel?id=' + encodeURIComponent(jobId));
    log('已请求取消，当前步结束后停止');
  } catch (e) { log('取消失败: ' + e.message); }
}

async function clean() {
  try {
    const r = await api('/api/unload', { method: 'POST' });
    log(r.unloaded ? '已卸载模型并清理显存' : '显存已清理');
    await info();
  } catch (e) { log('清理失败: ' + e.message); }
}

function readFileData(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = () => reject(fr.error || new Error('读取失败'));
    fr.readAsDataURL(file);
  });
}

async function uploadRef(file) {
  const data = await readFileData(file);
  const up = await api('/api/upload', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: file.name, data }),
  });
  if (!up.ok || !up.path) throw new Error(up.error || '上传失败');
  return up.path;
}

function setInit(path, label) {
  initRef = { path, label: label || base(path) };
  el.initName.textContent = initRef.label;
  el.initPreview.src = '/api/image?path=' + encodeURIComponent(path) + '&t=' + Date.now();
  el.initRow.hidden = false;
}

function clearMask() {
  maskRef = null;
  el.maskRow.hidden = true;
  el.maskPreview.removeAttribute('src');
  el.maskFile.value = '';
}

function clearInit() {
  initRef = null;
  el.initRow.hidden = true;
  el.initPreview.removeAttribute('src');
  el.initFile.value = '';
  clearMask();
}

function setMask(path, label) {
  maskRef = { path, label: label || base(path) };
  el.maskName.textContent = maskRef.label;
  el.maskPreview.src = '/api/image?path=' + encodeURIComponent(path) + '&t=' + Date.now();
  el.maskRow.hidden = false;
}

async function pickInit(file) {
  if (!file) return;
  try {
    clearMask();
    setInit(await uploadRef(file), file.name);
    log('源图: ' + file.name);
  } catch (e) {
    setNotice('源图上传失败: ' + e.message);
  }
  el.initFile.value = '';
}

async function pickMask(file) {
  if (!file) return;
  if (!initRef) {
    setNotice('先选择源图，再上传蒙版');
    el.maskFile.value = '';
    return;
  }
  try {
    setMask(await uploadRef(file), file.name);
    log('蒙版: ' + file.name);
  } catch (e) {
    setNotice('蒙版上传失败: ' + e.message);
  }
  el.maskFile.value = '';
}

function useLastAsInit() {
  if (!lastImage) return;
  clearMask();
  setInit(lastImage, base(lastImage));
  log('源图: ' + base(lastImage));
}

async function decodeLatent() {
  const f = el.latentFile.files && el.latentFile.files[0];
  if (!f) { el.decodeStatus.textContent = '先选择一个 latent 文件'; return; }
  el.decodeBtn.disabled = true;
  el.decodeStatus.textContent = '上传 latent…';
  el.decodeResultWrap.hidden = true;
  try {
    const data = await readFileData(f);
    const up = await api('/api/upload', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: f.name, data }),
    });
    if (!up.ok) throw new Error(up.error || '上传失败');
    el.decodeStatus.textContent = 'VAE 解码中（会先卸载常驻 UNet）…';
    const r = await api('/api/decode', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ latent: up.path, vae: el.decodeVae.value, model: el.modelDir.value.trim() }),
    });
    if (!r.ok) throw new Error(r.error || '解码失败');
    el.decodeStatus.textContent = `完成 · ${(r.totalMs / 1000).toFixed(1)} s · ${r.width}×${r.height}`;
    el.decodeInfo.textContent = `${r.width}×${r.height} · ${(r.totalMs / 1000).toFixed(1)} s`;
    el.decodeResult.src = '/api/image?path=' + encodeURIComponent(r.outPath) + '&t=' + Date.now();
    el.decodeResultWrap.hidden = false;
    log('latent 解码完成: ' + r.outPath);
  } catch (e) {
    el.decodeStatus.textContent = '解码失败: ' + e.message;
    log('解码失败: ' + e.message);
  } finally {
    el.decodeBtn.disabled = false;
  }
}

let deviceName = '';
async function info() {
  try {
    const d = await api('/api/info');
    if (!deviceName) {
      try {
        const list = await api('/api/devices');
        const gpu = (list || []).find((x) => x.backend === 'vulkan') || (list || [])[0];
        if (gpu) deviceName = gpu.name + (gpu.vramMb ? ` · ${(gpu.vramMb / 1024).toFixed(0)} GB` : '');
      } catch {}
    }
    el.device.textContent = (d.device || deviceName || 'GPU') + (d.loaded ? ' · loaded' : '');
    el.device.className = 'pill ' + (d.loaded ? 'good' : 'muted');
    el.device.title = d.loaded ? ('loaded: ' + (d.model || d.modelDir)) : '未加载模型（生成时自动加载）';
  } catch {
    el.device.textContent = 'offline';
    el.device.className = 'pill bad';
  }
}

// ---------- mobile sheet ----------
const MQ = window.matchMedia('(max-width: 900px)');
let sheetTrigger = null;
let sheetMountedToBody = false;

function isMobile() { return MQ.matches; }

function mountSheet() {
  if (!sheetMountedToBody) {
    document.body.appendChild(el.sheet);
    sheetMountedToBody = true;
  }
}

function syncViewportVar() {
  const h = el.topbar.offsetHeight;
  document.documentElement.style.setProperty('--topbar-h', h + 'px');
}

function mountForViewport() {
  mountSheet();
  syncViewportVar();
  const panes = [el.paneSetup, el.panePrompt, el.paneInfo];
  if (isMobile()) {
    if (el.paneSetup.parentElement !== el.sheetBody) {
      el.sheetBody.append(el.panePrompt, el.paneSetup, el.paneInfo);
    }
    el.mobar.hidden = false;
    setSheetView(el.sheet.dataset.view || 'setup');
    syncPanes();
    updateDirLabel();
  } else {
    if (el.sheet.contains(el.paneSetup)) {
      closeSheet(true);
      closeDir();
      for (const p of panes) p.remove();
      el.layout.insertBefore(el.paneSetup, el.stagecol);
      el.stagecol.insertBefore(el.panePrompt, el.stagecol.firstChild);
      el.layout.appendChild(el.paneInfo);
    }
    for (const p of panes) p.hidden = false;
    el.mobar.hidden = true;
    el.sheet.hidden = true;
    el.sheet.classList.remove('open', 'closing');
    document.body.style.overflow = '';
  }
}

function closeDir() {
  el.topbar.classList.remove('dir-open');
  el.dirBtn.setAttribute('aria-expanded', 'false');
}

function updateDirLabel() {
  const v = el.modelDir.value.trim();
  el.dirLabel.textContent = v || '设置模型目录';
  el.dirLabel.title = v;
}

function toggleDir(open) {
  const next = open === undefined ? !el.topbar.classList.contains('dir-open') : open;
  el.topbar.classList.toggle('dir-open', next);
  el.dirBtn.setAttribute('aria-expanded', String(next));
  if (next) setTimeout(() => el.modelDir.focus(), 80);
}

function openSheet(view, trigger) {
  if (!isMobile()) return;
  sheetTrigger = trigger || null;
  setSheetView(view);
  el.sheet.hidden = false;
  el.sheet.classList.remove('closing');
  el.sheet.getBoundingClientRect();
  el.sheet.classList.add('open');
  document.body.style.overflow = 'hidden';
  const focusable = el.sheetBody.querySelector('select, input:not([type="file"]), textarea');
  if (focusable && view === 'prompt') setTimeout(() => focusable.focus(), 300);
  else setTimeout(() => el.sheet.querySelector('.sheet-close').focus(), 320);
}

function bindSheetDrag() {
  const panel = el.sheet.querySelector('.sheet-panel');
  let startY = 0;
  let dy = 0;
  let active = false;
  const head = el.sheet.querySelector('.sheet-head');
  const handle = el.sheet.querySelector('.sheet-handle');
  for (const grip of [head, handle]) {
    if (!grip) continue;
    grip.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      active = true;
      startY = e.clientY;
      dy = 0;
      panel.classList.add('dragging');
      grip.setPointerCapture(e.pointerId);
    });
    grip.addEventListener('pointermove', (e) => {
      if (!active) return;
      dy = Math.max(0, e.clientY - startY);
      panel.style.transform = `translateY(${dy}px)`;
    });
    const end = () => {
      if (!active) return;
      active = false;
      panel.classList.remove('dragging');
      panel.style.transform = '';
      if (dy > 92) closeSheet();
    };
    grip.addEventListener('pointerup', end);
    grip.addEventListener('pointercancel', end);
  }
}

function closeSheet(instant) {
  if (el.sheet.hidden) return;
  el.sheet.classList.remove('open');
  el.sheet.classList.add('closing');
  document.body.style.overflow = '';
  const done = () => {
    el.sheet.hidden = true;
    el.sheet.classList.remove('closing');
    const panel = el.sheet.querySelector('.sheet-panel');
    if (panel) panel.style.transform = '';
    if (document.activeElement && el.sheet.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    if (sheetTrigger && document.contains(sheetTrigger)) sheetTrigger.focus({ preventScroll: true });
    sheetTrigger = null;
  };
  if (instant) done();
  else setTimeout(done, 320);
}

const VIEW_TITLE = { setup: '参数', prompt: '提示词', info: '输出' };

function setSheetView(view) {
  el.sheet.dataset.view = view;
  el.sheetTitle.textContent = VIEW_TITLE[view] || '参数';
  for (const tab of el.sheet.querySelectorAll('.sheet-tab')) {
    tab.setAttribute('aria-selected', String(tab.dataset.view === view));
    tab.tabIndex = tab.dataset.view === view ? 0 : -1;
  }
  el.sheetBody.scrollTop = 0;
  syncPanes();
}

function syncPanes() {
  const views = { setup: el.paneSetup, prompt: el.panePrompt, info: el.paneInfo };
  const current = views[el.sheet.dataset.view] || el.paneSetup;
  for (const p of Object.values(views)) p.hidden = isMobile() && p !== current;
}

function trapFocus(e) {
  if (e.key === 'Tab') {
    const nodes = [...el.sheet.querySelectorAll('button, input, select, textarea, a[href]')]
      .filter((n) => !n.disabled && n.offsetParent !== null);
    if (!nodes.length) return;
    const first = nodes[0], last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
}

el.dirBtn.addEventListener('click', () => toggleDir());
el.mobInfoBtn.addEventListener('click', () => openSheet('info', el.mobInfoBtn));
el.setupBtn.addEventListener('click', () => openSheet('setup', el.setupBtn));
el.mobPromptBtn.addEventListener('click', () => openSheet('prompt', el.mobPromptBtn));
el.mobGenBtn.addEventListener('click', () => {
  if (el.mobGenBtn.disabled) return;
  generate();
});
for (const node of el.sheet.querySelectorAll('[data-close]')) {
  node.addEventListener('click', () => closeSheet());
}
for (const tab of el.sheet.querySelectorAll('.sheet-tab')) {
  tab.addEventListener('click', () => setSheetView(tab.dataset.view));
  tab.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const tabs = [...el.sheet.querySelectorAll('.sheet-tab')];
    const i = tabs.indexOf(tab);
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    setSheetView(next.dataset.view);
    next.focus();
  });
}
document.addEventListener('keydown', (e) => {
  if (el.sheet.hidden) return;
  if (e.key === 'Escape') { closeSheet(); return; }
  trapFocus(e);
});
MQ.addEventListener('change', mountForViewport);
window.addEventListener('resize', syncViewportVar);
el.dirBtn.addEventListener('click', () => setTimeout(syncViewportVar, 0));

// wiring
el.scanBtn.addEventListener('click', scan);
el.modelDir.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { scan(); if (isMobile()) toggleDir(false); }
  if (e.key === 'Escape' && isMobile()) toggleDir(false);
});
el.modelDir.addEventListener('input', updateDirLabel);
el.generateBtn.addEventListener('click', generate);
el.cancelBtn.addEventListener('click', cancel);
el.cleanBtn.addEventListener('click', clean);
el.decodeBtn.addEventListener('click', decodeLatent);
el.diceBtn.addEventListener('click', () => { el.seed.value = Math.floor(Math.random() * 2147483647); save(); });
el.loraScale.addEventListener('input', () => { el.loraScaleV.textContent = Number(el.loraScale.value).toFixed(2); });
el.denoise.addEventListener('input', () => { el.denoiseV.textContent = Number(el.denoise.value).toFixed(2); });
el.initFile.addEventListener('change', () => pickInit(el.initFile.files && el.initFile.files[0]));
el.maskFile.addEventListener('change', () => pickMask(el.maskFile.files && el.maskFile.files[0]));
el.clearInitBtn.addEventListener('click', clearInit);
el.clearMaskBtn.addEventListener('click', clearMask);
el.useLastBtn.addEventListener('click', useLastAsInit);
el.clearLog.addEventListener('click', () => { el.log.textContent = ''; });
el.noticeClose.addEventListener('click', clearNotice);
for (const node of [el.prompt, el.negative]) {
  node.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      if (!el.generateBtn.disabled) generate();
    }
  });
}
el.openOut.addEventListener('click', () => { if (lastImage) window.open('/api/image?path=' + encodeURIComponent(lastImage), '_blank'); });

// Watermark export: keep the original bytes when the toggle is off (the PNG tEXt block
// survives), otherwise re-encode the composited canvas so the marks are really in the pixels.
function exportName() {
  const seed = String(el.seed.value || '0').trim() || '0';
  return `infervk_${seed}_${el.result.width}x${el.result.height}.png`;
}

el.download.addEventListener('click', (e) => {
  if (!lastImg || !el.watermark.checked) return;
  e.preventDefault();
  const url = el.download.href;
  if (!el.result.toBlob) { window.open(url, '_blank'); return; }
  el.result.toBlob((blob) => {
    if (!blob) { window.open(url, '_blank'); return; }
    const obj = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = obj;
    a.download = exportName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(obj), 8000);
    log('导出带水印 PNG · ' + exportName());
  }, 'image/png');
});

el.watermark.addEventListener('change', () => { updateWmSpec(); save(); drawResult(); });

// ---------- terms ----------
function openTerms() {
  if (typeof el.terms.showModal === 'function') { if (!el.terms.open) el.terms.showModal(); }
  else el.terms.setAttribute('open', '');
}
function closeTerms() {
  if (typeof el.terms.close === 'function') el.terms.close();
  else el.terms.removeAttribute('open');
}
el.termsBtn.addEventListener('click', openTerms);
for (const node of el.terms.querySelectorAll('[data-terms-close]')) node.addEventListener('click', closeTerms);
el.terms.addEventListener('click', (e) => { if (e.target === el.terms) closeTerms(); });

// Web fonts decide the watermark metrics: redraw once Ubuntu Mono is ready.
function redrawWhenReady() {
  if (!document.fonts || !document.fonts.ready) return;
  document.fonts.ready.then(() => { updateWmSpec(); if (lastImg) drawResult(); });
}
redrawWhenReady();
for (const node of [el.modelDir, el.steps, el.cfg, el.seed, el.width, el.height, el.prompt, el.negative,
                    el.samplerSel, el.spacingSel, el.vpred, el.dynthresh, el.zsnr, el.loraScale,
                    el.denoise, el.maskFeather, el.maskInvert, el.wmStyle]) {
  node.addEventListener('change', () => { save(); updateWmSpec(); if (lastImg) drawResult(); });
}
for (const node of [el.clipLSel, el.clipGSel, el.vaeSel, el.loraSel]) {
  node.addEventListener('change', save);
}
el.unetSel.addEventListener('change', () => {
  el.vpred.checked = vpredFromModel(el.unetSel.value);
  save();
  updateWmSpec();
  if (lastImg) drawResult();
});
el.vaeSel.addEventListener('change', () => {
  if (el.decodeVae.value !== el.vaeSel.value) el.decodeVae.value = el.vaeSel.value;
  save();
});

mountForViewport();
bindSheetDrag();
restore();
updateWmSpec();
info();
setInterval(info, 5000);
if (!el.modelDir.value) el.modelDir.value = 'E:/ofc-data/noobai';
scan();
log('界面就绪');
