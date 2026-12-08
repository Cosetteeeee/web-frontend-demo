import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CornerDownLeft, Dices, Pause, Play, RotateCcw, Search } from 'lucide-react';
import alignData from '../../data/d2.json';
import InkCard from './InkCard.jsx';
import { judgeAlignment, longestValid, nextArray } from '../align/align.js';

const PROMPT_KEY = 'align:guide-prompt';

const STORAGE = {
  preset: 'align:preset',
  custom: 'align:custom',
  candidates: 'align:candidates',
  chosen: 'align:chosen',
};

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

function isValidText(value) {
  return typeof value === 'string'
    && value.length >= CUSTOM_LIMIT.min
    && value.length <= CUSTOM_LIMIT.max
    && VALID_TEXT.test(value);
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
  const initial = useMemo(readStored, []);
  const [presetId, setPresetId] = useState(initial.preset);
  const [customText, setCustomText] = useState(initial.custom);
  const [customInput, setCustomInput] = useState(initial.customInput);
  const [customError, setCustomError] = useState('');
  const [offset, setOffset] = useState(0);
  const [checked, setChecked] = useState(null);
  const [guess, setGuess] = useState(null);
  const [judged, setJudged] = useState({ right: 0, total: 0 });
  const [candidates, setCandidates] = useState(initial.candidates);
  const [chosen, setChosen] = useState(initial.chosen);
  const [playing, setPlaying] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [rate, setRate] = useState(1);
  /* 引导：intro（欢迎）→ task（任务）→ done（自由实验） */
  const [guide, setGuide] = useState(() => (localStorage.getItem('align:guide') === 'done' ? 'done' : 'intro'));
  const [pick, setPick] = useState(null);
  const [pickError, setPickError] = useState('');
  const [taskDone, setTaskDone] = useState(false);
  const [guideStep, setGuideStep] = useState(0);
  const [guideError, setGuideError] = useState('');
  const [chooseError, setChooseError] = useState('');
  const [stageWidth, setStageWidth] = useState(0);
  const [askGuide, setAskGuide] = useState(() => {
    try { return sessionStorage.getItem(PROMPT_KEY) !== '1'; } catch { return true; }
  });
  const [coach, setCoach] = useState(false);
  const replayRef = useRef(null);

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
  const presetLabel = isCustom ? `自定义 ${customText}` : (guideActive ? GUIDE_TEXT : preset.label);
  const pattern = guideActive ? GUIDE_TEXT : (isCustom ? customText : preset.text);
  const n = pattern.length;
  const MIN_L = 1;                   // 允许只保留 1 个字符的重叠，L=1 也是合法候选
  const MAX_OFFSET = n - MIN_L;      // 下条最多右移的格数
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

  useEffect(() => {
    const element = benchRef.current;
    if (!element) return undefined;
    const measure = () => setStageWidth(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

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
      setCustomError(`请输入 ${CUSTOM_LIMIT.min}–${CUSTOM_LIMIT.max} 个大写字母（A–Z）`);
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
        setGuideError(`目标是对到 L=${GUIDE_TEXT.length - 2}：把下条向右拖 2 格，再检查。`);
      }
    } else if (guideStep === 2) {
      if (result.L === n && !result.valid) {
        if (guess === false) {
          setTaskDone(true);
          setGuideError('');
        } else {
          setGuideError('先选“不合法”，再检查整串重叠。');
        }
      } else {
        setGuideError('把下条拖回完全重叠（L=6），再检查。');
      }
    } else if (guideStep === 3 && result.L === 2 && result.valid) {
      setGuideError('');
    }
  };

  const choose = () => {
    if (!best) return;
    if (guide === 'task' && guideStep === 3) {
      if (validCandidates.length < 2) {
        setGuideError('先在 L=2 点一次“检查此对齐”，收集两条合法候选。');
        return;
      }
      if (best.L !== GUIDE_TEXT.length - 2) {
        setGuideError('最长候选应为 4，请检查 L=4 是否已经记录。');
        return;
      }
    }
    const actual = next[n];
    if (actual > best.L) {
      setChooseError(`查找错误：漏了 L=${actual}，先检查它再选最长。`);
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
      setPickError(index === 0 ? '第 0 位是前缀的第一个字符，再往右一格。' : '前缀从第 0 位开始，最后一个字符在第 ' + target + ' 格。');
    }
  };

  const guideProgress = Array.from({ length: GUIDE_TASKS.length }, (_, index) => (
    index < guideStep || (index === guideStep && taskDone) ? '●' : index === guideStep ? '◉' : '○'
  )).join(' ');
  const guidePicking = guide === 'task' && guideStep === 0 && !taskDone;

  return (
    <main className="align-page">
      <header className="align-head">
        <div className="align-head-copy">
          <div className="align-head-title">
            <h1>最长相等真前后缀</h1>
            <button
              className={`align-replay ${coach ? 'is-coach' : ''}`}
              type="button"
              ref={replayRef}
              onClick={replayGuide}
            >重看引导</button>
            {coach && <span className="align-coach" role="status">想看引导？点这里「重看引导」</span>}
          </div>
          <p className="align-lead">拖动下条字符带，让它的前缀与上条的后缀重叠；先判断这次对齐是否合法，再点检查核对；检查过的条目会进入候选表，最后选出最长的一个——它就是 <code>next[{n}]</code>。</p>
        </div>
      </header>

      <div className="align-body">
        <InkCard className="align-stage" aria-label="对齐实验区">
          {guide === 'intro' && !askGuide && (
            <div className="align-intro">
              <div className="align-intro-card">
                <h2>先花 30 秒认识它</h2>
                <ul>
                  <li><b>前缀</b>：从第 0 位开始的一段</li>
                  <li><b>后缀</b>：到末尾结束的一段</li>
                  <li><b>真前后缀</b>：不能等于整个字符串</li>
                </ul>
                <div className="align-actions">
                  <button className="primary-button" type="button" onClick={startGuide}>开始引导</button>
                  <button className="secondary-button" type="button" onClick={finishGuide}>直接进入</button>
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
                  className={`align-cell ${i >= suffixStart ? 'is-suffix' : ''} ${chosen === L && i >= suffixStart ? 'is-chosen' : ''} ${guide === 'task' && taskDone && i <= Math.min(1, n - 1) ? 'is-prefix' : ''} ${guide === 'task' && taskDone && i >= n - 2 ? 'is-suffix' : ''} ${pick === i && pickError ? 'is-wrong-pick' : ''}`}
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
              aria-label="拖动下条字符带调整对齐长度"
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
          <p className="align-caption">上条固定 = 已匹配部分 <span className="is-mono">p[0..{n - 1}]</span>；下条可拖动，向右拖动 1 格 = 重叠长度减 1。</p>

          {guide === 'task' ? (
            <div className="align-guide-bar">
              <span className="align-guide-dots" aria-label={`引导进度 ${guideStep + (taskDone ? 1 : 0)} / ${GUIDE_TASKS.length}`}>{guideProgress}</span>
              <span className="align-hint">任务 {guideStep + 1} / {GUIDE_TASKS.length} · {GUIDE_TASKS[guideStep].short}</span>
              <button className="secondary-button" type="button" onClick={finishGuide}>跳过引导</button>
            </div>
          ) : (
          <div className="align-transport">
            <div className="align-transport-left">
              <span className="step-readout"><span className="step-hash">L</span><strong>{L}</strong><span>/ {n}</span></span>
              <span className="align-offset">偏移 {offset} 格</span>
            </div>
            <div className="transport-controls">
              <button className="icon-button" type="button" aria-label="重置" onClick={reset}><RotateCcw size={16} /></button>
              <button className="icon-button" type="button" aria-label="上一候选" disabled={L >= n} onClick={() => { setPlaying(false); setL(L + 1); }}><ArrowLeft size={16} /></button>
              <button className="play-button" type="button" aria-label={playing ? '暂停遍历' : '自动遍历'} onClick={() => { if (playing) { setPlaying(false); return; } if (L <= MIN_L) setL(n); setChecked(judgeAlignment(pattern, L <= MIN_L ? n : L)); setPlaying(true); }}>
                {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
              </button>
              <button className="icon-button" type="button" aria-label="下一候选" disabled={L <= MIN_L} onClick={() => { setPlaying(false); setL(L - 1); }}><ArrowRight size={16} /></button>
            </div>
            <div className="align-transport-right">
              <select className="speed-select" aria-label="速度" value={rate} onChange={(event) => setRate(Number(event.target.value))}>
                {[0.5, 1, 1.5, 2].map((value) => <option key={value} value={value}>{value}×</option>)}
              </select>
            </div>
          </div>
          )}

          <footer className="align-rules">
            {alignData.rules.map((rule) => <p key={rule}>{rule}</p>)}
          </footer>
        </InkCard>

        <aside className="align-side" data-guide={guide}>
          <InkCard className="align-panel align-strings" aria-label="预选字符串">
            <header className="panel-header">
              <div className="panel-title"><Search size={15} />预选字符串</div>
              <span className="panel-note">{guideActive ? '引导固定用例' : presetLabel}</span>
            </header>
            <div className="ink-rule" />
            <div className="align-panel-body">
              {guideActive ? (
                <div className="align-guide-example">
                  <span>引导示例</span>
                  <strong>{GUIDE_TEXT}</strong>
                  <small>固定用例；结束引导后可切换预设或自定义</small>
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
                    placeholder={`${CUSTOM_LIMIT.min}–${CUSTOM_LIMIT.max} 个大写字母，输入后点应用`}
                    aria-label="自定义字符串"
                    onChange={(event) => setCustomInput(event.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
                    onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); applyCustom(); } }}
                  />
                  <div className="apply-row">
                    <button
                      className="icon-button roll-button"
                      type="button"
                      aria-label="随机生成一个带相等前后缀的字符串"
                      title="随机生成一个带相等前后缀的字符串"
                      onClick={randomString}
                    ><Dices size={16} /></button>
                    <button className="primary-button apply-button" type="button" onClick={applyCustom}><Check size={14} />应用</button>
                  </div>
                  <div className="config-divider" />
                  <div className="field-group scenario-group">
                    <span className="field-label">情景预选</span>
                    <div className="preset-list" role="group" aria-label="情景预选">
                      {alignData.presets.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`preset-button ${item.id === presetId ? 'is-active' : ''}`}
                          aria-pressed={item.id === presetId}
                          title={item.note}
                          onClick={() => switchPreset(item.id)}
                        >{item.label}</button>
                      ))}
                    </div>
                  </div>
                  {customError
                    ? <p className="field-help is-error" role="alert">{customError}</p>
                    : <p className="field-help">{isCustom ? '自定义字符串已生效。' : preset.note}</p>}
                </>
              )}
            </div>
          </InkCard>

          {guide === 'task' && (
            <InkCard className="align-panel align-task" aria-label="引导任务">
              <header className="panel-header">
                <div className="panel-title">
                  <Search size={15} />引导
                  <button className="secondary-button align-task-skip" type="button" onClick={finishGuide}>跳过引导</button>
                </div>
                <span className="panel-note">任务 {guideStep + 1} / {GUIDE_TASKS.length}</span>
              </header>
              <div className="ink-rule" />
              <div className="align-panel-body">
                {taskDone ? (
                  <p className="align-guess-result is-right"><Check size={13} /> 本步完成</p>
                ) : (
                  <>
                    <h3 className="align-task-title">{GUIDE_TASKS[guideStep].title}</h3>
                    <p className="align-hint">{GUIDE_TASKS[guideStep].prompt}</p>
                    {guideStep === 0 && pickError && <p className="align-hint is-warn">{pickError}</p>}
                    {guideError && <p className="align-hint is-warn">{guideError}</p>}
                    {guideStep > 0 && <p className="align-hint">当前 L = <b>{L}</b> / {n}</p>}
                  </>
                )}
                {taskDone && <p className="align-hint">{GUIDE_TASKS[guideStep].done}</p>}
                <div className="align-actions">
                  <button className="primary-button" type="button" disabled={!taskDone} onClick={nextTask}>
                    {guideStep === GUIDE_TASKS.length - 1 ? '进入实验台' : '下一步'}
                  </button>
                </div>
              </div>
            </InkCard>
          )}
          <InkCard className="align-panel" aria-label="判定结果">
            <header className="panel-header"><div className="panel-title"><Search size={15} />判定</div><span className="panel-note">{presetLabel}</span></header>
            <div className="ink-rule" />
            <div className="align-panel-body">
              <div className="align-factline">
                <span>L <b>{L}</b></span>
                <span>前缀 <b className="is-mono">{live?.prefix}</b></span>
                <span>后缀 <b className="is-mono">{live?.suffix}</b></span>
              </div>

              {verdict ? (
                <>
                  <div className={`align-verdict ${verdict.valid ? 'is-valid' : 'is-invalid'}`}>
                    <p className="align-verdict-title">
                      {verdict.valid ? <><Check size={14} />合法对齐</> : <><CornerDownLeft size={14} />不合法</>}
                    </p>
                    <ul>
                      {!verdict.equal && <li>第 {verdict.firstDiff + 1} 个字符不同：{verdict.compared[verdict.firstDiff].a} ≠ {verdict.compared[verdict.firstDiff].b}</li>}
                      {verdict.equal && !verdict.proper && <li>前后缀相等，但覆盖整串，不是<b>真</b>前后缀</li>}
                      {verdict.valid && <li>{verdict.prefix} 既是前缀又是后缀，可复用 {verdict.L} 个字符</li>}
                    </ul>
                  </div>
                  {guess !== null && (
                    <p className={`align-guess-result ${guess === verdict.valid ? 'is-right' : 'is-wrong'}`}>
                      {guess === verdict.valid ? '判断正确' : '判断错误'}
                      {judged.total > 0 && <span>（累计 {judged.right} / {judged.total}）</span>}
                    </p>
                  )}
                  <div className="align-actions">
                    <button className="secondary-button" type="button" onClick={() => { setChecked(null); setGuess(null); }}>重新判断</button>
                  </div>
                </>
              ) : (
                <>
                  <div className="align-guess">
                    <p className="align-guess-title">先判断：这算合法的相等真前后缀吗？</p>
                    <div className="align-guess-actions">
                      <button type="button" className={`align-guess-btn ${guess === true ? 'is-picked is-valid' : ''}`} aria-pressed={guess === true} onClick={() => setGuess(true)}>合法</button>
                      <button type="button" className={`align-guess-btn ${guess === false ? 'is-picked is-invalid' : ''}`} aria-pressed={guess === false} onClick={() => setGuess(false)}>不合法</button>
                    </div>
                  </div>
                  <div className="align-actions">
                    <button className="primary-button" type="button" onClick={checkNow}>检查此对齐</button>
                  </div>
                </>
              )}
            </div>
          </InkCard>

          <InkCard className="align-panel align-cands-panel" aria-label="候选表">
            <header className="panel-header"><div className="panel-title"><CornerDownLeft size={15} />候选表</div><span className="panel-note">{candidates.length} 条 · 合法 {validCandidates.length}</span></header>
            <div className="ink-rule" />
            <div className="align-panel-body">
              {candidates.length ? (
                <table className="align-cands">
                  <thead><tr><th>长度</th><th>前缀</th><th>后缀</th><th>结果</th></tr></thead>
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
              ) : <p className="align-hint">检查过的对齐会记在这里。</p>}
            </div>
            <div className="align-panel-foot">
              {chooseError && <p className="align-hint is-warn">{chooseError}</p>}
              <div className="align-actions">
                <button
                  className="primary-button"
                  type="button"
                  disabled={!best || chosen === best.L || (guide === 'task' && guideStep === 3 && validCandidates.length < 2)}
                  onClick={choose}
                >
                  选中最长{best ? `（${best.L}）` : ''}
                </button>
              </div>
            </div>
          </InkCard>

          {guide === 'done' && (
          <InkCard className="align-panel" aria-label="next 数组">
            <header className="panel-header"><div className="panel-title"><ArrowRight size={15} />next 数组</div><span className="panel-note">j = 0…n</span></header>
            <div className="ink-rule" />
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
                  ? `next[j] = p[0..j-1] 的 border。`
                  : `next[${n}] = ${chosen}：匹配到第 ${n} 位失配时，模式串回退到下标 ${chosen} 继续比较。`}
              </p>
            </div>
          </InkCard>
          )}
        </aside>
      </div>

      {askGuide && (
        <div className="align-modal" role="dialog" aria-modal="true" aria-labelledby="align-modal-title">
          <div className="align-modal-card">
            <button className="align-modal-close" type="button" aria-label="关闭引导提示" onClick={declineGuide}>×</button>
            <p className="align-modal-eyebrow">第一次来？</p>
            <h2 id="align-modal-title">要不要先看引导？</h2>
            <p className="align-modal-text">引导固定用 <b>ABABAB</b> 带你走四步：认位置 → 找到合法重叠 → 排除整串 → 选最长，大约 1 分钟。结束后才解锁预选与自定义字符串。</p>
            <div className="align-modal-actions">
              <button className="primary-button" type="button" autoFocus onClick={acceptGuide}>开始引导</button>
              <button className="secondary-button" type="button" onClick={declineGuide}>先自己试试</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
