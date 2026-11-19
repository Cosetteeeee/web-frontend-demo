import rough from 'roughjs';
import { HEIGHT, WIDTH, locateFrame } from './engine.js';

/* ------------------------------------------------------------------ *
 * Palette / typography
 * ------------------------------------------------------------------ */

const COLORS = {
  paper: '#F5F1E6',
  paperDeep: '#ECE5D3',
  panel: '#FFFDF6',
  ink: '#2C2822',
  inkSoft: '#6C6353',
  inkFaint: '#9A9180',
  line: '#C3B9A2',
  rule: '#DED4BF',
  green: '#3D8C5A',
  greenDeep: '#245C3B',
  greenSoft: '#DCEBDD',
  amber: '#BC8128',
  amberSoft: '#F5E6C7',
  red: '#B2453A',
  redSoft: '#F4D9D4',
  blue: '#376A98',
  blueSoft: '#DCE7F3',
  violet: '#6B5796',
  violetSoft: '#E6E1F1',
};

const sans = (weight, size) =>
  `${weight} ${size}px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
const mono = (weight, size) =>
  `${weight} ${size}px "Cascadia Mono", "JetBrains Mono", ui-monospace, Consolas, monospace`;

const L = {
  margin: 96,
  topY: 96,
  ruleY: 128,
  msg: { x: 380, y: 152, w: 1160, h: 92 },
  lpsRow: { y: 396, h: 116 },
  text: { y: 286, h: 116 },
  pattern: { y: 506, h: 116 },
  table: { headY: 776, headH: 46, valueY: 822, valueH: 72, step: 120, cell: 108 },
  footerY: 934,
};

const SEED = { card: 101, badge: 307 };

/* ------------------------------------------------------------------ *
 * Small numeric helpers
 * ------------------------------------------------------------------ */

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => {
  const clamped = clamp01(t);
  return clamped * clamped * (3 - 2 * clamped);
};

function mixColor(from, to, amount) {
  const t = clamp01(amount);
  if (t === 0) return from;
  if (t === 1) return to;
  const a = Number.parseInt(from.slice(1), 16);
  const b = Number.parseInt(to.slice(1), 16);
  const channel = (shift) => Math.round(lerp((a >> shift) & 255, (b >> shift) & 255, t));
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

function numOr(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function lerpOr(a, b, t) {
  const an = numOr(a);
  const bn = numOr(b);
  if (an === null) return bn;
  if (bn === null) return an;
  return lerp(an, bn, t);
}

function fmtIdx(value) {
  const v = numOr(value);
  return v === null ? '?' : String(Math.round(v));
}

function pointerLabel(name, from, to) {
  const start = numOr(from);
  const end = numOr(to);
  if (end === null) return `${name} ?`;
  if (start === null || Math.round(start) === Math.round(end)) return `${name} ${Math.round(end)}`;
  return `${name} ${Math.round(start)} → ${Math.round(end)}`;
}

function normRange(value) {
  if (Array.isArray(value)) {
    const start = numOr(value[0]);
    const end = numOr(value[1]);
    if (start === null || end === null) return null;
    return { start: Math.min(start, end), end: Math.max(start, end) };
  }
  if (value && typeof value === 'object') {
    const start = numOr(value.start ?? value.from ?? value.begin);
    const end = numOr(value.end ?? value.to ?? value.stop);
    if (start === null || end === null) return null;
    return { start: Math.min(start, end), end: Math.max(start, end) };
  }
  return null;
}

function resolveAlignment(step) {
  if (!step || typeof step !== 'object') return null;
  const direct = numOr(step.alignment);
  if (direct !== null) return direct;
  const i = numOr(step.i);
  const j = numOr(step.j);
  if (i !== null && j !== null) return i - j;
  return null;
}

function stepIsSearch(step) {
  if (!step) return false;
  if (step.stage === 'search') return true;
  if (step.stage === 'lps') return false;
  return !String(step.op || '').startsWith('lps');
}

function stageMixOf(step) {
  return stepIsSearch(step) ? 1 : 0;
}

function fitStep(count, step, maxWidth) {
  if (!count) return step;
  return Math.min(step, maxWidth / count);
}

function gridStartX(count, step, cell) {
  const total = count * step;
  return (WIDTH - total) / 2 + (step - cell) / 2;
}

/* ------------------------------------------------------------------ *
 * Canvas helpers
 * ------------------------------------------------------------------ */

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function text(ctx, str, x, y, opts = {}) {
  if (str === undefined || str === null || str === '') return;
  const {
    size = 24,
    weight = 500,
    color = COLORS.ink,
    family = 'sans',
    align = 'left',
    baseline = 'alphabetic',
    alpha = 1,
    letterSpacing = 0,
  } = opts;
  if (alpha <= 0.004) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.fillStyle = color;
  ctx.font = family === 'mono' ? mono(weight, size) : sans(weight, size);
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (letterSpacing) ctx.letterSpacing = `${letterSpacing}px`;
  ctx.fillText(String(str), x, y);
  ctx.restore();
}

function measureText(ctx, str, font) {
  ctx.save();
  ctx.font = font;
  const width = ctx.measureText(String(str)).width;
  ctx.restore();
  return width;
}

function tokenize(str) {
  const out = [];
  let buffer = '';
  for (const ch of Array.from(String(str))) {
    if (/[A-Za-z0-9_[\]().,·=+\-*/%<>!:'"<>→←×]/.test(ch)) {
      buffer += ch;
    } else {
      if (buffer) {
        out.push(buffer);
        buffer = '';
      }
      out.push(ch);
    }
  }
  if (buffer) out.push(buffer);
  return out;
}

function wrapText(ctx, str, maxWidth, font, maxLines = 2) {
  if (str === undefined || str === null || str === '') return [];
  ctx.save();
  ctx.font = font;
  const lines = [];
  let line = '';
  for (const token of tokenize(str)) {
    const candidate = line + token;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = token;
    } else {
      line = candidate;
    }
    while (line.length > 1 && ctx.measureText(line).width > maxWidth) {
      let cut = line.length - 1;
      while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > maxWidth) cut -= 1;
      lines.push(line.slice(0, cut));
      line = line.slice(cut);
    }
  }
  ctx.restore();
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (last.length > 1 && measureText(ctx, `${last}…`, font) > maxWidth) {
    last = last.slice(0, -1);
  }
  kept[maxLines - 1] = `${last}…`;
  return kept;
}

function card(ctx, rc, x, y, w, h, opts = {}) {
  const {
    seed = SEED.card,
    stroke = COLORS.line,
    strokeWidth = 1.8,
    fill = null,
    alpha = 1,
    roughness = 0.9,
  } = opts;
  if (alpha <= 0.004) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  const options = { seed, roughness, bowing: 0.8, stroke, strokeWidth };
  if (fill) {
    options.fill = fill;
    options.fillStyle = 'solid';
  }
  rc.rectangle(x, y, w, h, options);
  ctx.restore();
}

function wash(ctx, x, y, w, h, opts = {}) {
  const { fill = COLORS.paperDeep, radius = 14, alpha = 1 } = opts;
  if (alpha <= 0.004) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.beginPath();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function hairline(ctx, x1, y1, x2, y2, opts = {}) {
  const { color = COLORS.line, width = 2, alpha = 1, dashed = null, cap = 'round' } = opts;
  if (alpha <= 0.004) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = cap;
  if (dashed) ctx.setLineDash(dashed);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function bracket(ctx, x1, x2, y, opts = {}) {
  const { color = COLORS.green, alpha = 1, tick = 9, dir = 1, width = 3, dashed = null } = opts;
  if (alpha <= 0.004 || x2 - x1 < 2) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash(dashed);
  ctx.beginPath();
  ctx.moveTo(x1, y - dir * tick);
  ctx.lineTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.lineTo(x2, y - dir * tick);
  ctx.stroke();
  ctx.restore();
}

function arrow(ctx, x1, y1, x2, y2, opts = {}) {
  const { color = COLORS.amber, alpha = 1, width = 2.6, head = 10, dashed = null } = opts;
  if (alpha <= 0.004) return;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;
  const ux = dx / len;
  const uy = dy / len;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash(dashed);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - ux * head * 0.85, y2 - uy * head * 0.85);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - ux * head + uy * head * 0.42, y2 - uy * head - ux * head * 0.42);
  ctx.lineTo(x2 - ux * head - uy * head * 0.42, y2 - uy * head + ux * head * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function arcArrow(ctx, x1, y1, x2, y2, opts = {}) {
  const { color = COLORS.amber, alpha = 1, width = 2.6, lift = 52, head = 9 } = opts;
  if (alpha <= 0.004) return;
  const midX = (x1 + x2) / 2;
  const topY = Math.min(y1, y2) - lift;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(midX, topY, x2, y2);
  ctx.stroke();
  ctx.restore();
  const angle = Math.atan2(y2 - topY, x2 - midX);
  const hx = Math.cos(angle);
  const hy = Math.sin(angle);
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - hx * head + hy * head * 0.5, y2 - hy * head - hx * head * 0.5);
  ctx.lineTo(x2 - hx * head - hy * head * 0.5, y2 - hy * head + hx * head * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function cellRect(ctx, x, y, w, h, ch, opts = {}) {
  const {
    fill = COLORS.panel,
    stroke = COLORS.line,
    textColor = COLORS.ink,
    alpha = 1,
    strokeWidth = 2,
    weight = 700,
    fontSize = Math.max(11, Math.min(w, h) * 0.48),
  } = opts;
  if (alpha <= 0.004) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.beginPath();
  roundRectPath(ctx, x, y, w, h, Math.min(18, w * 0.16, h * 0.2));
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = strokeWidth;
  ctx.stroke();
  ctx.restore();
  text(ctx, ch, x + w / 2, y + h / 2 + 1, {
    size: fontSize,
    weight,
    family: 'mono',
    color: textColor,
    align: 'center',
    baseline: 'middle',
    alpha,
  });
}

function cell(ctx, x, y, size, ch, opts = {}) {
  cellRect(ctx, x, y, size, size, ch, opts);
}

function pointerChip(ctx, rc, cx, y, label, color, alpha, seed) {
  const w = Math.max(46, measureText(ctx, label, mono(700, 17)) + 24);
  const h = 28;
  const x = cx - w / 2;
  wash(ctx, x, y, w, h, { fill: 'rgba(255,253,246,0.94)', radius: 9, alpha });
  card(ctx, rc, x, y, w, h, { seed, stroke: color, strokeWidth: 1.6, alpha, roughness: 0.6 });
  text(ctx, label, cx, y + h / 2 + 1, {
    size: 17,
    weight: 700,
    family: 'mono',
    color,
    align: 'center',
    baseline: 'middle',
    alpha,
  });
  return { x, y, w, h };
}

/* The engine reports the compared pair either as text/pattern cursors or as
 * two pattern indices (lps stage, where both sides live in the pattern). */
function resolveCompareEqual(step) {
  if (!step) return true;
  const pattern = String(step.pattern || '');
  const textValue = String(step.text || '');
  const indices = Array.isArray(step.comparedPatternIndices)
    ? step.comparedPatternIndices.map((value) => numOr(value)).filter((value) => value !== null)
    : [];

  if (!stepIsSearch(step) && indices.length >= 2) {
    return pattern[Math.round(indices[0])] === pattern[Math.round(indices[1])];
  }

  const textIndex = numOr(step.comparedTextIndex);
  const patternIndex =
    numOr(step.comparedPatternIndex) ?? (indices.length ? Math.round(indices[0]) : null);
  if (textIndex === null || patternIndex === null) return true;
  const a = textValue[textIndex];
  const b = pattern[patternIndex];
  if (a === undefined || b === undefined) return true;
  return a === b;
}

/* ------------------------------------------------------------------ *
 * Scene resolution (linear interpolation between prev/current snapshot)
 * ------------------------------------------------------------------ */

function buildScene(timeline, frame) {
  const steps = timeline && Array.isArray(timeline.steps) ? timeline.steps : [];
  if (!steps.length) return null;

  const loc = locateFrame(timeline, frame) || {};
  const index = Math.max(0, Math.min(steps.length - 1, Math.round(numOr(loc.stepIndex) ?? 0)));
  const cur = steps[index] || {};
  const prev = index > 0 ? steps[index - 1] || cur : cur;
  const stepDuration = Math.max(1, Math.round(numOr(loc.stepDuration) ?? 1));
  const stepFrame = Math.max(0, Math.min(stepDuration - 1, Math.round(numOr(loc.stepFrame) ?? 0)));
  const t = stepDuration <= 1 ? 1 : clamp01(stepFrame / (stepDuration - 1));

  const op = String(cur.op || '');
  const motion = ease(t);
  const mix = lerp(stageMixOf(prev), stageMixOf(cur), motion);

  const text = String(cur.text || '');
  const pattern = String(cur.pattern || '');
  const n = pattern.length;

  const alignPrev = resolveAlignment(prev);
  const alignCur = resolveAlignment(cur);
  const alignment = lerpOr(alignPrev, alignCur, motion) ?? 0;

  const i = lerpOr(prev.i, cur.i, motion);
  const j = lerpOr(prev.j, cur.j, motion);
  const k = lerpOr(prev.k, cur.k, motion);
  const len = lerpOr(prev.len, cur.len, motion);

  const comparisons = Math.round(lerpOr(prev.comparisons, cur.comparisons, t) ?? 0);
  const fallbacks = Math.round(lerpOr(prev.fallbacks, cur.fallbacks, t) ?? 0);
  const textAdvances = Math.round(lerpOr(prev.textAdvances, cur.textAdvances, t) ?? 0);

  const lpsPrev = Array.isArray(prev.lps) ? prev.lps : null;
  const lpsCur = Array.isArray(cur.lps) ? cur.lps : null;
  const lpsCount = Math.max(n, lpsPrev ? lpsPrev.length : 0, lpsCur ? lpsCur.length : 0);
  const lps = [];
  for (let idx = 0; idx < lpsCount; idx += 1) {
    const a = lpsPrev ? numOr(lpsPrev[idx]) : null;
    const b = lpsCur ? numOr(lpsCur[idx]) : null;
    if (a === null && b === null) lps.push({ value: null, alpha: 0 });
    else if (a === null) lps.push({ value: b, alpha: t });
    else if (b === null) lps.push({ value: a, alpha: 1 - t });
    else lps.push({ value: lerp(a, b, t), alpha: 1 });
  }

  const isResult = op === 'found' || op === 'notFound' || op === 'missed' || op === 'wrongMatch';

  const prevSearch = stepIsSearch(prev);
  const curSearch = stepIsSearch(cur);
  const searchI = prevSearch === curSearch ? i : curSearch ? numOr(cur.i) : null;
  const searchJ = prevSearch === curSearch ? j : curSearch ? numOr(cur.j) : null;

  let matchedStart = alignment;
  let matchedCount = Math.max(0, numOr(searchJ) ?? 0);
  if (op === 'found') {
    matchedStart = Math.round(numOr(alignCur) ?? alignment);
    matchedCount = n;
  } else if (isResult) {
    matchedCount = 0;
  }
  matchedStart = Math.max(-n, Math.min(Math.max(text.length, 0), matchedStart));
  matchedCount = Math.max(0, Math.min(matchedCount, text.length - Math.max(0, matchedStart)));

  const patMatched = Math.max(
    0,
    Math.min(n, lerp(numOr(len) ?? 0, numOr(searchJ) ?? 0, mix)),
  );

  const ctCur = numOr(cur.comparedTextIndex);
  const cpCur = numOr(cur.comparedPatternIndex);
  const ct = lerpOr(prev.comparedTextIndex, ctCur, motion);
  const cp = lerpOr(prev.comparedPatternIndex, cpCur, motion);

  const ringPattern = [];
  if (Array.isArray(cur.comparedPatternIndices)) {
    for (const value of cur.comparedPatternIndices) {
      const v = numOr(value);
      if (v !== null) ringPattern.push(v);
    }
  }
  if (!ringPattern.length && cpCur !== null) ringPattern.push(Math.round(cpCur));

  const compareEqual = resolveCompareEqual(cur);
  const compareActive =
    ctCur !== null ||
    cpCur !== null ||
    (Array.isArray(cur.comparedPatternIndices) && cur.comparedPatternIndices.length > 0);
  const kPrev = numOr(prev.k);
  const kTarget = numOr(cur.k);

  const referencedLps = numOr(cur.referencedLpsIndex);
  const writtenLps = numOr(cur.writtenLpsIndex);
  const skipped = numOr(cur.skippedTextIndex);
  const expected = numOr(cur.expectedMatchIndex);
  const claimed = normRange(cur.claimedMatchRange);
  const claimedStart = claimed ? Math.round(claimed.start) : null;

  const lpsNow = lpsCur ? numOr(lpsCur[Math.round(numOr(j) ?? 0)]) : null;
  const retained = numOr(cur.retainedLength) ?? lpsNow;
  const shift = numOr(cur.shiftBy);

  let result = null;
  if (op === 'found') {
    result = { tone: 'green', label: `匹配成功 · 起点 ${fmtIdx(numOr(alignCur) ?? matchedStart)}` };
  } else if (op === 'notFound') {
    result = { tone: 'red', label: '未找到 · 返回 -1' };
  } else if (op === 'missed') {
    result = {
      tone: 'red',
      label: expected === null ? '漏配 · 真实起点被跳过' : `漏配 · 真实起点是 ${fmtIdx(expected)}`,
    };
  } else if (op === 'wrongMatch') {
    result = {
      tone: 'red',
      label: claimedStart === null ? '误报匹配' : `误报 · 声称起点 ${fmtIdx(claimedStart)}`,
    };
  }

  const message = String(cur.message || prev.message || '');

  return {
    steps,
    index,
    totalSteps: steps.length,
    stepDuration,
    stepFrame,
    t,
    op,
    stage: stepIsSearch(cur) ? 'search' : 'lps',
    mix,
    text,
    pattern,
    n,
    alignment,
    alignPrev,
    alignCur,
    i,
    j,
    searchI,
    searchJ,
    searchILabel: pointerLabel('i', prevSearch ? prev.i : cur.i, cur.i),
    searchJLabel: pointerLabel('j', prevSearch ? prev.j : cur.j, cur.j),
    lpsKLabel: pointerLabel('k', prevSearch === curSearch ? prev.i : cur.i, cur.i),
    lpsLenLabel: pointerLabel('len', prevSearch === curSearch ? prev.k : cur.k, cur.k),
    k,
    len,
    comparisons,
    fallbacks,
    textAdvances,
    lps,
    patMatched,
    matchedStart,
    matchedCount,
    ct,
    cp,
    ctCur,
    cpCur,
    ringPattern,
    compareEqual,
    compareActive,
    kPrev,
    kTarget,
    referencedLps,
    writtenLps,
    skipped,
    expected,
    claimedStart,
    retained,
    shift,
    isResult,
    result,
    message,
  };
}

/* ------------------------------------------------------------------ *
 * Paint sections
 * ------------------------------------------------------------------ */

function drawBackdrop(ctx) {
  ctx.save();
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = COLORS.rule;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(L.margin, L.ruleY);
  ctx.lineTo(WIDTH - L.margin, L.ruleY);
  ctx.stroke();
  ctx.restore();
}

function fitHeaderString(ctx, str, maxWidth, baseSize, minSize = 15) {
  let size = baseSize;
  let width = measureText(ctx, str, mono(600, size));
  if (width > maxWidth) {
    size = Math.max(minSize, Math.floor((baseSize * maxWidth) / width));
    width = measureText(ctx, str, mono(600, size));
  }
  let value = str;
  if (width > maxWidth) {
    let keep = str.length;
    while (keep > 2 && measureText(ctx, `${str.slice(0, keep - 1)}…`, mono(600, size)) > maxWidth) {
      keep -= 1;
    }
    value = `${str.slice(0, Math.max(2, keep - 1))}…`;
    width = measureText(ctx, value, mono(600, size));
  }
  return { value, size, width };
}

function drawTopBar(ctx, s) {
  const y = L.topY;

  text(ctx, 'text', L.margin, y, {
    size: 20,
    weight: 600,
    color: COLORS.inkFaint,
    letterSpacing: 1,
  });
  const labelW = measureText(ctx, 'text', sans(600, 20));
  text(ctx, '=', L.margin + labelW + 14, y, { size: 20, weight: 500, color: COLORS.inkFaint });
  const left = fitHeaderString(ctx, s.text ? `"${s.text}"` : '""', 520, 27);
  text(ctx, left.value, L.margin + labelW + 40, y, {
    size: left.size,
    weight: 600,
    family: 'mono',
    color: s.text ? COLORS.ink : COLORS.inkFaint,
  });

  const right = WIDTH - L.margin;
  const patternValue = fitHeaderString(ctx, s.pattern ? `"${s.pattern}"` : '""', 470, 27);
  text(ctx, patternValue.value, right, y, {
    size: patternValue.size,
    weight: 600,
    family: 'mono',
    color: s.pattern ? COLORS.ink : COLORS.inkFaint,
    align: 'right',
  });
  text(ctx, 'pattern =', right - patternValue.width - 14, y, {
    size: 20,
    weight: 600,
    color: COLORS.inkFaint,
    align: 'right',
    letterSpacing: 1,
  });

  const segments = [
    { label: '1 · build lps', weight: 1 - s.mix },
    { label: '2 · search', weight: s.mix },
  ];
  const widths = segments.map((seg) => measureText(ctx, seg.label, sans(700, 22)));
  const gap = 60;
  let x = WIDTH / 2 - (widths[0] + widths[1] + gap) / 2;
  segments.forEach((seg, idx) => {
    const active = seg.weight > 0.5;
    const alpha = 0.32 + 0.68 * seg.weight;
    text(ctx, seg.label, x, y, {
      size: 22,
      weight: active ? 700 : 500,
      color: active ? COLORS.ink : COLORS.inkFaint,
      alpha,
    });
    if (seg.weight > 0.08) {
      const w = widths[idx];
      const baseline = y + 14;
      hairline(ctx, x, baseline, x + w, baseline, {
        color: idx === 0 ? COLORS.amber : COLORS.green,
        width: 3,
        alpha: seg.weight,
      });
    }
    x += widths[idx] + gap;
  });
}

function drawMessage(ctx, s) {
  const { x, y, w, h } = L.msg;
  ctx.save();
  ctx.beginPath();
  roundRectPath(ctx, x, y, w, h, 20);
  ctx.fillStyle = COLORS.panel;
  ctx.globalAlpha = 0.72;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(150, 139, 118, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  const msgText = s.message || '—';
  const maxWidth = w - 120;
  let chosen = null;
  for (const size of [26, 24, 22, 20]) {
    const lines = wrapText(ctx, msgText, maxWidth, sans(500, size), 2);
    const lineHeight = Math.round(size * 1.35);
    if (lines.length > 0 && !lines[lines.length - 1].endsWith('…')) {
      chosen = { size, lines, lineHeight };
      break;
    }
  }
  if (!chosen) {
    chosen = { size: 20, lines: wrapText(ctx, msgText, maxWidth, sans(500, 20), 2), lineHeight: 27 };
  }
  const total = chosen.lines.length * chosen.lineHeight;
  const startY = y + h / 2 - total / 2 + chosen.size * 0.82;
  chosen.lines.forEach((line, idx) => {
    text(ctx, line, WIDTH / 2, startY + idx * chosen.lineHeight, {
      size: chosen.size,
      weight: 500,
      color: COLORS.inkSoft,
      align: 'center',
    });
  });
}

function drawStage(ctx, rc, s) {
  const n = s.n;
  const textLen = s.text.length;
  const mix = s.mix;

  const lpsStepRaw = fitStep(n, 138, 1560);
  const lpsCell = Math.min(L.lpsRow.h, lpsStepRaw * 0.84);
  const lpsX = gridStartX(n, lpsStepRaw, lpsCell);

  const textStep = fitStep(Math.max(textLen, 1), 138, 1600);
  const textCell = Math.min(L.text.h, textStep * 0.84);
  const textX0 = gridStartX(Math.max(textLen, 1), textStep, textCell);
  const textY = L.text.y;

  const patStep = lerp(lpsStepRaw, textStep, mix);
  const patCell = lerp(n ? lpsCell : L.pattern.h, textCell, mix);
  const patY = lerp(L.lpsRow.y, L.pattern.y, mix);
  const rawPatX = lerp(lpsX, textX0 + s.alignment * textStep, mix);
  const maxPatX = Math.max(L.margin, WIDTH - L.margin - n * patStep);
  const patX = n ? Math.min(Math.max(rawPatX, L.margin), maxPatX) : rawPatX;
  const patBottom = patY + patCell;

  const textAlpha = clamp01(mix);
  const bogusClaim = s.op === 'wrongMatch' || s.op === 'missed';
  const lpsAlpha = clamp01(1 - mix * 12);
  const failing = s.op === 'lpsZero' || s.op === 'lpsCompare' || s.op === 'searchFallback';
  const comparisonTone =
    s.op === 'lpsExtend' || s.op === 'searchAdvance'
      ? COLORS.green
      : failing || !s.compareEqual
        ? COLORS.red
        : COLORS.green;
  const comparisonFill = comparisonTone === COLORS.green ? COLORS.greenSoft : COLORS.redSoft;
  const comparisonInk = comparisonTone === COLORS.green ? COLORS.greenDeep : COLORS.red;

  /* ---------------- text row (search stage) ---------------- */
  if (textLen === 0 && mix > 0.02) {
    text(ctx, '（空文本：没有可比较的字符）', WIDTH / 2, textY + 44, {
      size: 26,
      weight: 500,
      color: COLORS.inkFaint,
      align: 'center',
      alpha: textAlpha,
    });
  }

  for (let ti = 0; ti < textLen; ti += 1) {
    const x = textX0 + ti * textStep;
    let fill = COLORS.panel;
    let stroke = COLORS.line;
    let inkColor = COLORS.ink;
    const matchCoverage = clamp01(
      Math.min(ti + 1, s.matchedStart + s.matchedCount) - Math.max(ti, s.matchedStart),
    );
    if (matchCoverage > 0) {
      fill = mixColor(COLORS.panel, COLORS.greenSoft, matchCoverage);
      stroke = mixColor(COLORS.line, COLORS.green, matchCoverage);
      inkColor = mixColor(COLORS.ink, COLORS.greenDeep, matchCoverage);
    }
    const compared =
      !s.isResult && s.compareActive && s.ctCur !== null && Math.round(s.ctCur) === ti && mix > 0.55;
    if (compared) {
      fill = comparisonFill;
      stroke = comparisonTone;
      inkColor = comparisonInk;
    }
    if (bogusClaim && s.claimedStart !== null && s.n > 0 && ti >= s.claimedStart && ti < s.claimedStart + s.n) {
      fill = COLORS.redSoft;
      stroke = COLORS.red;
      inkColor = COLORS.red;
    }
    if (s.skipped !== null && Math.round(s.skipped) === ti) {
      fill = COLORS.redSoft;
      stroke = COLORS.red;
      inkColor = COLORS.red;
    }
    cell(ctx, x, textY, textCell, s.text[ti], {
      fill,
      stroke,
      textColor: inkColor,
      alpha: textAlpha,
    });
    if (s.skipped !== null && Math.round(s.skipped) === ti) {
      const cx = x + textCell - 15;
      const cy = textY + 15;
      hairline(ctx, cx - 7, cy - 7, cx + 7, cy + 7, {
        color: COLORS.red,
        width: 2.8,
        alpha: textAlpha,
      });
      hairline(ctx, cx + 7, cy - 7, cx - 7, cy + 7, {
        color: COLORS.red,
        width: 2.8,
        alpha: textAlpha,
      });
    }
  }

  if (s.matchedCount > 0 && textLen) {
    const first = Math.max(0, Math.min(textLen - 1, s.matchedStart));
    const last = Math.max(0, Math.min(textLen - 1, s.matchedStart + s.matchedCount - 1));
    if (last >= first) {
      const x1 = textX0 + first * textStep;
      const x2 = textX0 + last * textStep + textCell;
      hairline(ctx, x1, textY + textCell + 12, x2, textY + textCell + 12, {
        color: COLORS.green,
        width: 5,
        alpha: textAlpha,
        cap: 'butt',
      });
    }
  }

  /* ---------------- i pointer / result bracket ---------------- */
  const textBottom = textY + textCell;
  const iChipY = textBottom + 8;

  if (!s.isResult && s.searchI !== null && mix > 0.25 && textLen > 0) {
    const position = Math.max(0, Math.min(textLen - 1, s.searchI));
    const cx = textX0 + position * textStep + textCell / 2;
    hairline(ctx, cx, textBottom, cx, iChipY, {
      color: COLORS.blue,
      width: 2,
      alpha: textAlpha,
    });
    pointerChip(ctx, rc, cx, iChipY, s.searchILabel, COLORS.blue, textAlpha, SEED.badge + 11);
    if (s.op === 'searchFallback') {
      text(ctx, 'i 不动', cx - 34, iChipY + 20, {
        size: 17,
        weight: 700,
        color: COLORS.green,
        align: 'right',
        alpha: textAlpha,
      });
    }
  }

  if (s.isResult) {
    const y = textBottom + 22;
    if (s.op === 'found') {
      const first = Math.max(0, Math.min(textLen - 1, s.matchedStart));
      const last = Math.max(0, Math.min(textLen - 1, s.matchedStart + s.matchedCount - 1));
      const x1 = textX0 + first * textStep + (textStep - textCell) / 2;
      const x2 = textX0 + last * textStep + (textStep + textCell) / 2;
      bracket(ctx, x1, x2, y, { color: COLORS.green, tick: 10, dir: -1, width: 4 });
      text(ctx, `匹配区间 [${s.matchedStart}, ${s.matchedStart + s.matchedCount - 1}]`, x1 + 14, y + 36, {
        size: 20,
        weight: 700,
        family: 'mono',
        color: COLORS.green,
      });
    } else if (s.op === 'notFound') {
      const x1 = textX0 + (textStep - textCell) / 2;
      const x2 = textX0 + Math.max(0, textLen - 1) * textStep + (textStep + textCell) / 2;
      bracket(ctx, x1, x2, y, { color: COLORS.red, tick: 10, dir: -1, width: 3.4, dashed: [10, 8] });
      text(ctx, '扫描完整个主串 · 没有任何对齐成功', x1 + 14, y + 36, {
        size: 20,
        weight: 700,
        color: COLORS.red,
      });
    } else {
      let slot = 0;
      if (s.claimedStart !== null && textLen > 0) {
        const first = Math.max(0, Math.min(textLen - 1, s.claimedStart));
        const last = Math.max(0, Math.min(textLen - 1, s.claimedStart + Math.max(s.n, 1) - 1));
        const x1 = textX0 + first * textStep + (textStep - textCell) / 2;
        const x2 = textX0 + last * textStep + (textStep + textCell) / 2;
        const yc = y + slot * 50;
        bracket(ctx, x1, x2, yc, { color: COLORS.red, tick: 10, dir: -1, width: 3.6 });
        text(ctx, `声称的窗口 [${s.claimedStart}, ${s.claimedStart + Math.max(s.n, 1) - 1}]`, x1 + 14, yc + 26, {
          size: 18,
          weight: 700,
          family: 'mono',
          color: COLORS.red,
        });
        slot += 1;
      }
      if (s.expected !== null && textLen > 0) {
        const ce = Math.round(s.expected);
        if (ce >= 0 && ce < textLen) {
          const first = Math.max(0, Math.min(textLen - 1, ce));
          const last = Math.max(0, Math.min(textLen - 1, ce + Math.max(s.n, 1) - 1));
          const x1 = textX0 + first * textStep + (textStep - textCell) / 2;
          const x2 = textX0 + last * textStep + (textStep + textCell) / 2;
          const ye = y + slot * 50;
          bracket(ctx, x1, x2, ye, { color: COLORS.green, tick: 10, dir: -1, width: 3, dashed: [9, 7] });
          text(ctx, `真实匹配区间 [${ce}, ${ce + Math.max(s.n, 1) - 1}]`, x1 + 14, ye + 26, {
            size: 18,
            weight: 700,
            family: 'mono',
            color: COLORS.green,
          });
        }
      }
    }
  }

  /* ---------------- comparison connector ---------------- */
  const compareAlpha =
    textAlpha * (s.compareActive ? Math.min(1, 0.45 + 0.55 * s.t) : clamp01(1 - s.t * 2.2));
  if (!s.isResult && s.ct !== null && s.cp !== null && mix > 0.2 && compareAlpha > 0.02) {
    const textPosition = Math.max(0, Math.min(textLen - 1, s.ct));
    const patternPosition = Math.max(0, Math.min(n - 1, s.cp));
    const tx = textX0 + textPosition * textStep + textCell / 2;
    const px = patX + patternPosition * patStep + patCell / 2;
    const yTop = textBottom;
    const yBottom = patY;
    if (yBottom > yTop + 8) {
      const tone = s.op === 'searchCompare' ? COLORS.amber : s.compareEqual ? COLORS.green : COLORS.red;
      if (Math.abs(px - tx) < 2) {
        hairline(ctx, tx, yTop, px, yBottom, {
          color: tone,
          width: 2.4,
          alpha: compareAlpha,
          dashed: [9, 8],
        });
      } else {
        hairline(ctx, tx, yTop, tx, yTop + 24, { color: tone, width: 2.4, alpha: compareAlpha, dashed: [9, 8] });
        hairline(ctx, px, yBottom - 24, px, yBottom, { color: tone, width: 2.4, alpha: compareAlpha, dashed: [9, 8] });
        hairline(ctx, tx, yTop + 24, px, yBottom - 24, {
          color: tone,
          width: 2.4,
          alpha: compareAlpha,
          dashed: [9, 8],
        });
      }
      const badgeCx = (tx + px) / 2;
      const badgeCy = yBottom - 30;
      const equal = s.compareEqual;
      const boxTone = equal ? COLORS.green : COLORS.red;
      wash(ctx, badgeCx - 22, badgeCy - 22, 44, 44, {
        fill: equal ? COLORS.greenSoft : COLORS.redSoft,
        radius: 13,
        alpha: compareAlpha,
      });
      ctx.save();
      ctx.globalAlpha = clamp01(compareAlpha) * 0.8;
      ctx.strokeStyle = boxTone;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      roundRectPath(ctx, badgeCx - 22, badgeCy - 22, 44, 44, 13);
      ctx.stroke();
      ctx.restore();
      text(ctx, equal ? '=' : '≠', badgeCx, badgeCy + 1, {
        size: 28,
        weight: 700,
        family: 'mono',
        color: boxTone,
        align: 'center',
        baseline: 'middle',
        alpha: compareAlpha,
      });
    }
  }

  /* ---------------- retain bracket ---------------- */
  if (s.retained !== null && Math.round(s.retained) > 0 && mix > 0.3 && !s.isResult) {
    const count = Math.round(s.retained);
    const start = Math.max(0, s.alignment);
    if (start + count <= textLen && textLen > 0) {
      const x1 = textX0 + start * textStep;
      const x2 = textX0 + (start + count - 1) * textStep + textCell;
      const y = patY - 14;
      bracket(ctx, x1, x2, y, { color: COLORS.amber, tick: 8, dir: -1, width: 2.6, alpha: textAlpha });
      text(ctx, `复用 ${count} 个字符`, (x1 + x2) / 2, y - 12, {
        size: 17,
        weight: 700,
        color: COLORS.amber,
        align: 'center',
        alpha: textAlpha,
      });
    }
  }

  /* ---------------- pattern row ---------------- */
  for (let pi = 0; pi < n; pi += 1) {
    const x = patX + pi * patStep;
    let fill = COLORS.panel;
    let stroke = COLORS.line;
    let inkColor = COLORS.ink;
    const matchCoverage = clamp01(s.patMatched - pi);
    if (matchCoverage > 0) {
      fill = mixColor(COLORS.panel, COLORS.greenSoft, matchCoverage);
      stroke = mixColor(COLORS.line, COLORS.green, matchCoverage);
      inkColor = mixColor(COLORS.ink, COLORS.greenDeep, matchCoverage);
    }
    if (s.ringPattern.includes(pi)) {
      fill = comparisonFill;
      stroke = comparisonTone;
      inkColor = comparisonInk;
    }
    cell(ctx, x, patY, patCell, s.pattern[pi], {
      fill,
      stroke,
      textColor: inkColor,
    });
  }

  if (n === 0) {
    text(ctx, '（空模式串：无法匹配）', WIDTH / 2, patY + 40, {
      size: 24,
      weight: 500,
      color: COLORS.inkFaint,
      align: 'center',
    });
  }

  /* ---------------- i/j/k pointers ---------------- */
  const jChipY = patBottom + 10;
  const searchActive = mix > 0.5;
  if (searchActive && !s.isResult) {
    if (s.searchJ !== null && n > 0) {
      const position = Math.max(0, Math.min(n - 1, s.searchJ));
      const cx = patX + position * patStep + patCell / 2;
      hairline(ctx, cx, patBottom, cx, jChipY, { color: COLORS.blue, width: 2 });
      pointerChip(ctx, rc, cx, jChipY, s.searchJLabel, COLORS.blue, 1, SEED.badge + 12);
    }
  } else if (s.i !== null && n > 0 && lpsAlpha > 0.02) {
    const position = Math.max(0, Math.min(n - 1, s.i));
    const cx = patX + position * patStep + patCell / 2;
    hairline(ctx, cx, patBottom, cx, jChipY, { color: COLORS.blue, width: 2, alpha: lpsAlpha });
    pointerChip(ctx, rc, cx, jChipY, s.lpsKLabel, COLORS.blue, lpsAlpha, SEED.badge + 12);
  }

  const kChipY = jChipY + 34;
  if (s.k !== null && lpsAlpha > 0.02 && n > 0) {
    const position = Math.max(0, Math.min(n - 1, s.k));
    const cx = patX + position * patStep + patCell / 2;
    hairline(ctx, cx, patBottom, cx, kChipY, { color: COLORS.amber, width: 2, alpha: lpsAlpha });
    pointerChip(ctx, rc, cx, kChipY, s.lpsLenLabel, COLORS.amber, lpsAlpha, SEED.badge + 13);
  }

  /* ---------------- lps prefix length bracket ---------------- */
  if (lpsAlpha > 0.02 && s.len !== null && n > 0) {
    const count = Math.max(0, Math.min(n, s.len));
    const y = patY - 40;
    const bracketX1 = patX;
    if (count > 0) {
      const x2 = patX + Math.max(0, (count - 1) * patStep + patCell);
      hairline(ctx, bracketX1, y, x2, y, { color: COLORS.amber, width: 2.4, alpha: lpsAlpha });
      hairline(ctx, bracketX1, y, bracketX1, y + 9, { color: COLORS.amber, width: 2.4, alpha: lpsAlpha });
      hairline(ctx, x2, y, x2, y + 9, { color: COLORS.amber, width: 2.4, alpha: lpsAlpha });
    }
    text(ctx, `len = ${Math.round(s.len)}`, bracketX1 - 12, y + 2, {
      size: 18,
      weight: 700,
      family: 'mono',
      color: COLORS.amber,
      align: 'right',
      alpha: lpsAlpha,
    });
  }

  /* ---------------- lps fallback arc ---------------- */
  if (s.op === 'lpsFallback' && s.referencedLps !== null && s.kPrev !== null && lpsAlpha > 0.02 && n > 0) {
    const fromK = Math.max(0, Math.min(n - 1, Math.round(s.kPrev)));
    const toK = Math.max(0, Math.min(n - 1, Math.round(s.k)));
    const toPosition = Math.max(0, Math.min(n - 1, s.k));
    const targetK = s.kTarget === null ? toK : Math.round(s.kTarget);
    const ax1 = patX + fromK * patStep + patCell / 2;
    const ax2 = patX + toPosition * patStep + patCell / 2;
    if (Math.abs(ax2 - ax1) > 6) {
      arcArrow(ctx, ax1, patY - 8, ax2, patY - 8, {
        color: COLORS.amber,
        alpha: lpsAlpha,
        lift: 46,
        width: 2.4,
      });
      text(ctx, `len = LPS[${Math.round(s.referencedLps)}] = ${targetK}`, (ax1 + ax2) / 2, patY - 62, {
        size: 17,
        weight: 700,
        family: 'mono',
        color: COLORS.amber,
        align: 'center',
        alpha: lpsAlpha,
      });
    }
  }

  /* ---------------- shift arrow ---------------- */
  if (s.shift !== null && Math.round(s.shift) > 0 && mix > 0.4 && !s.isResult) {
    const prevAlign = numOr(s.alignPrev) ?? s.alignment;
    const fromX = textX0 + prevAlign * textStep + textCell / 2;
    const toX = textX0 + s.alignment * textStep + textCell / 2;
    if (Math.abs(toX - fromX) > 12) {
      const y = patBottom + 42;
      arrow(ctx, fromX, y, toX, y, {
        color: COLORS.amber,
        width: 3,
        head: 12,
        alpha: textAlpha,
      });
      hairline(ctx, fromX, y - 8, fromX, y + 8, { color: COLORS.amber, width: 2, alpha: textAlpha });
      text(ctx, `shift ${Math.round(s.shift)} 格`, (fromX + toX) / 2, y + 20, {
        size: 17,
        weight: 700,
        family: 'mono',
        color: COLORS.amber,
        align: 'center',
        alpha: textAlpha,
      });
    }
  }
}

function drawFooter(ctx, s) {
  const y = L.footerY;
  if (s.result) {
    const color = s.result.tone === 'green' ? COLORS.green : COLORS.red;
    text(ctx, s.result.label, WIDTH / 2, y, {
      size: 26,
      weight: 700,
      color,
      align: 'center',
    });
    return;
  }
  if (s.mix < 0.6) return;
  const parts = [`比较 ${s.comparisons}`, `回退 ${s.fallbacks}`, `i 前进 ${s.textAdvances}`];
  if (s.retained !== null && Math.round(s.retained) > 0) parts.push(`复用 ${Math.round(s.retained)}`);
  if (s.shift !== null && Math.round(s.shift) > 0) parts.push(`平移 ${Math.round(s.shift)}`);
  text(ctx, parts.join('   ·   '), WIDTH / 2, y, {
    size: 21,
    weight: 500,
    color: COLORS.inkSoft,
    align: 'center',
  });
}

function drawTable(ctx, s) {
  const count = s.lps.length;
  const t = L.table;

  if (!count) {
    text(ctx, 'lps 尚未生成', L.margin, t.valueY, {
      size: 20,
      weight: 500,
      color: COLORS.inkFaint,
    });
    return;
  }

  const step = Math.min(t.step, 1500 / count);
  const cellW = Math.min(t.cell, step * 0.9);
  const x0 = gridStartX(count, step, cellW);

  text(ctx, 'lps / next', x0 - 28, t.valueY + t.valueH / 2, {
    size: 18,
    weight: 600,
    color: COLORS.inkFaint,
    align: 'right',
    baseline: 'middle',
    letterSpacing: 1,
  });

  for (let idx = 0; idx < count; idx += 1) {
    const x = x0 + idx * step;
    const isWritten = s.writtenLps !== null && Math.round(s.writtenLps) === idx;
    const isReferenced = s.referencedLps !== null && Math.round(s.referencedLps) === idx;
    const isK = s.mix < 0.5 && s.k !== null && Math.round(s.k) === idx;

    cellRect(ctx, x, t.headY, cellW, t.headH, String(idx), {
      fill: isWritten ? COLORS.greenSoft : COLORS.paperDeep,
      stroke: COLORS.line,
      textColor: isWritten ? COLORS.greenDeep : COLORS.inkSoft,
      strokeWidth: 1.4,
      weight: 600,
      fontSize: Math.max(14, Math.min(22, cellW * 0.2)),
    });
    const item = s.lps[idx];
    const alpha = item ? item.alpha : 0;
    const value = item && item.value !== null ? String(Math.round(item.value)) : '·';
    let fill = COLORS.panel;
    let stroke = COLORS.line;
    let inkColor = COLORS.ink;
    if (isWritten) {
      fill = COLORS.greenSoft;
      stroke = COLORS.green;
      inkColor = COLORS.greenDeep;
    } else if (isReferenced) {
      fill = COLORS.amberSoft;
      stroke = COLORS.amber;
      inkColor = COLORS.amber;
    }
    if (isK) {
      fill = COLORS.amberSoft;
      stroke = COLORS.amber;
      inkColor = COLORS.amber;
    }
    cellRect(ctx, x, t.valueY, cellW, t.valueH, value, {
      fill,
      stroke,
      textColor: alpha < 0.5 ? COLORS.inkFaint : inkColor,
      alpha: 0.35 + 0.65 * alpha,
      strokeWidth: 1.8,
      fontSize: Math.max(18, Math.min(34, cellW * 0.32)),
    });
  }
}

function drawEmptyState(ctx) {
  drawBackdrop(ctx);
  text(ctx, '暂无时间轴数据', WIDTH / 2, HEIGHT / 2, {
    size: 34,
    weight: 600,
    color: COLORS.inkFaint,
    align: 'center',
    baseline: 'middle',
  });
}

/* ------------------------------------------------------------------ *
 * Entry point
 * ------------------------------------------------------------------ */

export function drawFrame(canvas, timeline, frame) {
  if (!canvas || typeof canvas.getContext !== 'function') return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const scaleX = canvas.width / WIDTH;
  const scaleY = canvas.height / HEIGHT;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

  const scene = buildScene(timeline, frame);
  if (!scene) {
    drawEmptyState(ctx);
    return;
  }

  const rc = rough.canvas(canvas);
  drawBackdrop(ctx);
  drawTopBar(ctx, scene);
  drawMessage(ctx, scene);
  drawStage(ctx, rc, scene);
  drawTable(ctx, scene);
  drawFooter(ctx, scene);
}
