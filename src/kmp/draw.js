import { HEIGHT, WIDTH, locateFrame } from './engine.js';

/* ------------------------------------------------------------------ *
 * Palette / typography
 * ------------------------------------------------------------------ */

const COLORS = {
  paper: '#FFFFFF',
  paperDeep: '#F4F5F6',
  panel: '#FFFFFF',
  ink: '#17181A',
  inkSoft: '#55595F',
  inkFaint: '#9A9EA4',
  line: '#E1E3E6',
  rule: '#ECECEE',
  green: '#2E7D57',
  greenDeep: '#1F5C3F',
  greenSoft: '#E7F4EE',
  amber: '#B4771A',
  amberSoft: '#FBF2E2',
  red: '#C0453B',
  redSoft: '#FBECEA',
  blue: '#2F6BDA',
  blueSoft: '#EAF1FD',
  violet: '#5B57A6',
  violetSoft: '#EEEDF9',
};

const sans = (weight, size) =>
  `${weight} ${size}px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
const mono = (weight, size) =>
  `${weight} ${size}px "Cascadia Mono", "JetBrains Mono", ui-monospace, Consolas, monospace`;

const L = {
  margin: 104,
  topY: 86,
  ruleY: 118,
  msg: { x: 560, y: 122, w: 800, h: 62 },
  /* 两行各留出上/下 40px 放 i、j 标签，中间的 88px 只放比较连线与 = 徽标 */
  lpsRow: { y: 330, h: 96 },
  text: { y: 256, h: 96 },
  pattern: { y: 440, h: 96 },
  statusY: 626,
  table: { captionY: 664, headY: 676, headH: 30, valueY: 710, valueH: 56, step: 84, cell: 72 },
  footerY: 812,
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
  if (end === null) return `${name}=?`;
  if (start === null || Math.round(start) === Math.round(end)) return `${name}=${Math.round(end)}`;
  return `${name}=${Math.round(start)}→${Math.round(end)}`;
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

function card(ctx, x, y, w, h, opts = {}) {
  const {
    stroke = COLORS.line,
    strokeWidth = 1,
    fill = null,
    alpha = 1,
    radius = 10,
  } = opts;
  if (alpha <= 0.004) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.beginPath();
  roundRectPath(ctx, x, y, w, h, radius);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (strokeWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth;
    ctx.stroke();
  }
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
    strokeWidth = 1,
    weight = 600,
    fontSize = Math.max(11, Math.min(w, h) * 0.42),
  } = opts;
  if (alpha <= 0.004) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.beginPath();
  roundRectPath(ctx, x, y, w, h, Math.min(12, w * 0.14, h * 0.18));
  ctx.fillStyle = fill;
  ctx.fill();
  if (strokeWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth;
    ctx.stroke();
  }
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

function markerDot(ctx, x, y, color, alpha, r = 3) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function pointerChip(ctx, cx, y, label, color, alpha) {
  const w = Math.max(38, measureText(ctx, label, mono(600, 14)) + 20);
  const h = 24;
  const x = cx - w / 2;
  card(ctx, x, y, w, h, { stroke: color, strokeWidth: 1, fill: COLORS.paper, alpha, radius: 999 });
  text(ctx, label, cx, y + h / 2 + 1, {
    size: 14,
    weight: 600,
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

/* 画布里的步骤说明用中文：引擎里的 message 仍保留英文给日志面板。 */
export function zhMessage(step, text, pattern) {
  if (!step) return '';
  const t = String(text || '');
  const p = String(pattern || '');
  const ch = (str, idx) => {
    const n = numOr(idx);
    return n !== null && n >= 0 && n < str.length ? str[Math.round(n)] : '?';
  };
  const i = numOr(step.i);
  const k = numOr(step.k);
  const j = numOr(step.j);
  const w = numOr(step.writtenLpsIndex);
  const ref = numOr(step.referencedLpsIndex);
  const retained = numOr(step.retainedLength);
  const skipped = numOr(step.skippedTextIndex);
  const expected = numOr(step.expectedMatchIndex);
  const ct = numOr(step.comparedTextIndex);
  const cp = numOr(step.comparedPatternIndex);
  const claimed = normRange(step.claimedMatchRange);

  switch (step.op) {
    case 'lpsInit':
      return w === null
        ? '初始化 lps[0] = 0，候选前缀长度 k = 0，待处理下标 i = 1。'
        : `初始化：lps[0] = 0，k = 0，i = ${fmtIdx(i)}。`;
    case 'lpsReady':
      return 'lps 构造完成，下面进入匹配阶段。';
    case 'lpsExtend':
      return `pattern[${fmtIdx(w)}] = "${ch(p, w)}" 与 pattern[${fmtIdx(cp)}] = "${ch(p, cp)}" 相等，前缀延长：lps[${fmtIdx(w)}] = ${fmtIdx(k)}。`;
    case 'lpsCompare':
      return `pattern[${fmtIdx(i)}] = "${ch(p, i)}" 与 pattern[${fmtIdx(k)}] = "${ch(p, k)}" 不相等，且 k = ${fmtIdx(k)} > 0，候选前缀无法延长。`;
    case 'lpsFallback':
      return `沿前缀链回退：k = lps[${fmtIdx(ref)}] = ${fmtIdx(retained)}，i 保持在 ${fmtIdx(i)}。`;
    case 'lpsZero':
      return `pattern[${fmtIdx(w)}] = "${ch(p, w)}" 与 pattern[0] = "${ch(p, 0)}" 不相等且 k = 0，所以 lps[${fmtIdx(w)}] = 0。`;
    case 'searchInit':
      return '从 i = 0、j = 0 开始扫描：模式串第 0 位与文本第 0 位对齐。';
    case 'searchCompare': {
      const equal = ch(t, ct) === ch(p, cp);
      return `比较 text[${fmtIdx(ct)}] = "${ch(t, ct)}" 与 pattern[${fmtIdx(cp)}] = "${ch(p, cp)}"：${equal ? '相等，两个指针都前进' : '不相等'}。`;
    }
    case 'searchAdvance':
      return `匹配 pattern[${fmtIdx(j - 1)}]，两个指针前进：i = ${fmtIdx(i)}，j = ${fmtIdx(j)}。`;
    case 'searchFallback':
      return `失配回退：j = lps[${fmtIdx(ref)}] = ${fmtIdx(retained)}，i 保持 ${fmtIdx(i)} 不动。`;
    case 'bugAdvance':
      return `缺陷：回退后又执行 i += 1，text[${fmtIdx(skipped)}] 再也不会被比较。`;
    case 'searchSkip':
      return `text[${fmtIdx(skipped)}] = "${ch(t, skipped)}" 不能作为起点，i 移到 ${fmtIdx(i)}。`;
    case 'found': {
      const start = claimed ? claimed.start : numOr(step.alignment);
      const from = start === null ? 0 : start;
      const to = from + p.length - 1;
      return `匹配成功：text[${from}..${to}] = "${t.slice(from, to + 1)}"，起点是文本下标 ${from}。`;
    }
    case 'notFound':
      return '扫描结束：模式串没有出现在文本中。';
    case 'missed':
      return `缺陷版本漏掉了真实起点 ${fmtIdx(expected)}。`;
    case 'wrongMatch':
      return `缺陷版本误报匹配，声称起点 ${fmtIdx(claimed ? claimed.start : null)}。`;
    default:
      return '';
  }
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
  /* 参考站实测：颜色/高亮在 1 帧内翻转，位移与淡入约 380-420ms 完成，其余时间静止。
     这里把插值压缩到每步前 40%（约 0.4s）并用 ease-out 收尾，形成「快过渡 + 停顿」的节奏。 */
  const transitionFrames = Math.max(3, Math.round(stepDuration * 0.55));
  const t = stepDuration <= 1 ? 1 : clamp01(stepFrame / transitionFrames);

  const op = String(cur.op || '');
  /* 两端慢、中段快，接近 PPT「平滑」的位移手感 */
  const motion = t < 0.5 ? 4 * t ** 3 : 1 - ((-2 * t + 2) ** 3) / 2;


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
    matchedStart = 0;
    matchedCount = 0;
  }
  matchedStart = Math.max(-n, Math.min(Math.max(text.length, 0), matchedStart));
  matchedCount = Math.max(0, Math.min(matchedCount, text.length - Math.max(0, matchedStart)));

  const patMatchedRaw = Math.max(
    0,
    Math.min(n, lerp(numOr(len) ?? 0, numOr(searchJ) ?? 0, mix)),
  );
  /* 结果页不保留残余绿色：成功全绿，失败全白 */
  const patMatched = isResult ? (op === 'found' ? n : 0) : patMatchedRaw;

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
    result = { tone: 'green', label: `匹配成功 · 起点 ${fmtIdx(numOr(alignCur) ?? matchedStart)}`, labelEn: `Match found · start ${fmtIdx(numOr(alignCur) ?? matchedStart)}` };
  } else if (op === 'notFound') {
    result = { tone: 'red', label: '未找到 · 返回 -1', labelEn: 'Not found · return -1' };
  } else if (op === 'missed') {
    result = {
      tone: 'red',
      label: expected === null ? '漏配 · 真实起点被跳过' : `漏配 · 真实起点是 ${fmtIdx(expected)}`,
      labelEn: expected === null ? 'Missed · the real start was skipped' : `Missed · real start ${fmtIdx(expected)}`,
    };
  } else if (op === 'wrongMatch') {
    result = {
      tone: 'red',
      label: claimedStart === null ? '误报匹配' : `误报 · 声称起点 ${fmtIdx(claimedStart)}`,
      labelEn: claimedStart === null ? 'False positive' : `False positive · claimed start ${fmtIdx(claimedStart)}`,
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
    messageZh: zhMessage(cur, text, pattern),
  };
}

/* ------------------------------------------------------------------ *
 * Paint sections
 * ------------------------------------------------------------------ */

function drawBackdrop(ctx, background = 'white') {
  ctx.save();
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  if (background === 'grid') {
    ctx.strokeStyle = 'rgba(58, 54, 51, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= WIDTH; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, HEIGHT); ctx.stroke();
    }
    for (let y = 0; y <= HEIGHT; y += 48) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WIDTH, y); ctx.stroke();
    }
  } else if (background === 'dots') {
    ctx.fillStyle = 'rgba(58, 54, 51, 0.10)';
    for (let x = 24; x <= WIDTH; x += 48) {
      for (let y = 24; y <= HEIGHT; y += 48) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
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
    size: 15,
    weight: 500,
    color: COLORS.inkFaint,
    letterSpacing: 0.6,
  });
  const labelW = measureText(ctx, 'text', sans(500, 15));
  text(ctx, '=', L.margin + labelW + 10, y, { size: 15, weight: 500, color: COLORS.inkFaint });
  const left = fitHeaderString(ctx, s.text ? `"${s.text}"` : '""', 520, 23);
  text(ctx, left.value, L.margin + labelW + 30, y, {
    size: left.size,
    weight: 600,
    family: 'mono',
    color: s.text ? COLORS.ink : COLORS.inkFaint,
  });

  const right = WIDTH - L.margin;
  const patternValue = fitHeaderString(ctx, s.pattern ? `"${s.pattern}"` : '""', 470, 23);
  text(ctx, patternValue.value, right, y, {
    size: patternValue.size,
    weight: 600,
    family: 'mono',
    color: s.pattern ? COLORS.ink : COLORS.inkFaint,
    align: 'right',
  });
  text(ctx, 'pattern =', right - patternValue.width - 10, y, {
    size: 15,
    weight: 500,
    color: COLORS.inkFaint,
    align: 'right',
    letterSpacing: 0.6,
  });

  const segments = [
    { label: s.lang === 'en' ? '1 · build lps' : '1 · 构造 lps', weight: 1 - s.mix },
    { label: s.lang === 'en' ? '2 · search' : '2 · 匹配', weight: s.mix },
  ];
  const widths = segments.map((seg) => measureText(ctx, seg.label, sans(600, 17)));
  const gap = 44;
  let x = WIDTH / 2 - (widths[0] + widths[1] + gap) / 2;
  segments.forEach((seg, idx) => {
    const active = seg.weight > 0.5;
    const alpha = 0.45 + 0.55 * seg.weight;
    text(ctx, seg.label, x, y, {
      size: 17,
      weight: active ? 600 : 500,
      color: active ? COLORS.ink : COLORS.inkFaint,
      alpha,
      letterSpacing: 0.4,
    });
    if (seg.weight > 0.08) {
      const w = widths[idx];
      const baseline = y + 11;
      hairline(ctx, x, baseline, x + w, baseline, {
        color: COLORS.ink,
        width: 2,
        alpha: seg.weight * 0.85,
        cap: 'round',
      });
    }
    x += widths[idx] + gap;
  });
}

const MSG_PAD = 48;
const MSG_MAX_W = 1180;
const MSG_MIN_W = 420;
const MSG_PUNCT = /[，。；：、,.;:!?！？）】」』》]/;

/** 文本框宽度随文案自适应：短句单行、长句两行，并避免标点被甩到行首。 */
function layoutMessage(ctx, msgText) {
  const maxText = MSG_MAX_W - MSG_PAD * 2;
  for (const size of [20, 18, 17, 15]) {
    const width = measureText(ctx, msgText, sans(500, size));
    if (width <= maxText) {
      return {
        size,
        lines: [msgText],
        lineHeight: Math.round(size * 1.4),
        boxW: Math.max(MSG_MIN_W, Math.min(MSG_MAX_W, Math.ceil(width) + MSG_PAD * 2)),
      };
    }
  }

  const chars = [...msgText];
  const n = chars.length;
  const mid = Math.floor(n / 2);
  for (const size of [18, 17, 16, 15]) {
    const font = sans(500, size);
    let best = null;
    const from = Math.max(2, mid - 10);
    const to = Math.min(n - 2, mid + 10);
    for (let k = from; k <= to; k += 1) {
      if (MSG_PUNCT.test(chars[k]) || chars[k - 1] === ' ') continue;
      const l1 = chars.slice(0, k).join('');
      const l2 = chars.slice(k).join('');
      const w1 = measureText(ctx, l1, font);
      const w2 = measureText(ctx, l2, font);
      if (w1 > maxText || w2 > maxText) continue;
      const score = Math.abs(w1 - w2);
      if (!best || score < best.score) best = { k, score, w1, w2 };
    }
    if (best) {
      return {
        size,
        lines: [chars.slice(0, best.k).join(''), chars.slice(best.k).join('')],
        lineHeight: Math.round(size * 1.4),
        boxW: Math.max(MSG_MIN_W, Math.min(MSG_MAX_W, Math.ceil(Math.max(best.w1, best.w2)) + MSG_PAD * 2)),
      };
    }
  }

  return {
    size: 15,
    lines: wrapText(ctx, msgText, maxText, sans(500, 15), 2),
    lineHeight: 21,
    boxW: MSG_MAX_W,
  };
}

function drawMessage(ctx, s) {
  const msgText = s.lang === 'en' ? (s.message || '—') : (s.messageZh || s.message || '—');
  const layout = layoutMessage(ctx, msgText);
  const boxW = layout.boxW;
  const boxH = layout.lines.length > 1 ? 84 : 62;
  /* 顶边固定，单行/双行只向下生长，切换步骤时不会上下跳 */
  const boxX = (WIDTH - boxW) / 2;
  const boxY = L.msg.y;

  /* 结果态直接给整框换色：成功绿、失败红，其余中性 */
  const failed = s.op === 'notFound' || s.op === 'missed' || s.op === 'wrongMatch';
  const tone = s.op === 'found' ? 'green' : failed ? 'red' : 'neutral';
  const fill = tone === 'green' ? COLORS.greenSoft : tone === 'red' ? COLORS.redSoft : '#FAFAFB';
  const stroke = tone === 'green' ? COLORS.green : tone === 'red' ? COLORS.red : COLORS.line;
  const ink = tone === 'green' ? COLORS.greenDeep : tone === 'red' ? COLORS.red : COLORS.inkSoft;

  ctx.save();
  ctx.beginPath();
  roundRectPath(ctx, boxX, boxY, boxW, boxH, 16);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = tone === 'neutral' ? 1 : 1.4;
  ctx.stroke();
  ctx.restore();

  /* 文本块按中线对齐：上下留白严格相等，水平、垂直都居中 */
  const total = layout.lines.length * layout.lineHeight;
  const firstCenterY = boxY + boxH / 2 - total / 2 + layout.lineHeight / 2;
  layout.lines.forEach((line, idx) => {
    text(ctx, line, WIDTH / 2, firstCenterY + idx * layout.lineHeight, {
      size: layout.size,
      weight: 500,
      color: ink,
      align: 'center',
      baseline: 'middle',
      letterSpacing: 0.2,
    });
  });
}

function drawStage(ctx, s) {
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
  /* 允许模式串继续右移越过画布：只在左侧留一点边距，越界部分按边缘淡出 */
  const patX = n ? Math.max(rawPatX, L.margin) : rawPatX;
  const patBottom = patY + patCell;
  const EDGE_FADE = 96;
  const edgeFadeAt = (rightEdge) => clamp01((WIDTH - 10 - rightEdge) / EDGE_FADE);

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
    text(ctx, s.lang === 'en' ? '(empty text: nothing to compare)' : '（空文本：没有可比较的字符）', WIDTH / 2, textY + 44, {
      size: 20,
      weight: 500,
      color: COLORS.inkFaint,
      align: 'center',
      alpha: textAlpha,
    });
  }

  const textBottom = textY + textCell;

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

  if (textLen > 0 && textAlpha > 0.03) {
    text(ctx, 'text', textX0 - 20, textY + textCell / 2 + 1, {
      size: 13,
      weight: 500,
      color: COLORS.inkFaint,
      align: 'right',
      baseline: 'middle',
      alpha: textAlpha,
      letterSpacing: 0.4,
    });
    if (textStep >= 44) {
      for (let ti = 0; ti < textLen; ti += 1) {
        text(ctx, `[${ti}]`, textX0 + ti * textStep + textCell / 2, textBottom + 32, {
          size: 11,
          weight: 500,
          family: 'mono',
          color: COLORS.inkFaint,
          align: 'center',
          alpha: textAlpha * 0.85,
        });
      }
    }
  }

  if (!s.isResult && s.matchedCount > 0 && textLen) {
    const first = Math.max(0, Math.min(textLen - 1, s.matchedStart));
    const last = Math.max(0, Math.min(textLen - 1, s.matchedStart + s.matchedCount - 1));
    if (last >= first) {
      const x1 = textX0 + first * textStep;
      const x2 = textX0 + last * textStep + textCell;
      hairline(ctx, x1, textY + textCell + 16, x2, textY + textCell + 16, {
        color: COLORS.green,
        width: 5,
        alpha: textAlpha,
        cap: 'butt',
      });
    }
  }

  /* ---------------- i pointer / result bracket ---------------- */
  /* i 挂在主串行上方，箭头向下指入当前比较的格子 */
  const iChipY = textY - 38;

  if (!s.isResult && s.searchI !== null && mix > 0.25 && textLen > 0) {
    const position = Math.max(0, Math.min(textLen - 1, s.searchI));
    const cx = textX0 + position * textStep + textCell / 2;
    hairline(ctx, cx, iChipY + 24, cx, textY, {
      color: COLORS.blue,
      width: 1.5,
      alpha: textAlpha,
    });
    arrow(ctx, cx, textY, cx, textY - 6, {
      color: COLORS.blue,
      width: 1.5,
      head: 6,
      alpha: textAlpha,
    });
    markerDot(ctx, cx, textY - 2.6, COLORS.blue, textAlpha, 2.6);
    pointerChip(ctx, cx, iChipY, s.searchILabel, COLORS.blue, textAlpha);
    if (s.op === 'searchFallback') {
      text(ctx, s.lang === 'en' ? 'i stays' : 'i 不动', cx, iChipY - 9, {
        size: 12,
        weight: 600,
        color: COLORS.green,
        align: 'center',
        alpha: textAlpha,
      });
    }
  }

  if (s.isResult && textLen > 0) {
    /* 匹配区间框：与首/尾字符格的左右边框严格对齐，突起向上指向 text 行 */
    const y = textBottom + 48;
    const cellLeft = (index) => textX0 + index * textStep;
    const cellRight = (index) => textX0 + index * textStep + textCell;

    if (s.op === 'found') {
      const first = Math.max(0, Math.min(textLen - 1, s.matchedStart));
      const last = Math.max(0, Math.min(textLen - 1, s.matchedStart + s.matchedCount - 1));
      const x1 = cellLeft(first);
      const x2 = cellRight(last);
      bracket(ctx, x1, x2, y, { color: COLORS.green, tick: 8, dir: 1, width: 3.2 });
      text(ctx, s.lang === 'en' ? `Match range [${s.matchedStart}, ${s.matchedStart + s.matchedCount - 1}]` : `匹配区间 [${s.matchedStart}, ${s.matchedStart + s.matchedCount - 1}]`, (x1 + x2) / 2, y + 26, {
        size: 18,
        weight: 700,
        family: 'mono',
        color: COLORS.green,
        align: 'center',
      });
    } else if (s.op !== 'notFound') {
      let slot = 0;
      if (s.claimedStart !== null) {
        const first = Math.max(0, Math.min(textLen - 1, s.claimedStart));
        const last = Math.max(0, Math.min(textLen - 1, s.claimedStart + Math.max(s.n, 1) - 1));
        const x1 = cellLeft(first);
        const x2 = cellRight(last);
        const yc = y + slot * 50;
        bracket(ctx, x1, x2, yc, { color: COLORS.red, tick: 8, dir: 1, width: 3.2 });
        text(ctx, s.lang === 'en' ? `Claimed window [${s.claimedStart}, ${s.claimedStart + Math.max(s.n, 1) - 1}]` : `声称的窗口 [${s.claimedStart}, ${s.claimedStart + Math.max(s.n, 1) - 1}]`, (x1 + x2) / 2, yc + 28, {
          size: 16,
          weight: 700,
          family: 'mono',
          color: COLORS.red,
          align: 'center',
        });
        slot += 1;
      }
      if (s.expected !== null) {
        const ce = Math.round(s.expected);
        if (ce >= 0 && ce < textLen) {
          const first = Math.max(0, Math.min(textLen - 1, ce));
          const last = Math.max(0, Math.min(textLen - 1, ce + Math.max(s.n, 1) - 1));
          const x1 = cellLeft(first);
          const x2 = cellRight(last);
          const ye = y + slot * 50;
          bracket(ctx, x1, x2, ye, { color: COLORS.green, tick: 8, dir: 1, width: 2.6, dashed: [8, 6] });
          text(ctx, s.lang === 'en' ? `Real match [${ce}, ${ce + Math.max(s.n, 1) - 1}]` : `真实匹配区间 [${ce}, ${ce + Math.max(s.n, 1) - 1}]`, (x1 + x2) / 2, ye + 28, {
            size: 16,
            weight: 700,
            family: 'mono',
            color: COLORS.green,
            align: 'center',
          });
        }
      }
    }
  }

  /* ---------------- comparison connector ---------------- */
  const compareAlpha = s.compareActive ? textAlpha * Math.min(1, 0.45 + 0.55 * s.t) : 0;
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
      const badgeCy = (yTop + yBottom) / 2;
      const equal = s.compareEqual;
      const boxTone = equal ? COLORS.green : COLORS.red;
      /* 先铺一块不透明的白底，盖住穿过徽标的虚线，避免“穿模” */
      ctx.save();
      ctx.beginPath();
      roundRectPath(ctx, badgeCx - 23, badgeCy - 23, 46, 46, 14);
      ctx.fillStyle = COLORS.paper;
      ctx.fill();
      ctx.restore();
      wash(ctx, badgeCx - 18, badgeCy - 18, 36, 36, {
        fill: equal ? COLORS.greenSoft : COLORS.redSoft,
        radius: 10,
        alpha: compareAlpha,
      });
      ctx.save();
      ctx.globalAlpha = clamp01(compareAlpha) * 0.8;
      ctx.strokeStyle = boxTone;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      roundRectPath(ctx, badgeCx - 18, badgeCy - 18, 36, 36, 10);
      ctx.stroke();
      ctx.restore();
      text(ctx, equal ? '=' : '≠', badgeCx, badgeCy + 1, {
        size: 22,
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
      text(ctx, s.lang === 'en' ? `reuse ${count} chars` : `复用 ${count} 个字符`, (x1 + x2) / 2, y - 12, {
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
      alpha: edgeFadeAt(x + patCell),
    });
  }

  if (n > 0) {
    text(ctx, 'pattern', patX - 20, patY + patCell / 2 + 1, {
      size: 13,
      weight: 500,
      color: COLORS.inkFaint,
      align: 'right',
      baseline: 'middle',
      alpha: Math.max(textAlpha, lpsAlpha),
      letterSpacing: 0.4,
    });
  }

  if (n === 0) {
    text(ctx, s.lang === 'en' ? '(empty pattern: no match possible)' : '（空模式串：无法匹配）', WIDTH / 2, patY + 40, {
      size: 18,
      weight: 500,
      color: COLORS.inkFaint,
      align: 'center',
    });
  }

  /* ---------------- i/j/k pointers ---------------- */
  const jChipY = patBottom + 12;
  const searchActive = mix > 0.5;
  if (searchActive && !s.isResult) {
    if (s.searchJ !== null && n > 0) {
      const position = Math.max(0, Math.min(n - 1, s.searchJ));
      const cx = patX + position * patStep + patCell / 2;
      const fadeJ = edgeFadeAt(patX + position * patStep + patCell);
      hairline(ctx, cx, patBottom, cx, jChipY, { color: COLORS.blue, width: 2, alpha: fadeJ });
      markerDot(ctx, cx, patBottom + 2.6, COLORS.blue, fadeJ, 2.6);
      pointerChip(ctx, cx, jChipY, s.searchJLabel, COLORS.blue, fadeJ);
    }
  } else if (s.i !== null && n > 0 && lpsAlpha > 0.02) {
    const position = Math.max(0, Math.min(n - 1, s.i));
    const cx = patX + position * patStep + patCell / 2;
    const fadeK = edgeFadeAt(patX + position * patStep + patCell);
    hairline(ctx, cx, patBottom, cx, jChipY, { color: COLORS.blue, width: 2, alpha: lpsAlpha * fadeK });
    markerDot(ctx, cx, patBottom + 2.6, COLORS.blue, lpsAlpha * fadeK, 2.6);
    pointerChip(ctx, cx, jChipY, s.lpsKLabel, COLORS.blue, lpsAlpha * fadeK);
  }

  const kChipY = jChipY + 32;
  if (s.k !== null && lpsAlpha > 0.02 && n > 0) {
    const position = Math.max(0, Math.min(n - 1, s.k));
    const cx = patX + position * patStep + patCell / 2;
    const fadeLen = edgeFadeAt(patX + position * patStep + patCell);
    hairline(ctx, cx, patBottom, cx, kChipY, { color: COLORS.amber, width: 2, alpha: lpsAlpha * fadeLen });
    markerDot(ctx, cx, patBottom + 2.6, COLORS.amber, lpsAlpha * fadeLen, 2.6);
    pointerChip(ctx, cx, kChipY, s.lpsLenLabel, COLORS.amber, lpsAlpha * fadeLen);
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
      size: 14,
      weight: 600,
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
        size: 14,
        weight: 600,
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
      text(ctx, s.lang === 'en' ? `shift ${Math.round(s.shift)}` : `shift ${Math.round(s.shift)} 格`, (fromX + toX) / 2, y + 20, {
        size: 14,
        weight: 600,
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
    text(ctx, s.lang === 'en' ? (s.result.labelEn || s.result.label) : s.result.label, WIDTH / 2, y, {
      size: 20,
      weight: 600,
      color,
      align: 'center',
      letterSpacing: 0.2,
    });
    return;
  }
  if (s.mix >= 0.5) return;
  const parts = s.lang === 'en'
    ? [`comparisons ${s.comparisons}`, `fallbacks ${s.fallbacks}`, `i advances ${s.textAdvances}`]
    : [`比较 ${s.comparisons}`, `回退 ${s.fallbacks}`, `i 前进 ${s.textAdvances}`];
  if (s.retained !== null && Math.round(s.retained) > 0) parts.push(s.lang === 'en' ? `reuse ${Math.round(s.retained)}` : `复用 ${Math.round(s.retained)}`);
  if (s.shift !== null && Math.round(s.shift) > 0) parts.push(s.lang === 'en' ? `shift ${Math.round(s.shift)}` : `平移 ${Math.round(s.shift)}`);
  text(ctx, parts.join('   ·   '), WIDTH / 2, y, {
    size: 16,
    weight: 500,
    color: COLORS.inkFaint,
    align: 'center',
    letterSpacing: 0.4,
  });
}

function drawStatus(ctx, s) {
  if (s.mix < 0.5) return;
  const parts = s.lang === 'en'
    ? [`text pointer i = ${Math.round(s.searchI ?? 0)} / ${s.text.length}`, `fallbacks ${s.fallbacks}`, `comparisons ${s.comparisons}`]
    : [`文本指针 i = ${Math.round(s.searchI ?? 0)} / ${s.text.length}`, `回退 ${s.fallbacks}`, `比较 ${s.comparisons}`];
  text(ctx, parts.join('   ·   '), WIDTH / 2, L.statusY, {
    size: 13,
    weight: 500,
    color: COLORS.inkFaint,
    align: 'center',
    letterSpacing: 0.4,
  });
}

function drawTable(ctx, s) {
  const count = s.lps.length;
  const t = L.table;

  if (!count) {
    text(ctx, s.lang === 'en' ? 'lps not built yet' : 'lps 尚未生成', L.margin, t.valueY, {
      size: 16,
      weight: 500,
      color: COLORS.inkFaint,
    });
    return;
  }

  const step = Math.min(t.step, 1500 / count);
  const cellW = Math.min(t.cell, step * 0.9);
  const x0 = gridStartX(count, step, cellW);

  text(ctx, s.lang === 'en' ? 'Pattern prefix table · lps' : '模式串前缀表 · lps', WIDTH / 2, t.captionY, {
    size: 13,
    weight: 500,
    color: COLORS.inkFaint,
    align: 'center',
    letterSpacing: 0.4,
  });

  text(ctx, 'lps / next', x0 - 20, t.valueY + t.valueH / 2, {
    size: 13,
    weight: 500,
    color: COLORS.inkFaint,
    align: 'right',
    baseline: 'middle',
    letterSpacing: 0.6,
  });

  for (let idx = 0; idx < count; idx += 1) {
    const x = x0 + idx * step;
    const isWritten = s.writtenLps !== null && Math.round(s.writtenLps) === idx;
    const isReferenced = s.referencedLps !== null && Math.round(s.referencedLps) === idx;
    const isK = s.mix < 0.5 && s.k !== null && Math.round(s.k) === idx;

    cellRect(ctx, x, t.headY, cellW, t.headH, String(idx), {
      fill: isWritten ? COLORS.greenSoft : 'transparent',
      stroke: 'transparent',
      textColor: isWritten ? COLORS.green : COLORS.inkFaint,
      strokeWidth: 0,
      weight: 500,
      fontSize: Math.max(12, Math.min(20, cellW * 0.18)),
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
      alpha: 0.3 + 0.7 * alpha,
      strokeWidth: 1,
      fontSize: Math.max(17, Math.min(30, cellW * 0.3)),
    });
  }
}

function drawEmptyState(ctx) {
  drawBackdrop(ctx, scene.background);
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

export function drawFrame(canvas, timeline, frame, options = {}) {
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
  scene.lang = options.lang === 'en' ? 'en' : 'zh';
  scene.background = options.background || 'white';

    drawBackdrop(ctx, scene.background);
  drawTopBar(ctx, scene);
  drawMessage(ctx, scene);
  drawStage(ctx, scene);
  drawStatus(ctx, scene);
  drawTable(ctx, scene);
  drawFooter(ctx, scene);
}
