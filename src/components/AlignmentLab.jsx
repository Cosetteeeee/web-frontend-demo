import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, CornerDownLeft, Dices, Pause, Play, RotateCcw, Search, SkipBack, SkipForward } from 'lucide-react';
import alignData from '../../data/d2.json';
import InkCard from './InkCard.jsx';
import InkRule from './InkRule.jsx';
import Splitter from './Splitter.jsx';
import { clampSideRatio, nativeSideWidth, sideWidthOf, storedSideRatio } from './sideWidth.js';
import { judgeAlignment, longestValid, nextArray } from '../align/align.js';
import { usePrefs } from '../prefs.js';
import { translate } from '../i18n.js';

const PROMPT_KEY = 'align:guide-prompt';

const STORAGE = {
  preset: 'align:preset',
  custom: 'align:custom',
  candidates: 'align:candidates',
  chosen: 'align:chosen',
  sideWidth: 'align:side-width',
};

/* 右侧卡片高度：拖拽只在相邻两张之间搬运空间，比例存起来、窗口缩放等比跟随。
   下限比可视化右栏（150/150/88）更小，小屏才压得进整列。 */
const SIDE_HANDLE = 12;
const SIDE_MIN = { strings: 152, task: 108, judge: 132, cands: 124, next: 98 };
const SIDE_STORAGE = 'align:side-ratios';

/* 可见卡片顺序：引导进行时引导卡占据第一格（原预选字符串），下面三格固定不变 */
function sideCardIds(guide) {
  return [guide === 'task' ? 'task' : 'strings', 'judge', 'cands', 'next'];
}

/* 没有拖拽记录时返回 null：先按各卡片的自然高度分配，用户拖过之后才记住比例 */
function loadSideRatios(ids) {
  try {
    const saved = JSON.parse(localStorage.getItem(SIDE_STORAGE)) || {};
    const list = saved[ids.join('|')];
    if (Array.isArray(list) && list.length === ids.length && list.every((value) => Number.isFinite(value) && value > 0)) {
      const sum = list.reduce((acc, value) => acc + value, 0);
      return list.map((value) => value / sum);
    }
  } catch { /* 忽略损坏的本地状态 */ }
  return null;
}

/* 播放栏省掉「偏移 N 格」的阈值，与可视化播放条一致：看卡片实际宽度 */
const HIDE_OFFSET_PX = 760;

const CUSTOM_LIMIT = { min: 2, max: 8 };
const VALID_TEXT = /^[A-Z]+$/;
const GUIDE_TEXT = 'ABABAB';
const GUIDE_TASKS = [
  {
    title: '① 认位置',
    short: '认位置',
    prompt: '前缀从第 0 位开始。点一下前 2 个字符的最后一格。',
    done: '前缀从第 0 位开始，前 2 个字符的最后一格是第 1 格。',
  },
  {
    title: '② 找到合法重叠',
    short: '对齐 L=4',
    prompt: '把下条向右拖 2 格，让 L=4（ABAB 对 ABAB），再点「检查此对齐」。',
    done: 'L=4 合法：前缀 ABAB 与后缀 ABAB 相等。',
  },
  {
    title: '③ 真前后缀',
    short: '排除整串',
    prompt: '把下条拖回完全重叠（L=6），先选「不合法」，再点「检查此对齐」。',
    done: 'L=6 覆盖整串，即使字符全部相等，也不是真前后缀。',
  },
  {
    title: '④ 选最长',
    short: '选最长',
    prompt: '现在 L=2。先点「检查此对齐」记录第二条合法候选，再点「选中最长（4）」。',
    done: '合法候选有 4 和 2，最长是 4，它写入 next[6]。',
  },
];

/* 提示文案同时存中英两份，切换语言时不会残留另一种语言的半句 */
const msg = (zh, en) => ({ zh, en });

function isValidText(value) {
  return typeof value === 'string'
    && value.length >= CUSTOM_LIMIT.min
    && value.length <= CUSTOM_LIMIT.max
    && VALID_TEXT.test(value);
}

function readSessionAlign() {
  try {
    const raw = sessionStorage.getItem('align:state');
    const saved = raw ? JSON.parse(raw) : null;
    return saved && typeof saved === 'object' ? saved : null;
  } catch { return null; }
}

function readStored() {
  let preset = localStorage.getItem(STORAGE.preset);
  if (!alignData.presets.some((item) => item.id === preset) && preset !== 'custom') preset = alignData.defaultPreset;
  let custom = localStorage.getItem(STORAGE.custom) || '';
  if (preset === 'custom' && !/^[A-Z]{2,8}$/.test(custom)) preset = alignData.defaultPreset;
  let candidates = [];
  let chosen = null;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE.candidates));
    if (Array.isArray(saved)) candidates = saved.filter((item) => Number.isFinite(item?.L));
  } catch { /* 忽略损坏的本地状态 */ }
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE.chosen));
    if (Number.isFinite(saved)) chosen = saved;
  } catch { /* 忽略损坏的本地状态 */ }
  return { preset, custom, customInput: preset === 'custom' ? custom : (alignData.presets.find((item) => item.id === preset)?.text || custom), candidates, chosen };
}

export default function AlignmentLab({ active = true }) {
  const prefs = usePrefs();
  const en = prefs.lang === 'en';
  const t = (text) => translate(text, prefs.lang);
  const say = (pair) => (en ? pair.en : pair.zh);
  const initial = useMemo(readStored, []);
  /* 同标签页内换页再回来：定格在上一次的对齐 / 判定 / 引导进度（关掉标签页才重置） */
  const restored = useMemo(readSessionAlign, []);
  const [presetId, setPresetId] = useState(initial.preset);
  const [customText, setCustomText] = useState(initial.custom);
  const [customInput, setCustomInput] = useState(initial.customInput);
  const [customError, setCustomError] = useState('');
  const [offset, setOffset] = useState(() => (restored && Number.isFinite(restored.offset) ? Math.max(0, restored.offset) : 0));
  const [checked, setChecked] = useState(() => restored?.checked ?? null);
  const [guess, setGuess] = useState(() => restored?.guess ?? null);
  const [judged, setJudged] = useState({ right: 0, total: 0 });
  const [candidates, setCandidates] = useState(initial.candidates);
  const [chosen, setChosen] = useState(initial.chosen);
  const [playing, setPlaying] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [rate, setRate] = useState(1);
  /* 引导：intro（欢迎）→ task（任务）→ done（自由实验） */
  const [guide, setGuide] = useState(() => {
    if (restored && ['intro', 'task', 'done'].includes(restored.guide)) return restored.guide;
    return localStorage.getItem('align:guide') === 'done' ? 'done' : 'intro';
  });
  const [pick, setPick] = useState(null);
  const [pickError, setPickError] = useState('');
  const [taskDone, setTaskDone] = useState(() => Boolean(restored?.taskDone));
  const [guideStep, setGuideStep] = useState(() => (restored && Number.isFinite(restored.guideStep) ? Math.max(0, Math.min(GUIDE_TASKS.length - 1, restored.guideStep)) : 0));
  const [guideError, setGuideError] = useState('');
  const [chooseError, setChooseError] = useState('');
  const [stageWidth, setStageWidth] = useState(0);
  const offsetRef = useRef(offset);
  offsetRef.current = offset;
  const checkedRef = useRef(checked);
  checkedRef.current = checked;
  const guessRef = useRef(guess);
  guessRef.current = guess;
  const guideRef = useRef(guide);
  guideRef.current = guide;
  const guideStepRef = useRef(guideStep);
  guideStepRef.current = guideStep;
  const taskDoneRef = useRef(taskDone);
  taskDoneRef.current = taskDone;

  const [askGuide, setAskGuide] = useState(() => {
    try { return sessionStorage.getItem(PROMPT_KEY) !== '1'; } catch { return true; }
  });
  const [coach, setCoach] = useState(false);
  const replayRef = useRef(null);
  /* 右侧卡片高度（比例），窄屏竖排时退回按内容自适应 */
  const sideIds = useMemo(() => sideCardIds(guide), [guide]);
  const sideKey = sideIds.join('|');
  const [sideRatios, setSideRatios] = useState(() => loadSideRatios(sideIds));
  const [viewportWidth, setViewportWidth] = useState(() => window.innerWidth);
  /* 右栏宽度与可视化同极限（300px ~ 38% 视口），拖分隔条改宽度；
     没拖过（比例为 0）时按原来的列宽公式取宽，默认尺寸不变 */
  const [sideRatio, setSideRatio] = useState(() => storedSideRatio(STORAGE.sideWidth, 0));
  const sideTuned = sideRatio > 0;
  const sideWidth = sideWidthOf(sideTuned ? sideRatio : nativeSideWidth(viewportWidth) / viewportWidth, viewportWidth);
  const sideRatioStartRef = useRef(0);
  const sideRatioRef = useRef(sideRatio);
  sideRatioRef.current = sideRatio;
  const [offsetHidden, setOffsetHidden] = useState(false);
  const sideRef = useRef(null);
  const sideAvailableRef = useRef(0);
  const sideSnapshotRef = useRef(null);
  const sideRatiosRef = useRef(sideRatios);
  sideRatiosRef.current = sideRatios;
  const transportRef = useRef(null);

  /* 关掉提示后把焦点和强调落在「重看引导」上，8 秒后自动淡出 */
  useEffect(() => {
    if (!coach) return undefined;
    replayRef.current?.focus({ preventScroll: true });
    const timer = window.setTimeout(() => setCoach(false), 8000);
    return () => window.clearTimeout(timer);
  }, [coach]);

  useEffect(() => {
    if (!active) setPlaying(false);
  }, [active]);

  const guideActive = guide !== 'done';
  const preset = alignData.presets.find((item) => item.id === (guideActive ? 'guide' : presetId)) || alignData.presets[0];
  const isCustom = !guideActive && presetId === 'custom' && isValidText(customText);
  const presetLabel = isCustom
    ? (en ? `Custom ${customText}` : `自定义 ${customText}`)
    : (guideActive ? GUIDE_TEXT : preset.label);
  const pattern = guideActive ? GUIDE_TEXT : (isCustom ? customText : preset.text);
  const n = pattern.length;
  const MIN_L = 1;                   // 允许只保留 1 个字符的重叠，L=1 也是合法候选
  const MAX_OFFSET = n - MIN_L;      // 下条最多右移的格数
  /* 恢复的偏移可能来自更长的字符串：按当前上限夹一次 */
  useEffect(() => { setOffset((value) => Math.min(value, MAX_OFFSET)); }, [MAX_OFFSET]);
  /* 让「上条 + 最大偏移」整体落在实验台内，避免自动滚动把上条首字符裁掉 */
  const fitStep = stageWidth ? (stageWidth - 24) / (MAX_OFFSET + n) : 88;
  const STEP = Math.max(40, Math.min(88, fitStep));
  const CELL = STEP - 8;

  /* 可拖区域比字符带向右多出一倍字符串长度（最多 8 格，字符串上限即 8），
     并裁剪在「上条 + 最大偏移」的画布内，避免描边伸出画布 */
  const DRAG_EXTRA = Math.min(n, CUSTOM_LIMIT.max);
  const DRAG_CELLS = Math.min(n + DRAG_EXTRA, MAX_OFFSET + n);
  const chars = [...pattern];
  const L = n - offset;
  const live = judgeAlignment(pattern, L);
  const verdict = checked && checked.L === L ? checked : null;
  const next = nextArray(pattern);
  const validCandidates = candidates.filter((item) => item.valid !== false);
  const best = longestValid(validCandidates);
  const dragRef = useRef(null);
  const benchRef = useRef(null);

  /* 隐藏（讲解浮层 / 切到别的标签页）时 ResizeObserver 会量到 0，别把真实尺寸冲掉 */
  useEffect(() => {
    const save = () => {
      try {
        sessionStorage.setItem('align:state', JSON.stringify({
          offset: offsetRef.current,
          checked: checkedRef.current,
          guess: guessRef.current,
          guide: guideRef.current,
          guideStep: guideStepRef.current,
          taskDone: taskDoneRef.current,
        }));
      } catch { /* 隐私模式下忽略 */ }
    };
    window.addEventListener('pagehide', save);
    const onHidden = () => { if (document.hidden) save(); };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', onHidden);
    };
  }, []);

  useEffect(() => {
    const element = benchRef.current;
    if (!element) return undefined;
    const measure = () => { if (element.clientWidth) setStageWidth(element.clientWidth); };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  /* 引导切换会增减卡片：按新的卡片组合取回拖拽比例（没有就回落到自适应） */
  useLayoutEffect(() => { setSideRatios(loadSideRatios(sideIds)); }, [sideKey]);

  /* 没拖过时先按内容分配高度：候选表和 next 只留最小高度，空间优先给字符串与判定 */
  useLayoutEffect(() => {
    if (sideRatios) return;
    const element = sideRef.current;
    if (!element) return;
    const heights = [...element.querySelectorAll(':scope > .ink-card')].map((card) => card.getBoundingClientRect().height);
    const available = Math.max(0, element.clientHeight - SIDE_HANDLE * (sideIds.length - 1));
    if (!heights.length || !available) return;
    const pinned = { cands: SIDE_MIN.cands, next: SIDE_MIN.next };
    const px = heights.map((height, index) => Math.min(height, pinned[sideIds[index]] ?? height));
    const flexible = px.reduce((sum, value, index) => sum + (pinned[sideIds[index]] ? 0 : value), 0);
    const fixed = px.reduce((sum, value, index) => sum + (pinned[sideIds[index]] ? value : 0), 0);
    const total = px.reduce((sum, value) => sum + value, 0);
    const room = available - fixed;
    let final = px;
    if (room > 0 && flexible > 0) {
      /* 多出来的高度按自然高度补给可伸缩的卡片 */
      final = px.map((value, index) => (pinned[sideIds[index]] ? value : value + (room - flexible) * (value / flexible)));
    } else if (total > available) {
      final = px.map((value) => (value * available) / total);
    }
    const sum = final.reduce((acc, value) => acc + value, 0);
    if (!sum) return;
    setSideRatios(final.map((value) => value / sum));
  }, [sideKey, sideRatios]);

  useEffect(() => {
    const element = sideRef.current;
    if (!element) return undefined;
    const measure = () => {
      if (!element.clientHeight) return;
      sideAvailableRef.current = Math.max(0, element.clientHeight - SIDE_HANDLE * (sideIds.length - 1));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [sideKey]);

  /* 拖动两张卡之间的分隔条：只在两者之间搬运高度，谁都不会被压到下限以下 */
  const beginSideDrag = () => { sideSnapshotRef.current = sideRatiosRef.current; };
  const dragSide = (index) => (rawDelta) => {
    const available = sideAvailableRef.current;
    const start = sideSnapshotRef.current;
    if (!available || !start || index < 0 || index >= start.length - 1) return;
    const first = start[index];
    const second = start[index + 1];
    const low = SIDE_MIN[sideIds[index]] / available - first;
    const high = second - SIDE_MIN[sideIds[index + 1]] / available;
    if (low > high) return; // 当前高度已顶到下限，没有可搬运的空间
    const move = Math.min(Math.max(rawDelta / available, low), high);
    const next = [...start];
    next[index] = first + move;
    next[index + 1] = second - move;
    setSideRatios(next);
  };
  const endSideDrag = () => {
    sideSnapshotRef.current = null;
    if (!sideRatiosRef.current) return;
    try {
      const saved = JSON.parse(localStorage.getItem(SIDE_STORAGE)) || {};
      saved[sideKey] = sideRatiosRef.current;
      localStorage.setItem(SIDE_STORAGE, JSON.stringify(saved));
    } catch { /* 隐私模式下忽略 */ }
  };

  /* 播放栏按卡片实际宽度收起「偏移 N 格」，阈值与可视化播放条一致 */
  useEffect(() => {
    const host = transportRef.current?.parentElement;
    if (!host) return undefined;
    const measure = () => setOffsetHidden(host.clientWidth < HIDE_OFFSET_PX);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    return () => observer.disconnect();
  }, [guide]);

  useEffect(() => { localStorage.setItem(STORAGE.preset, presetId); }, [presetId]);
  useEffect(() => { if (customText) localStorage.setItem(STORAGE.custom, customText); }, [customText]);
  useEffect(() => { localStorage.setItem(STORAGE.candidates, JSON.stringify(candidates)); }, [candidates]);
  useEffect(() => { localStorage.setItem(STORAGE.chosen, JSON.stringify(chosen)); }, [chosen]);

  const setL = useCallback((nextL, { autoCheck = false } = {}) => {
    const clamped = Math.max(MIN_L, Math.min(n, Math.round(nextL)));
    setOffset(n - clamped);
    setChecked(autoCheck ? judgeAlignment(pattern, clamped) : null);
    setGuess(null);
  }, [n, pattern, MIN_L]);


  const applyText = useCallback((raw) => {
    if (guideActive) return;
    const value = String(raw).trim().toUpperCase();
    if (!isValidText(value)) {
      setCustomError(msg(
        `请输入 ${CUSTOM_LIMIT.min}–${CUSTOM_LIMIT.max} 个大写字母（A–Z）`,
        `Enter ${CUSTOM_LIMIT.min}–${CUSTOM_LIMIT.max} uppercase letters (A–Z)`,
      ));
      return;
    }
    setCustomError('');
    setCustomInput(value);
    setCustomText(value);
    setPresetId('custom');
    setPlaying(false);
    setOffset(0);
    setChecked(null);
    setChooseError('');
    setCandidates([]);
    setChosen(null);
  }, [guideActive]);

  const applyCustom = () => applyText(customInput);

  /* 随机：用两三个字母拼一个必然带相等前后缀的串（长度 4–5） */
  const randomString = () => {
    const letters = 'ABC';
    const pick = () => letters[Math.floor(Math.random() * letters.length)];
    const motif = pick() + pick();
    const text = motif.repeat(2) + (Math.random() < 0.4 ? motif[0] : '');
    setCustomInput(text);
    applyText(text);
  };

  const reset = useCallback(() => {
    setPlaying(false);
    setOffset(0);
    setChecked(null);
    setCandidates([]);
    setChosen(null);
  }, []);

  const switchPreset = useCallback((id) => {
    if (guideActive || id === presetId) return;
    const item = alignData.presets.find((entry) => entry.id === id);
    if (!item) return;
    setCustomInput(item.text);
    setCustomError('');
    setChooseError('');
    setPresetId(id);
    setPlaying(false);
    setOffset(0);
    setChecked(null);
    setCandidates([]);
    setChosen(null);
  }, [presetId, guideActive]);

  // 播放：从整串重叠开始，每次减 1 个字符，直到只剩 1 个字符
  useEffect(() => {
    if (!playing) return undefined;
    if (L <= MIN_L) { setPlaying(false); return undefined; }
    const id = setTimeout(() => setL(L - 1, { autoCheck: true }), 1100 / rate);
    return () => clearTimeout(id);
  }, [playing, rate, L, setL]);

  const onPointerDown = (event) => {
    if (event.button !== 0) return;
    event.preventDefault(); /* 拖动时不要连带选中页面文字 */
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x: event.clientX, offset };
    setDragging(true);
    setPlaying(false);
  };

  const onPointerMove = (event) => {
    if (!dragRef.current) return;
    const delta = event.clientX - dragRef.current.x;
    const nextOffset = Math.max(0, Math.min(MAX_OFFSET, dragRef.current.offset + Math.round(delta / STEP)));
    if (nextOffset !== offset) {
      setOffset(nextOffset);
      setChecked(null);
      setGuess(null);
    }
  };

  const onPointerUp = (event) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDragging(false);
    try { event.currentTarget.releasePointerCapture(event.pointerId); } catch { /* 指针已释放 */ }
  };

  /* 点“检查此对齐”：给出判定，并把这一条记进候选表（带合法/不合法） */
  const checkNow = () => {
    const result = judgeAlignment(pattern, L);
    setChecked(result);
    setChooseError('');
    if (guess !== null && result) {
      setJudged((prev) => ({ right: prev.right + (guess === result.valid ? 1 : 0), total: prev.total + 1 }));
    }
    if (result) {
      setCandidates((prev) => {
        const rest = prev.filter((item) => item.L !== result.L);
        return [...rest, { L: result.L, prefix: result.prefix, suffix: result.suffix, valid: result.valid }]
          .sort((a, b) => b.L - a.L);
      });
    }
    if (guide !== 'task' || !result) return;
    if (guideStep === 1) {
      if (result.L === GUIDE_TEXT.length - 2 && result.valid) {
        setTaskDone(true);
        setGuideError('');
      } else {
        setGuideError(msg(
          `目标是对到 L=${GUIDE_TEXT.length - 2}：把下条向右拖 2 格，再检查。`,
          `The target is L=${GUIDE_TEXT.length - 2}: drag the lower strip 2 cells right, then check.`,
        ));
      }
    } else if (guideStep === 2) {
      if (result.L === n && !result.valid) {
        if (guess === false) {
          setTaskDone(true);
          setGuideError('');
        } else {
          setGuideError(msg('先选“不合法”，再检查整串重叠。', 'Pick "Invalid" first, then check the full overlap.'));
        }
      } else {
        setGuideError(msg('把下条拖回完全重叠（L=6），再检查。', 'Drag the lower strip back to full overlap (L=6), then check.'));
      }
    } else if (guideStep === 3 && result.L === 2 && result.valid) {
      setGuideError('');
    }
  };

  const choose = () => {
    if (!best) return;
    if (guide === 'task' && guideStep === 3) {
      if (validCandidates.length < 2) {
        setGuideError(msg('先在 L=2 点一次“检查此对齐”，收集两条合法候选。', 'Press "Check this alignment" at L=2 first to collect two valid candidates.'));
        return;
      }
      if (best.L !== GUIDE_TEXT.length - 2) {
        setGuideError(msg('最长候选应为 4，请检查 L=4 是否已经记录。', 'The longest candidate should be 4 — check whether L=4 is recorded.'));
        return;
      }
    }
    const actual = next[n];
    if (actual > best.L) {
      setChooseError(msg(
        `查找错误：漏了 L=${actual}，先检查它再选最长。`,
        `Lookup error: L=${actual} was missed — check it before choosing the longest.`,
      ));
      return;
    }
    setChooseError('');
    setChosen(best.L);
    setL(best.L, { autoCheck: true });
    if (guide === 'task' && guideStep === 3) {
      setTaskDone(true);
      setGuideError('');
    }
  };

  /* 长串超出可视宽度时，横向滚动跟住下条的位置 */
  useEffect(() => {
    const el = benchRef.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const target = offset * STEP + (n * STEP) / 2 - el.clientWidth / 2;
    const max = el.scrollWidth - el.clientWidth;
    el.scrollTo({ left: Math.max(0, Math.min(max, target)), behavior: dragging ? 'auto' : 'smooth' });
  }, [offset, n, dragging, STEP]);

  const suffixStart = offset;

  const resetGuideState = () => {
    setGuideStep(0);
    setTaskDone(false);
    setPick(null);
    setPickError('');
    setGuideError('');
    setPlaying(false);
  };

  const startGuide = () => {
    setGuide('task');
    resetGuideState();
    setPresetId('guide');
    setCustomInput(GUIDE_TEXT);
    setOffset(0);
    setChecked(null);
    setGuess(null);
    setCandidates([]);
    setChosen(null);
  };

  const finishGuide = () => {
    setGuide('done');
    setPresetId('guide');
    setCustomInput(GUIDE_TEXT);
    localStorage.setItem('align:guide', 'done');
    setGuideError('');
    setTaskDone(false);
    setPick(null);
    setPickError('');
  };

  const nextTask = () => {
    if (guideStep >= GUIDE_TASKS.length - 1) {
      finishGuide();
      return;
    }
    const next = guideStep + 1;
    setGuideStep(next);
    setTaskDone(false);
    setGuideError('');
    setPick(null);
    setPickError('');
    setChecked(null);
    setGuess(null);
    setPlaying(false);
    if (next === 2) setOffset(0);
    if (next === 3) setOffset(n - 2);
  };
  /* 首次进入的引导提示：按标签页会话记忆，刷新不变，重开页面才重新询问 */
  const dismissPrompt = () => {
    try { sessionStorage.setItem(PROMPT_KEY, '1'); } catch { /* 隐私模式下忽略 */ }
    setAskGuide(false);
  };

  const acceptGuide = () => {
    dismissPrompt();
    startGuide();
  };

  const declineGuide = () => {
    dismissPrompt();
    finishGuide();
    setCoach(true);
  };

  const replayGuide = () => {
    setCoach(false);
    setGuide('intro');
    resetGuideState();
  };


  useEffect(() => {
    if (!askGuide) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') declineGuide(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [askGuide]);

  const pickCell = (index) => {
    if (guide !== 'task' || guideStep !== 0 || taskDone) return;
    const target = Math.min(1, n - 1);
    setPick(index);
    if (index === target) {
      setTaskDone(true);
      setPickError('');
      setChecked(null);
      setGuess(null);
    } else {
      setPickError(index === 0
        ? msg('第 0 位是前缀的第一个字符，再往右一格。', "Index 0 is the prefix's first character — one cell to the right.")
        : msg('前缀从第 0 位开始，最后一个字符在第 ' + target + ' 格。', `The prefix starts at index 0, so its last character is cell ${target}.`));
    }
  };

  const guideProgress = Array.from({ length: GUIDE_TASKS.length }, (_, index) => (
    index < guideStep || (index === guideStep && taskDone) ? '●' : index === guideStep ? '◉' : '○'
  )).join(' ');
  const guidePicking = guide === 'task' && guideStep === 0 && !taskDone;

  return (
    <main className="align-page" style={{ '--align-side-width': `${sideWidth}px` }}>
      <header className="align-head">
        <div className="align-head-copy">
          <div className="align-head-title">
            <h1>{en ? alignData.titleEn : alignData.title}</h1>
            <button
              className={`align-replay ${coach ? 'is-coach' : ''}`}
              type="button"
              ref={replayRef}
              onClick={replayGuide}
            >{t('重看引导')}</button>
            {coach && <span className="align-coach" role="status">{t('想看引导？点这里「重看引导」')}</span>}
          </div>
          <p className="align-lead">
            {en
              ? <>Drag the lower strip until its prefix overlaps the upper suffix; judge whether the alignment is valid, then check it to confirm. Checked entries land in the candidate table, and the longest one becomes <code>next[{n}]</code>.</>
              : <>拖动下条字符带，让它的前缀与上条的后缀重叠；先判断这次对齐是否合法，再点检查核对；检查过的条目会进入候选表，最后选出最长的一个——它就是 <code>next[{n}]</code>。</>}
          </p>
        </div>
      </header>

      <div className="align-body">
        <InkCard className="align-stage" aria-label={t('对齐实验区')}>
          {guide === 'intro' && !askGuide && (
            <div className="align-intro">
              <div className="align-intro-card">
                <h2>{t('先花 30 秒认识它')}</h2>
                <ul>
                  <li>{en ? <><b>Prefix</b>: a run that starts at index 0</> : <><b>前缀</b>：从第 0 位开始的一段</>}</li>
                  <li>{en ? <><b>Suffix</b>: a run that ends at the end</> : <><b>后缀</b>：到末尾结束的一段</>}</li>
                  <li>{en ? <><b>Proper border</b>: not the whole string</> : <><b>真前后缀</b>：不能等于整个字符串</>}</li>
                </ul>
                <div className="align-actions">
                  <button className="primary-button" type="button" onClick={startGuide}>{t('开始引导')}</button>
                  <button className="secondary-button" type="button" onClick={finishGuide}>{t('直接进入')}</button>
                </div>
              </div>
            </div>
          )}
          <div className="align-stage-main" ref={benchRef}>
          <div className="align-canvas" style={{ width: (MAX_OFFSET + n) * STEP, '--cell': `${CELL}px`, '--gap': '34px' }}>
            <div className={`align-row align-row--top ${guidePicking ? 'is-target' : ''}`}>
              {chars.map((ch, i) => (
                <span
                  key={`top-${i}`}
                  className={`align-cell ${i >= suffixStart ? 'is-suffix' : ''} ${chosen === L && i >= suffixStart ? 'is-chosen' : ''} ${guide === 'task' && guideStep === 0 && taskDone && i <= Math.min(1, n - 1) ? 'is-prefix' : ''} ${guide === 'task' && guideStep === 0 && taskDone && i >= n - 2 ? 'is-suffix' : ''} ${pick === i && pickError ? 'is-wrong-pick' : ''}`}
                  style={{ left: i * STEP }}
                  role={guidePicking ? 'button' : undefined}
                  tabIndex={guidePicking ? 0 : undefined}
                  onClick={guidePicking ? () => pickCell(i) : undefined}
                  onKeyDown={guidePicking ? (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pickCell(i); } } : undefined}
                >
                  {ch}
                </span>
              ))}
            </div>

            <div className="align-links" aria-hidden="true">
              {verdict && verdict.compared.map((item, c) => (
                <span
                  key={`link-${c}`}
                  className={`align-link ${item.equal ? 'is-equal' : 'is-diff'}`}
                  style={{ left: (suffixStart + c + 0.5) * STEP }}
                />
              ))}
            </div>

            <div
              className={`align-row align-row--bottom ${dragging ? 'is-dragging' : ''}`}
              style={{ transform: `translateX(${offset * STEP}px)`, width: DRAG_CELLS * STEP }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              role="slider"
              tabIndex={0}
              aria-label={t('拖动下条字符带调整对齐长度')}
              aria-valuenow={L}
              aria-valuemin={1}
              aria-valuemax={n}
              onKeyDown={(event) => {
                if (event.key === 'ArrowRight') { event.preventDefault(); setL(L - 1); }
                if (event.key === 'ArrowLeft') { event.preventDefault(); setL(L + 1); }
              }}
            >
              {chars.map((ch, i) => (
                <span
                  key={`bottom-${i}`}
                  className={`align-cell ${i < L ? 'is-prefix' : ''} ${chosen === L && i < L ? 'is-chosen' : ''}`}
                  style={{ left: i * STEP }}
                >
                  {ch}
                </span>
              ))}
            </div>
          </div>

          </div>
          <p className="align-caption">
            {en
              ? <>Upper strip fixed = the matched part <span className="is-mono">p[0..{n - 1}]</span>; the lower strip drags: 1 cell right = overlap length minus 1.</>
              : <>上条固定 = 已匹配部分 <span className="is-mono">p[0..{n - 1}]</span>；下条可拖动，向右拖动 1 格 = 重叠长度减 1。</>}
          </p>

          {guide === 'task' ? (
            <div className="align-guide-bar">
              <span className="align-guide-dots" aria-label={en ? `Guide progress ${guideStep + (taskDone ? 1 : 0)} / ${GUIDE_TASKS.length}` : `引导进度 ${guideStep + (taskDone ? 1 : 0)} / ${GUIDE_TASKS.length}`}>{guideProgress}</span>
              <span className="align-hint">{en ? 'Task' : '任务'} {guideStep + 1} / {GUIDE_TASKS.length} · {t(GUIDE_TASKS[guideStep].short)}</span>
              <button className="secondary-button" type="button" onClick={finishGuide}>{t('跳过引导')}</button>
            </div>
          ) : (
          <div className="align-transport" ref={transportRef}>
            <div className="align-transport-left">
              <span className="step-readout"><span className="step-hash">L</span><strong>{L}</strong><span>/ {n}</span></span>
              {!offsetHidden && <span className="align-offset">{en ? 'Offset' : '偏移'} {offset} {en ? 'cells' : '格'}</span>}
            </div>
            <div className="transport-controls">
              <button className="icon-button" type="button" aria-label={t('重置')} onClick={reset}><RotateCcw size={16} /></button>
              <button className="icon-button" type="button" aria-label={t('上一候选')} disabled={L >= n} onClick={() => { setPlaying(false); setL(L + 1); }}><SkipBack size={17} /></button>
              <button className="play-button" type="button" aria-label={playing ? t('暂停遍历') : t('自动遍历')} onClick={() => { if (playing) { setPlaying(false); return; } if (L <= MIN_L) setL(n); setChecked(judgeAlignment(pattern, L <= MIN_L ? n : L)); setPlaying(true); }}>
                {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
              </button>
              <button className="icon-button" type="button" aria-label={t('下一候选')} disabled={L <= MIN_L} onClick={() => { setPlaying(false); setL(L - 1); }}><SkipForward size={17} /></button>
            </div>
            <div className="align-transport-right">
              <select className="speed-select" aria-label={t('速度')} value={rate} onChange={(event) => setRate(Number(event.target.value))}>
                {[0.5, 1, 1.5, 2].map((value) => <option key={value} value={value}>{value}×</option>)}
              </select>
            </div>
          </div>
          )}

          <footer className="align-rules">
            {(en ? alignData.rulesEn : alignData.rules).map((rule) => <p key={rule}>{rule}</p>)}
          </footer>
        </InkCard>

        <Splitter
          orientation="vertical"
          label={t('调整实验台与右栏的宽度')}
          onStart={() => { sideRatioStartRef.current = sideWidth / viewportWidth; }}
          onDrag={(delta) => {
            const startPx = sideWidthOf(sideRatioStartRef.current, viewportWidth);
            const next = clampSideRatio((startPx - delta) / viewportWidth, viewportWidth);
            sideRatioRef.current = next;
            setSideRatio(next);
          }}
          onEnd={() => {
            try { localStorage.setItem(STORAGE.sideWidth, String(sideRatioRef.current)); } catch { /* 隐私模式下忽略 */ }
          }}
        />

        <aside
          className="align-side"
          data-guide={guide}
          ref={sideRef}
          style={viewportWidth > 900 && sideRatios
            ? { gridTemplateRows: sideRatios.map((ratio) => `${ratio}fr`).join(` ${SIDE_HANDLE}px `) }
            : undefined}
        >
          {guide === 'task' ? (
            <InkCard className="align-panel align-task" aria-label={t('引导任务')}>
              <header className="panel-header">
                <div className="panel-title">
                  <Search size={15} />{t('引导')}
                  <button className="secondary-button align-task-skip" type="button" onClick={finishGuide}>{t('跳过引导')}</button>
                </div>
                <span className="panel-note">{en ? 'Task' : '任务'} {guideStep + 1} / {GUIDE_TASKS.length}</span>
              </header>
              <InkRule seed={43} />
              <div className="align-panel-body">
                <p className="align-hint">{t('示例串')} <b className="is-mono">{GUIDE_TEXT}</b></p>
                {taskDone ? (
                  <p className="align-guess-result is-right"><Check size={13} /> {t('本步完成')}</p>
                ) : (
                  <>
                    <h3 className="align-task-title">{t(GUIDE_TASKS[guideStep].title)}</h3>
                    <p className="align-hint">{t(GUIDE_TASKS[guideStep].prompt)}</p>
                    {guideStep === 0 && pickError && <p className="align-hint is-warn">{say(pickError)}</p>}
                    {guideError && <p className="align-hint is-warn">{say(guideError)}</p>}
                    {guideStep > 0 && <p className="align-hint">{en ? 'Current L =' : '当前 L ='} <b>{L}</b> / {n}</p>}
                  </>
                )}
                {taskDone && <p className="align-hint">{t(GUIDE_TASKS[guideStep].done)}</p>}
                <div className="align-actions">
                  <button className="primary-button" type="button" disabled={!taskDone} onClick={nextTask}>
                    {t(guideStep === GUIDE_TASKS.length - 1 ? '进入实验台' : '下一步')}
                  </button>
                </div>
              </div>
            </InkCard>
          ) : (
          <InkCard className="align-panel align-strings" aria-label={t('输入')}>
            <header className="panel-header">
              <div className="panel-title"><Search size={15} />{t('输入')}</div>
              <span className="panel-note">{guideActive ? t('引导固定用例') : presetLabel}</span>
            </header>
            <InkRule seed={31} />
            <div className="align-panel-body">
              {guideActive ? (
                <div className="align-guide-example">
                  <span>{t('引导示例')}</span>
                  <strong>{GUIDE_TEXT}</strong>
                  <small>{t('固定用例；结束引导后可切换预设或自定义')}</small>
                </div>
              ) : (
                <>
                  <input
                    className="align-string-input"
                    type="text"
                    value={customInput}
                    maxLength={CUSTOM_LIMIT.max}
                    autoCapitalize="characters"
                    spellCheck={false}
                    placeholder={en ? `${CUSTOM_LIMIT.min}–${CUSTOM_LIMIT.max} uppercase letters, then Apply` : `${CUSTOM_LIMIT.min}–${CUSTOM_LIMIT.max} 个大写字母，输入后点应用`}
                    aria-label={t('自定义字符串')}
                    onChange={(event) => setCustomInput(event.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
                    onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); applyCustom(); } }}
                  />
                  <div className="apply-row">
                    <button
                      className="icon-button roll-button"
                      type="button"
                      aria-label={t('随机生成一个带相等前后缀的字符串')}
                      title={t('随机生成一个带相等前后缀的字符串')}
                      onClick={randomString}
                    ><Dices size={16} /></button>
                    <button className="primary-button apply-button" type="button" onClick={applyCustom}><Check size={14} />{t('应用')}</button>
                  </div>
                  <div className="config-divider" />
                  <div className="field-group scenario-group">
                    <span className="field-label">{t('情景预选')}</span>
                    <div className="preset-list" role="group" aria-label={t('情景预选')}>
                      {alignData.presets.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`preset-button ${item.id === presetId ? 'is-active' : ''}`}
                          aria-pressed={item.id === presetId}
                          title={en ? item.noteEn : item.note}
                          onClick={() => switchPreset(item.id)}
                        >{item.label}</button>
                      ))}
                    </div>
                  </div>
                  {customError
                    ? <p className="field-help is-error" role="alert">{say(customError)}</p>
                    : <p className="field-help">{isCustom ? t('自定义字符串已生效。') : (en ? preset.noteEn : preset.note)}</p>}
                </>
              )}
            </div>
          </InkCard>
          )}

          <Splitter label={t('调整第一张卡与判定卡的高度')} onStart={beginSideDrag} onDrag={dragSide(0)} onEnd={endSideDrag} />

          <InkCard className="align-panel" aria-label={t('判定结果')}>
            <header className="panel-header"><div className="panel-title"><Search size={15} />{t('判定')}</div><span className="panel-note">{presetLabel}</span></header>
            <InkRule seed={67} />
            <div className="align-panel-body">
              <div className="align-factline">
                <span>L <b>{L}</b></span>
                <span>{t('前缀')} <b className="is-mono">{live?.prefix}</b></span>
                <span>{t('后缀')} <b className="is-mono">{live?.suffix}</b></span>
              </div>

              {verdict ? (
                <>
                  <div className={`align-verdict ${verdict.valid ? 'is-valid' : 'is-invalid'}`}>
                    <p className="align-verdict-title">
                      {verdict.valid ? <><Check size={14} />{t('合法对齐')}</> : <><CornerDownLeft size={14} />{t('不合法')}</>}
                    </p>
                    <ul>
                      {!verdict.equal && <li>{en ? `Character ${verdict.firstDiff + 1} differs: ` : `第 ${verdict.firstDiff + 1} 个字符不同：`}{verdict.compared[verdict.firstDiff].a} ≠ {verdict.compared[verdict.firstDiff].b}</li>}
                      {verdict.equal && !verdict.proper && <li>{en ? <>Prefix and suffix match, but they cover the whole string: not a <b>proper</b> border</> : <>前后缀相等，但覆盖整串，不是<b>真</b>前后缀</>}</li>}
                      {verdict.valid && <li>{en ? `${verdict.prefix} is both prefix and suffix; ${verdict.L} characters are reusable` : `${verdict.prefix} 既是前缀又是后缀，可复用 ${verdict.L} 个字符`}</li>}
                    </ul>
                  </div>
                  {guess !== null && (
                    <p className={`align-guess-result ${guess === verdict.valid ? 'is-right' : 'is-wrong'}`}>
                      {guess === verdict.valid ? t('判断正确') : t('判断错误')}
                      {judged.total > 0 && <span>{en ? <> ({judged.right} / {judged.total} so far)</> : <>（累计 {judged.right} / {judged.total}）</>}</span>}
                    </p>
                  )}
                  <div className="align-actions">
                    <button className="secondary-button" type="button" onClick={() => { setChecked(null); setGuess(null); }}>{t('重新判断')}</button>
                  </div>
                </>
              ) : (
                <>
                  <div className="align-guess">
                    <p className="align-guess-title">{t('先判断：这算合法的相等真前后缀吗？')}</p>
                    <div className="align-guess-actions">
                      <button type="button" className={`align-guess-btn ${guess === true ? 'is-picked is-valid' : ''}`} aria-pressed={guess === true} onClick={() => setGuess(true)}>{t('合法')}</button>
                      <button type="button" className={`align-guess-btn ${guess === false ? 'is-picked is-invalid' : ''}`} aria-pressed={guess === false} onClick={() => setGuess(false)}>{t('不合法')}</button>
                    </div>
                  </div>
                  <div className="align-actions">
                    <button className="primary-button" type="button" onClick={checkNow}>{t('检查此对齐')}</button>
                  </div>
                </>
              )}
            </div>
          </InkCard>

          <Splitter label={t('调整判定与候选表的高度')} onStart={beginSideDrag} onDrag={dragSide(sideIds.indexOf('judge'))} onEnd={endSideDrag} />

          <InkCard className="align-panel align-cands-panel" aria-label={t('候选表')}>
            <header className="panel-header"><div className="panel-title"><CornerDownLeft size={15} />{t('候选表')}</div><span className="panel-note">{en ? `${candidates.length} rows · ${validCandidates.length} valid` : `${candidates.length} 条 · 合法 ${validCandidates.length}`}</span></header>
            <InkRule seed={71} />
            <div className="align-panel-body">
              {candidates.length ? (
                <table className="align-cands">
                  <thead><tr><th>{t('长度')}</th><th>{t('前缀')}</th><th>{t('后缀')}</th><th>{t('结果')}</th></tr></thead>
                  <tbody>
                    {candidates.map((item) => (
                      <tr key={item.L} className={`${chosen === item.L ? 'is-chosen' : ''} ${item.valid === false ? 'is-invalid' : ''}`}>
                        <td>{item.L}</td>
                        <td className="is-mono">{item.prefix}</td>
                        <td className="is-mono">{item.suffix}</td>
                        <td className={item.valid === false ? 'is-bad' : 'is-good'}>{item.valid === false ? '✗' : '✓'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : <p className="align-hint">{t('检查过的对齐会记在这里。')}</p>}
            </div>
            <div className="align-panel-foot">
              {chooseError && <p className="align-hint is-warn">{say(chooseError)}</p>}
              <div className="align-actions">
                <button
                  className="primary-button"
                  type="button"
                  disabled={!best || chosen === best.L || (guide === 'task' && guideStep === 3 && validCandidates.length < 2)}
                  onClick={choose}
                >
                  {en ? 'Choose longest' : '选中最长'}{best ? (en ? ` (${best.L})` : `（${best.L}）`) : ''}
                </button>
              </div>
            </div>
          </InkCard>

          <Splitter label={t('调整候选表与 next 卡的高度')} onStart={beginSideDrag} onDrag={dragSide(sideIds.indexOf('cands'))} onEnd={endSideDrag} />

          <InkCard className="align-panel" aria-label={t('next 数组')}>
            <header className="panel-header"><div className="panel-title"><ArrowRight size={15} />{t('next 数组')}</div><span className="panel-note">j = 0…n</span></header>
            <InkRule seed={83} />
            <div className="align-panel-body">
              <div className="next-row">
                {next.map((value, j) => {
                  const isTarget = j === n;
                  const show = isTarget ? chosen : value;
                  return (
                    <div key={`next-${j}`} className={`next-cell ${isTarget && chosen === null ? 'is-pending' : ''} ${isTarget && chosen !== null ? 'is-new' : ''}`}>
                      <span className="next-index">j={j}</span>
                      <span className="next-value">{show === null ? '·' : show}</span>
                    </div>
                  );
                })}
              </div>
              <p className="align-hint">
                {chosen === null
                  ? (en ? 'next[j] = the border of p[0..j-1].' : `next[j] = p[0..j-1] 的 border。`)
                  : (en
                    ? `next[${n}] = ${chosen}: on a mismatch at index ${n} the pattern falls back to index ${chosen} and keeps comparing.`
                    : `next[${n}] = ${chosen}：匹配到第 ${n} 位失配时，模式串回退到下标 ${chosen} 继续比较。`)}
              </p>
            </div>
          </InkCard>
        </aside>
      </div>

      {askGuide && (
        <div className="align-modal" role="dialog" aria-modal="true" aria-labelledby="align-modal-title">
          <div className="align-modal-card">
            <button className="align-modal-close" type="button" aria-label={t('关闭引导提示')} onClick={declineGuide}>×</button>
            <p className="align-modal-eyebrow">{t('第一次来？')}</p>
            <h2 id="align-modal-title">{t('要不要先看引导？')}</h2>
            <p className="align-modal-text">
              {en
                ? <>The guide walks four steps on <b>ABABAB</b>: find the position → find a valid overlap → exclude the whole string → pick the longest, in about a minute. Presets and custom strings unlock afterwards.</>
                : <>引导固定用 <b>ABABAB</b> 带你走四步：认位置 → 找到合法重叠 → 排除整串 → 选最长，大约 1 分钟。结束后才解锁预选与自定义字符串。</>}
            </p>
            <div className="align-modal-actions">
              <button className="primary-button" type="button" autoFocus onClick={acceptGuide}>{t('开始引导')}</button>
              <button className="secondary-button" type="button" onClick={declineGuide}>{t('先自己试试')}</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
