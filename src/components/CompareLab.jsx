import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, Columns2, Dices, GitCompareArrows, Pause, Play, RotateCcw, SkipBack, SkipForward, StepForward } from 'lucide-react';
import compareData from '../../data/d3.json';
import InkCard from './InkCard.jsx';
import Splitter from './Splitter.jsx';
import { buildCompare, nextMismatchFrame } from '../compare/engine.js';
import { createDrive, createDriveAt, driveChoose, driveKmpState, driveRewindToDecision, driveStep, driveToDecision, driveUndo, naiveAt, packDrive, unpackDrive } from '../compare/drive.js';
import { usePrefs } from '../prefs.js';
import { translate } from '../i18n.js';

const PRESET_KEY = 'compare:preset';
const CUSTOM_KEY = 'compare:custom';
const CUSTOM_MAX_TEXT = 16;
const CUSTOM_MAX_PATTERN = 10;
const BEST_KEY = 'compare:drive-best';
const SPLIT_KEY = 'compare:split';
const SPLIT_HANDLE = 12;
/* 两栏各留 340px，且最多偏离中线 15%：比可视化/对齐页的右栏（300px ~ 38% 视口）收窄 */
const SPLIT_MIN_PX = 340;
const SPLIT_MAX_SHIFT = 0.15;
const STATE_KEY = 'compare:state';
const INTRO_KEY = 'compare:drive-intro';
const RATES = [0.5, 1, 1.5, 2];

function clampSplit(ratio, track) {
  if (!track) return 0.5;
  const low = Math.max(0.5 - SPLIT_MAX_SHIFT, SPLIT_MIN_PX / track);
  const high = Math.min(0.5 + SPLIT_MAX_SHIFT, 1 - SPLIT_MIN_PX / track);
  return low > high ? 0.5 : Math.min(Math.max(ratio, low), high);
}

function statusOf(side, state, en) {
  if (state.equal === null && !state.done) {
    return en
      ? `Ready: next compare text[${state.i}] with pattern[${state.j}].`
      : `准备就绪：下一个比较 text[${state.i}] 与 pattern[${state.j}]。`;
  }
  if (state.found) {
    return en
      ? `Match found — start at text[${state.align}].`
      : `匹配成功：起点 text[${state.align}]。`;
  }
  if (state.done) {
    return en ? 'Finished: no match, return -1.' : '已结束：没有匹配，返回 -1。';
  }
  if (side === 'naive') {
    if (state.equal) {
      return en
        ? `text[${state.i}] = pattern[${state.j}] → equal, j advances.`
        : `text[${state.i}] 与 pattern[${state.j}] 相等，j 前进。`;
    }
    const nextI = state.start + 1;
    const retreat = nextI < state.i ? `（i 回退 ${state.i - nextI} 格）` : '';
    return en
      ? `text[${state.i}] ≠ pattern[${state.j}] → mismatch: start ${state.start} → ${nextI}, next comparison from i = ${nextI}${nextI < state.i ? ` (i moves back ${state.i - nextI})` : ''}.`
      : `text[${state.i}] ≠ pattern[${state.j}] 失配：起点 ${state.start} → ${nextI}，下一次比较从 i = ${nextI} 重新开始${retreat}。`;
  }
  if (state.equal) {
    return en
      ? `text[${state.i}] = pattern[${state.j}] → equal, i and j advance together.`
      : `text[${state.i}] 与 pattern[${state.j}] 相等，i、j 同时前进。`;
  }
  if (state.j > 0) {
    return en
      ? `Mismatch → j = next[${state.j - 1}] = ${state.fallbackTo}, reuse ${state.fallbackTo} chars, i stays at ${state.i}.`
      : `失配 → j = next[${state.j - 1}] = ${state.fallbackTo}，复用 ${state.fallbackTo} 个字符，i 停在 ${state.i}。`;
  }
  return en
    ? `Mismatch with j = 0 → only i advances, i → ${state.i + 1}.`
    : `失配且 j = 0 → 只前进 i（i → ${state.i + 1}）。`;
}

/** 接管模式的状态行：优先说明"下一步要你做什么"，结束时给结论。 */
function driveStatus(drive, en) {
  if (drive.status === 'fallback') {
    return en
      ? 'Mismatch — click a cell of the pattern to choose where to restart (only a reusable prefix is allowed).'
      : '失配了：点模式串的某一格，决定从哪一格重新对接（只能复用已匹配的前缀）。';
  }
  if (drive.status === 'found') {
    return en ? `Found it — the match starts at text[${drive.foundAt}].` : `找到了：匹配起点是 text[${drive.foundAt}]。`;
  }
  if (drive.status === 'missed') {
    return en ? 'Search ended without a match.' : '搜索结束，没有找到匹配。';
  }
  if (drive.status === 'failed') {
    return en ? 'Search ended: no match here (same conclusion as KMP).' : '搜索结束：这段文本确实没有匹配（与 KMP 一致）。';
  }
  return statusOf('kmp', driveKmpState(drive), en);
}

function Column({ side, state, text, pattern, lps, en, driven = false, phase = null, pickable = false, onPick, onPreview, onInvite, onExit, previewK = null, previewValid = true, statusText, preview, note, extra, iText, revealMs = 0 }) {
  const isKmp = side === 'kmp';
  const cueId = useId();
  const align = Math.max(0, state.align);
  const matched = state.matched;
  const active = !state.done;
  /* 悬停某一格时：要复用的模式前缀与文本后缀用中性色圈出来，
     「这一格能不能选」只标在悬停的那一格上——别把已匹配的绿色整片染红 */
  const previewed = previewK !== null;
  const previewClass = 'is-preview';
  const verdictClass = previewed ? (previewValid ? 'is-verdict-ok' : 'is-verdict-bad') : '';
  const suffixStart = previewed ? state.i - previewK : 0;

  /* 比较带按卡片宽度自动缩放：短串不缩成一撮，长串也不撑破卡片 */
  const wrapRef = useRef(null);
  const [cell, setCell] = useState(46);
  useEffect(() => {
    const element = wrapRef.current;
    if (!element) return undefined;
    const measure = () => {
      if (!element.clientWidth) return;
      const longest = Math.max(text.length, pattern.length, 1);
      const fit = Math.floor((element.clientWidth - 28) / longest) - 4;
      /* 上限随卡片宽度成比例放大（58px 起步），窗口更大时字符跟着变大，而不是缩在一角；
         下限 28 留给自定义长串，内置情景不会触到 */
      const proportional = Math.max(58, Math.round(element.clientWidth * 0.072));
      let size = Math.min(proportional, Math.max(28, fit));
      if (element.clientHeight) {
        /* 两行字符 + 行距 + 下方的决策槽都要留在舞台里 */
        size = Math.max(28, Math.min(size, Math.floor((element.clientHeight - 34) / 2.83)));
      }
      setCell(size);
    };
    measure();
    const frame = window.requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    const onVisible = () => { if (!document.hidden) measure(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [text, pattern]);

  const statusLine = statusText || statusOf(side, state, en);

  /* 失配红要等指针环到位才出现（和“框先走、色跟上”的绿色过程一致）。
     key 同步比较：换步的这一帧立即隐藏，计时到位移时长后再放出，不会闪一帧。 */
  const revealKey = `${state.i}|${state.j}|${state.equal}|${state.align}|${state.matched}`;
  const [badKey, setBadKey] = useState(revealKey);
  const badReady = badKey === revealKey;
  useEffect(() => {
    if (badReady) return undefined;
    const timer = window.setTimeout(() => setBadKey(revealKey), Math.max(0, revealMs));
    return () => window.clearTimeout(timer);
  }, [revealKey, badReady, revealMs]);


  return (
    <InkCard className={`cmp-col${driven && isKmp ? ' is-control' : ''}`} aria-label={isKmp ? 'KMP' : en ? 'Naive matching' : '朴素匹配'}>
      <header className="panel-header">
        <div className="panel-title">
          {isKmp ? <GitCompareArrows size={15} /> : <Columns2 size={15} />}
          <span>{isKmp ? 'KMP' : en ? 'Naive matching' : '朴素匹配'}</span>
          {driven && (
            <span className={`cmp-col-mode${isKmp ? ' is-live' : ''}`}>
              {isKmp && <i className="cmp-col-mode-dot" aria-hidden="true" />}
              {isKmp ? (en ? 'You control' : '由你控制') : (en ? 'Auto comparison' : '自动对照')}
            </span>
          )}
        </div>
        <span className="cmp-badge">
          {state.comparisons} {en ? (state.comparisons === 1 ? 'comparison' : 'comparisons') : '次比较'}
        </span>
      </header>
      <div className="ink-rule" />
      <div className="cmp-col-body">
        <div className="cmp-strip-wrap" ref={wrapRef}>
          <div className="cmp-strip" style={{ '--cmp-cell': `${cell}px` }}>
            <div className="cmp-row">
              {active && (
                <span
                  className={`cmp-cursor ${state.equal === false && badReady ? 'is-bad' : ''}`}
                  style={{ transform: `translateX(calc((var(--cmp-cell) + var(--cmp-gap)) * ${state.i}))` }}
                  aria-hidden="true"
                />
              )}
              {[...text].map((ch, index) => {
                const current = active && index === state.i;
                const bad = current && state.equal === false;
                return (
                  <span
                    key={`t-${index}`}
                    className={`cmp-cell ${index >= align && index < align + matched ? 'is-matched' : ''} ${current ? 'is-current' : ''} ${bad && badReady ? 'is-bad' : ''} ${previewed && index >= suffixStart && index < state.i ? previewClass : ''}`}
                  >
                    <span className="cmp-cell-index">{index}</span>
                    {ch}
                  </span>
                );
              })}
            </div>
            <div className="cmp-pattern-wrap">
              <div
                className={`cmp-row cmp-row--pattern ${pickable ? 'is-picking' : ''}`}
                style={{ marginLeft: `calc((var(--cmp-cell) + var(--cmp-gap)) * ${align})` }}
              >
                {active && (
                  <span
                    className={`cmp-cursor ${state.equal === false && badReady ? 'is-bad' : ''}`}
                    style={{ transform: `translateX(calc((var(--cmp-cell) + var(--cmp-gap)) * ${state.j}))` }}
                    aria-hidden="true"
                  />
                )}
                {[...pattern].map((ch, index) => {
                  const current = active && index === state.j;
                  const bad = current && state.equal === false;
                  const canPick = pickable && index < state.j;
                  return (
                    <span
                      key={`p-${index}`}
                      className={`cmp-cell ${index < matched ? 'is-matched' : ''} ${current ? 'is-current' : ''} ${bad && badReady ? 'is-bad' : ''} ${canPick ? 'is-pickable' : ''} ${previewed && index < previewK ? previewClass : ''} ${previewed && index === previewK ? verdictClass : ''}`}
                      role={canPick ? 'button' : undefined}
                      tabIndex={canPick ? 0 : undefined}
                      aria-label={canPick ? (en ? `Restart KMP from pattern cell ${index}` : `回退到模式串第 ${index} 格`) : undefined}
                      aria-describedby={canPick && isKmp ? cueId : undefined}
                      onClick={canPick ? () => onPick(index) : undefined}
                      onMouseEnter={canPick ? () => onPreview?.(index) : undefined}
                      onMouseLeave={canPick ? () => onPreview?.(null) : undefined}
                      onFocus={canPick ? () => onPreview?.(index) : undefined}
                      onBlur={canPick ? () => onPreview?.(null) : undefined}
                      onKeyDown={canPick ? (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onPick(index); } } : undefined}
                    >
                      <span className="cmp-cell-index">{index}</span>
                      {ch}
                    </span>
                  );
                })}
              </div>
              {isKmp && (
                <div className="cmp-decision">
                  {driven ? (
                    <>
                      <p className={`cmp-decision-text${pickable ? ' is-live' : ''}`} id={cueId} role={pickable ? 'status' : undefined}>
                        {phase === 'fallback'
                          ? (en ? 'Your turn: click a pattern cell to choose the fallback.' : '轮到你了：点击模式串的一格，选择回退位置')
                          : phase === 'compare'
                            ? (en ? 'You drive KMP — it stops only at a mismatch.' : '你在驾驶 KMP —— 只在失配时停下来等你')
                            : (en ? 'Round over — replay or exit.' : '本局结束 —— 再来一局，或退出接管')}
                      </p>
                      <button className="cmp-decision-exit" type="button" onClick={onExit}>{en ? 'Exit drive' : '退出接管'}</button>
                    </>
                  ) : (
                    <>
                      <span className="cmp-decision-hint">{en ? 'Fallback is automatic' : '失配回退自动选'}</span>
                      <button className="cmp-decision-invite" type="button" onClick={onInvite}>{en ? 'Take over KMP' : '我来接管 KMP'} →</button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="cmp-col-foot">
          <div className="cmp-col-status">
            <p className="cmp-status">{statusLine}</p>
            {iText !== undefined && (
              <span className="cmp-i" title={isKmp ? 'KMP 的主串指针 i' : '朴素匹配的主串指针 i'}>i {iText}</span>
            )}
          </div>
          {isKmp ? (
            <div className="cmp-next" aria-label="next 表">
              <span className="cmp-chip-label">next</span>
              {lps.map((value, index) => (
                <span
                  key={index}
                  className={`cmp-chip ${state.fallbackTo !== null && index === (state.chipIndex ?? state.j - 1) ? 'is-used' : ''}`}
                >
                  {value}
                </span>
              ))}
            </div>
          ) : <div className="cmp-next cmp-next--placeholder" aria-hidden="true" />}
          <div className="cmp-col-flash">
            {preview}
            {note}
            {extra}
          </div>
        </div>
      </div>
    </InkCard>
  );
}

export default function CompareLab({ active = true }) {
  const prefs = usePrefs();
  const en = prefs.lang === 'en';
  const t = (text) => translate(text, prefs.lang);
  /* 自定义串：右上角情景下方的输入框，应用后与内置情景同权 */
  const [custom, setCustom] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CUSTOM_KEY) || 'null');
      if (saved && typeof saved.text === 'string' && typeof saved.pattern === 'string' && saved.text && saved.pattern) {
        return { text: saved.text, pattern: saved.pattern };
      }
    } catch { /* 隐私模式下忽略 */ }
    return { text: '', pattern: '' };
  });
  const [presetId, setPresetId] = useState(() => {
    const saved = localStorage.getItem(PRESET_KEY);
    const savedCustom = (() => {
      try { return JSON.parse(localStorage.getItem(CUSTOM_KEY) || 'null'); } catch { return null; }
    })();
    if (saved === 'custom' && savedCustom && savedCustom.text && savedCustom.pattern) return 'custom';
    return compareData.presets.some((item) => item.id === saved) ? saved : compareData.presets[0].id;
  });
  const preset = presetId === 'custom' && custom.text
    ? { id: 'custom', text: custom.text, pattern: custom.pattern, label: '自定义', labelEn: 'Custom', note: '', noteEn: '' }
    : (compareData.presets.find((item) => item.id === presetId) || compareData.presets[0]);
  /* 常驻输入行的两个框：左文本、右模式串，一起应用 */
  const [customDraft, setCustomDraft] = useState(() => (
    presetId === 'custom' && custom.text ? { text: custom.text, pattern: custom.pattern } : { text: '', pattern: '' }
  ));
  const [customError, setCustomError] = useState('');
  const customTextRef = useRef(null);
  /* 两栏之间的竖分隔条：比例存起来，窄屏竖排时不生效 */
  const [splitRatio, setSplitRatio] = useState(() => {
    const saved = Number(localStorage.getItem(SPLIT_KEY));
    return Number.isFinite(saved) && saved > 0 ? Math.min(Math.max(saved, 0.2), 0.8) : 0.5;
  });
  const [bodyWidth, setBodyWidth] = useState(0);
  const [stacked, setStacked] = useState(() => window.matchMedia('(max-width: 900px)').matches);
  const bodyRef = useRef(null);
  const splitStartRef = useRef(splitRatio);
  const splitRef = useRef(splitRatio);
  splitRef.current = splitRatio;
  const run = useMemo(() => buildCompare(preset.text, preset.pattern), [preset.text, preset.pattern]);
  const frames = run.frames;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  /* 接管模式：null = 对照演示；否则是用户自己驾驶 KMP 的一局 */
  const [drive, setDrive] = useState(null);
  const [drivePlaying, setDrivePlaying] = useState(false);
  const [best, setBest] = useState(() => {
    try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; } catch { return {}; }
  });
  /* 首次接管先弹规则卡；悬停回退格时预览"前缀 vs 文本后缀"是否对得上 */
  const [introOpen, setIntroOpen] = useState(false);
  const [introSeen, setIntroSeen] = useState(() => {
    try { return localStorage.getItem(INTRO_KEY) === '1'; } catch { return false; }
  });
  const [preview, setPreview] = useState(null);

  const last = frames.length - 1;
  const cursor = Math.min(index, last);
  const frame = frames[cursor];
  const previous = frames[Math.max(0, cursor - 1)];
  const atEnd = cursor >= last;

  const driveActive = Boolean(drive);
  const kmpState = driveActive ? driveKmpState(drive) : frame.kmp;
  const naiveState = driveActive ? naiveAt(run, drive.comparisons) : frame.naive;

  /* 照着难点一：普通步 30 帧（1s），失配/找到的强调步 45 帧（1.5s），
     位移只占步长的 55%，其余时间静止；颜色在高亮变化的那一帧直接翻转。 */
  const weightOf = (state) => (state && (state.found || state.equal === false) ? 1500 : 1000);
  const stepWeight = Math.max(weightOf(naiveState), weightOf(kmpState));
  const motionSeconds = (0.55 * stepWeight) / 1000 / rate;

  useEffect(() => { localStorage.setItem(PRESET_KEY, presetId); }, [presetId]);
  useEffect(() => {
    setPlaying(false);
    setIndex(0);
    /* 接管是页面级状态：换情景不退出，直接在新情景的第一次失配处接手 */
    setDrive((current) => (current ? createDriveAt(run, 0) : null));
    setDrivePlaying(false);
  }, [run]);

  useEffect(() => {
    if (!active) setPlaying(false);
  }, [active]);

  useEffect(() => {
    const element = bodyRef.current;
    if (!element) return undefined;
    const measure = () => setBodyWidth(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const onChange = () => setStacked(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  /* 同标签页内换页再回来：停在原来的步骤 / 接管局面（关掉标签页才重置） */
  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    try {
      const saved = JSON.parse(sessionStorage.getItem(STATE_KEY) || 'null');
      if (!saved || saved.presetId !== presetId) return;
      if (Number.isFinite(saved.index)) setIndex(Math.max(0, Math.min(frames.length - 1, saved.index)));
      if (saved.drive) setDrive(unpackDrive(saved.drive, run));
    } catch { /* 隐私模式下忽略 */ }
  }, []);

  useEffect(() => {
    const save = () => {
      try {
        sessionStorage.setItem(STATE_KEY, JSON.stringify({ presetId, index: cursor, drive: packDrive(drive) }));
      } catch { /* 隐私模式下忽略 */ }
    };
    window.addEventListener('pagehide', save);
    const onHidden = () => { if (document.hidden) save(); };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', onHidden);
    };
  }, [presetId, cursor, drive]);

  const stepTo = useCallback((next) => {
    setPlaying(false);
    setIndex(Math.max(0, Math.min(last, next)));
  }, [last]);

  const reset = useCallback(() => {
    setPlaying(false);
    setIndex(0);
  }, []);

  /* 情景开关：把内置情景的文本与模式串放进输入行，改一个字符就能接着用 */
  const choosePreset = useCallback((item) => {
    setPresetId(item.id);
    setCustomDraft({ text: item.text, pattern: item.pattern });
    setCustomError('');
  }, []);

  /* 自定义情景按钮：已有自定义串就切回去并填好两个框，否则把焦点交给输入行 */
  const useCustom = useCallback(() => {
    if (custom.text && custom.pattern) {
      setPresetId('custom');
      setCustomDraft({ text: custom.text, pattern: custom.pattern });
      setCustomError('');
      return;
    }
    if (customTextRef.current) customTextRef.current.focus();
  }, [custom]);

  const applyCustom = useCallback(() => {
    const text = customDraft.text.trim();
    const pattern = customDraft.pattern.trim();
    if (!text) { setCustomError('empty-text'); return; }
    if (!pattern) { setCustomError('empty-pattern'); return; }
    if (pattern.length > text.length) { setCustomError('longer'); return; }
    const next = { text, pattern };
    setCustom(next);
    try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(next)); } catch { /* 隐私模式下忽略 */ }
    setPresetId('custom');
    setCustomError('');
  }, [customDraft]);

  /* 随机：文本 = 动机重复四次 + 干扰位，模式串 = 动机重复两次 + 首字母，
     模式串必然出现在文本开头，且带一段相等前后缀，随机出来的局面一定看得到回退 */
  const randomCustom = useCallback(() => {
    const pick = () => 'ABC'[Math.floor(Math.random() * 3)];
    let motif = pick() + pick();
    if (motif[0] === motif[1]) motif = motif[0] + pick();
    const next = { text: motif.repeat(4) + pick(), pattern: motif.repeat(2) + motif[0] };
    setCustom(next);
    try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(next)); } catch { /* 隐私模式下忽略 */ }
    setPresetId('custom');
    setCustomDraft(next);
    setCustomError('');
  }, []);

  useEffect(() => {
    if (!playing) return undefined;
    if (cursor >= last) { setPlaying(false); return undefined; }
    const timer = setTimeout(() => setIndex(cursor + 1), stepWeight / rate);
    return () => clearTimeout(timer);
  }, [playing, stepWeight, rate, cursor, last]);

  /* 每次推进/决策都清掉悬停预览，避免提示停在旧的格子上 */
  useEffect(() => { setPreview(null); }, [drive]);

  /* 接管模式：自动比较遇到失配立刻停下，等用户决定回退点 */
  useEffect(() => {
    if (!drive || !drivePlaying) return undefined;
    if (drive.status !== 'compare') { setDrivePlaying(false); return undefined; }
    const timer = setTimeout(() => setDrive((current) => (current && current.status === 'compare' ? driveStep(current) : current)), stepWeight / rate);
    return () => clearTimeout(timer);
  }, [drive, drivePlaying, stepWeight, rate]);

  /* 找到匹配就刷新本组最佳（只记最少比较次数）；drive 必须属于当前这组文本 */
  useEffect(() => {
    if (!drive || drive.run !== run || drive.status !== 'found') return;
    const current = best[presetId];
    if (current != null && current <= drive.comparisons) return;
    const next = { ...best, [presetId]: drive.comparisons };
    setBest(next);
    try { localStorage.setItem(BEST_KEY, JSON.stringify(next)); } catch { /* 隐私模式下忽略 */ }
  }, [best, drive, presetId, run]);

  const startDrive = useCallback(() => {
    setPlaying(false);
    setDrive(createDriveAt(run, cursor));
    setDrivePlaying(false);
    setPreview(null);
    setIntroOpen(false);
    setIntroSeen(true);
    try { localStorage.setItem(INTRO_KEY, '1'); } catch { /* 隐私模式下忽略 */ }
  }, [run, cursor]);
  const dismissIntro = useCallback(() => {
    setIntroOpen(false);
    setIntroSeen(true);
    try { localStorage.setItem(INTRO_KEY, '1'); } catch { /* 隐私模式下忽略 */ }
  }, []);
  const requestDrive = useCallback(() => {
    if (introSeen) { startDrive(); return; }
    setIntroOpen(true);
  }, [introSeen, startDrive]);
  const previewCell = useCallback((k) => {
    if (k === null || !drive || drive.status !== 'fallback') { setPreview(null); return; }
    const prefix = run.pattern.slice(0, k);
    const suffix = run.text.slice(drive.i - k, drive.i);
    setPreview({ k, prefix, suffix, valid: prefix === suffix });
  }, [drive, run]);
  const exitDrive = useCallback(() => {
    /* 退出时把演示停在同一进度上，不回到开头 */
    if (drive) setIndex(Math.max(0, Math.min(last, drive.comparisons - 1)));
    setDrive(null);
    setDrivePlaying(false);
    setPreview(null);
  }, [drive, last]);
  const driveReset = useCallback(() => { setDrive(createDrive(run)); setDrivePlaying(false); }, [run]);
  const driveNext = useCallback(() => { setDrivePlaying(false); setDrive((current) => (current ? driveStep(current) : current)); }, []);
  const driveJump = useCallback(() => { setDrivePlaying(false); setDrive((current) => (current ? driveToDecision(current) : current)); }, []);
  const driveBack = useCallback(() => { setDrivePlaying(false); setDrive((current) => (current ? driveUndo(current) : current)); }, []);
  const drivePick = useCallback((k) => {
    if (!drive) return;
    const next = driveChoose(drive, k);
    /* 选对了就接着播放到下一次失配；选短了保持停下，等用户重选 */
    setDrivePlaying(next.status === 'compare' && !next.warning);
    setDrive(next);
  }, [drive]);
  const driveRechoose = useCallback(() => { setDrivePlaying(false); setDrive((current) => (current ? driveRewindToDecision(current) : current)); }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && introOpen) { dismissIntro(); return; }
      const el = event.target;
      /* 焦点在分隔条上时方向键留给它调宽度，不跟着单步动画 */
      if (el && el.closest && el.closest('.splitter')) return;
      const tag = el && el.tagName ? el.tagName : '';
      const typing = el && el.isContentEditable || tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && !['range', 'checkbox', 'radio', 'button', 'submit'].includes(el.type));
      if (typing) return;
      if (event.key === 'ArrowRight') { event.preventDefault(); if (driveActive) driveNext(); else stepTo(cursor + 1); }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); if (driveActive) driveBack(); else stepTo(cursor - 1); }
      else if (event.code === 'Space') { event.preventDefault(); if (driveActive) setDrivePlaying((value) => !value); else setPlaying((value) => !value); }
      else if (event.key.toLowerCase() === 'r') { if (driveActive) driveReset(); else reset(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cursor, dismissIntro, driveActive, driveBack, driveNext, driveReset, introOpen, reset, stepTo]);

  const driveNote = driveActive ? (
    drive.error
      ? <p className="cmp-note is-error">{drive.error}</p>
      : drive.status !== 'fallback' && drive.warning
        ? (
          <p className="cmp-note is-warn">
            {drive.warning}
            <button className="cmp-note-action" type="button" onClick={driveRechoose}>{en ? 'Pick again' : '换一个回退点'}</button>
          </p>
        )
        : null
  ) : null;

  const naiveI = driveActive
    ? <b>{naiveState.i}</b>
    : <><b>{previous.naive.i}</b> → <b>{frame.naive.i}</b></>;
  const kmpI = driveActive
    ? <b>{kmpState.i}</b>
    : <><b>{previous.kmp.i}</b> → <b>{frame.kmp.i}</b></>;

  const previewLine = preview ? (
    <p className={`cmp-preview ${preview.valid ? 'is-ok' : 'is-bad'}`}>
      {preview.k === 0
        ? (en ? 'Reuse nothing — restart from text[i].' : '不复用已匹配字符（从 text[i] 重新开始）。')
        : `${en ? 'Reuse' : '复用'} p[0..${preview.k - 1}] = “${preview.prefix}” ↔ text[${drive.i - preview.k}..${drive.i - 1}] = “${preview.suffix}” · ${preview.valid ? (en ? 'matches' : '对得上') : (en ? 'does NOT match' : '对不上')}`}
    </p>
  ) : null;

  const driveExtra = driveActive && drive.status !== 'compare' && drive.status !== 'fallback' ? (
    <>
      <div className="cmp-drive-summary">
        <span>{en ? 'You' : '你'} <b>{drive.comparisons}</b> {en ? 'cmp' : '次'}</span>
        <span>{en ? 'KMP best' : 'KMP 最优'} <b>{run.kmp.comparisons}</b> {en ? 'cmp' : '次'}</span>
        <span>{en ? 'Naive' : '朴素'} <b>{run.naive.comparisons}</b> {en ? 'cmp' : '次'}</span>
        {best[presetId] != null && <span className="cmp-best">{en ? 'Best' : '最佳'} {best[presetId]}</span>}
      </div>
      {drive.status === 'missed' && (
        <p className="cmp-note is-error">
          {en
            ? `The optimal KMP finds a match at text[${drive.missedAt}]; your fallback skipped it.`
            : `最优 KMP 在 text[${drive.missedAt}] 能找到匹配，你的回退跳过了它。`}
          <button className="cmp-note-action" type="button" onClick={driveRechoose}>{en ? 'Back to that fallback' : '回到那次回退'}</button>
        </p>
      )}
      {drive.status === 'found' && drive.decisions.some((item) => item.k < item.maximal) && (
        <p className="cmp-note is-warn">
          {en
            ? 'One of your fallbacks was shorter than the longest border: this run got lucky, another text would skip the match.'
            : '有一次回退比最长真前后缀短：这次没漏掉是运气，换一段文本可能就跳过匹配了。'}
          <button className="cmp-note-action" type="button" onClick={driveRechoose}>{en ? 'Pick again' : '换一个回退点'}</button>
        </p>
      )}
    </>
  ) : null;

  return (
    <main
      className="cmp-page"
      style={{ '--cmp-motion': `${motionSeconds.toFixed(2)}s` }}
      aria-label={en ? 'Matching and fallback comparison' : '匹配与回退对照'}
    >
      <header className="cmp-head">
        <div className="cmp-head-main">
          <h1>{en ? compareData.titleEn : compareData.title}</h1>
          <p>{en ? 'Watch both algorithms, or decide where KMP falls back yourself.' : '观察两种算法，或亲自决定 KMP 的回退位置。'}</p>
        </div>
        <div className="cmp-head-side">
        <div className="cmp-presets" role="group" aria-label={t('情景')}>
          <span className="cmp-presets-label">{en ? 'Case' : '情景'}</span>
          {compareData.presets.map((item) => (
            <button
              key={item.id}
              className={`preset-button ${item.id === preset.id ? 'is-active' : ''}`}
              type="button"
              title={en ? item.noteEn : item.note}
              onClick={() => choosePreset(item)}
            >
              {en ? item.labelEn : item.label}
            </button>
          ))}
          <button
            className={`preset-button${presetId === 'custom' ? ' is-active' : ''}`}
            type="button"
            title={en ? 'Your own text and pattern' : '用输入行里的文本和模式串'}
            onClick={useCustom}
          >
            {en ? 'Custom' : '自定义'}
          </button>
        </div>
        <div className="cmp-custom" role="group" aria-label={en ? 'Custom strings' : '自定义字符串'}>
          <span className="cmp-custom-label">{en ? 'Input' : '输入'}</span>
          <input
            className="cmp-custom-input cmp-custom-input--text"
            ref={customTextRef}
            value={customDraft.text}
            maxLength={CUSTOM_MAX_TEXT}
            autoCapitalize="characters"
            spellCheck={false}
            placeholder={en ? `Text ≤${CUSTOM_MAX_TEXT}` : `文本 ≤${CUSTOM_MAX_TEXT}`}
            aria-label={en ? 'Text' : '文本'}
            title={en ? `Up to ${CUSTOM_MAX_TEXT} letters` : `最多 ${CUSTOM_MAX_TEXT} 个字母`}
            onChange={(event) => { setCustomDraft((draft) => ({ ...draft, text: event.target.value.toUpperCase().replace(/[^A-Z]/g, '') })); setCustomError(''); }}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); applyCustom(); } }}
          />
          <input
            className="cmp-custom-input cmp-custom-input--pattern"
            value={customDraft.pattern}
            maxLength={CUSTOM_MAX_PATTERN}
            autoCapitalize="characters"
            spellCheck={false}
            placeholder={en ? `Pattern ≤${CUSTOM_MAX_PATTERN}` : `模式串 ≤${CUSTOM_MAX_PATTERN}`}
            aria-label={en ? 'Pattern' : '模式串'}
            title={en ? `Up to ${CUSTOM_MAX_PATTERN} letters` : `最多 ${CUSTOM_MAX_PATTERN} 个字母`}
            onChange={(event) => { setCustomDraft((draft) => ({ ...draft, pattern: event.target.value.toUpperCase().replace(/[^A-Z]/g, '') })); setCustomError(''); }}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); applyCustom(); } }}
          />
          <button
            className="cmp-custom-roll"
            type="button"
            aria-label={en ? 'Random text and pattern' : '随机生成文本与模式串'}
            title={en ? 'Random text and pattern' : '随机生成文本与模式串'}
            onClick={randomCustom}
          >
            <Dices size={15} />
          </button>
          <button className="cmp-custom-apply" type="button" onClick={applyCustom}>
            <Check size={13} />{en ? 'Apply' : '应用'}
          </button>
          {customError && (
            <span
              className="cmp-custom-error"
              role="alert"
              title={customError === 'empty-text'
                ? (en ? 'Fill in the text.' : '先输入文本')
                : customError === 'empty-pattern'
                  ? (en ? 'Fill in the pattern.' : '再输入模式串')
                  : (en ? 'The pattern is longer than the text.' : '模式串不能比文本长')}
            >
              {customError === 'empty-text'
                ? (en ? 'Text first' : '先输入文本')
                : customError === 'empty-pattern'
                  ? (en ? 'Pattern next' : '再输模式串')
                  : (en ? 'Pattern too long' : '模式串过长')}
            </span>
          )}
        </div>
        </div>
      </header>

      <div
        className="cmp-body"
        ref={bodyRef}
        style={!stacked && bodyWidth > SPLIT_HANDLE
          ? { gridTemplateColumns: `${Math.round(clampSplit(splitRatio, bodyWidth - SPLIT_HANDLE) * (bodyWidth - SPLIT_HANDLE))}px ${SPLIT_HANDLE}px minmax(0, 1fr)` }
          : undefined}
      >
        <Column
          side="naive"
          state={naiveState}
          text={run.text}
          pattern={run.pattern}
          lps={run.lps}
          en={en}
          driven={driveActive}
          iText={naiveI}
          revealMs={Math.round(motionSeconds * 1000)}
        />
        <Splitter
          orientation="vertical"
          label={en ? 'Resize the two columns' : '调整两栏的宽度'}
          onStart={() => { splitStartRef.current = clampSplit(splitRef.current, bodyWidth - SPLIT_HANDLE); }}
          onDrag={(delta) => {
            const track = bodyWidth - SPLIT_HANDLE;
            if (!track) return;
            const next = clampSplit((splitStartRef.current * track + delta) / track, track);
            splitRef.current = next;
            setSplitRatio(next);
          }}
          onEnd={() => {
            try { localStorage.setItem(SPLIT_KEY, String(splitRef.current)); } catch { /* 隐私模式下忽略 */ }
          }}
        />
        <Column
          side="kmp"
          state={kmpState}
          text={run.text}
          pattern={run.pattern}
          lps={run.lps}
          en={en}
          driven={driveActive}
          phase={driveActive ? drive.status : null}
          pickable={driveActive && drive.status === 'fallback'}
          onPick={drivePick}
          onInvite={requestDrive}
          onExit={exitDrive}
          onPreview={previewCell}
          previewK={preview ? preview.k : null}
          previewValid={preview ? preview.valid : true}
          preview={driveActive ? previewLine : null}
          statusText={driveActive ? driveStatus(drive, en) : undefined}
          note={driveNote}
          extra={driveExtra}
          iText={kmpI}
          revealMs={Math.round(motionSeconds * 1000)}
        />
      </div>

      <div className="cmp-transport">
        <div className="cmp-transport-side">
          <span className="step-readout">
            {driveActive
              ? <>{en ? 'Comparisons' : '比较'} <strong>{drive.comparisons}</strong></>
              : <>{t('步骤')} <strong>{cursor + 1}</strong> / {frames.length}</>}
          </span>
          <span className="cmp-result">
            {!driveActive && atEnd && (
              <>{en ? 'Comparisons' : '比较次数'}：{en ? 'naive' : '朴素'} {run.naive.comparisons} · KMP {run.kmp.comparisons}</>
            )}
            {driveActive && drive.status === 'compare' && run.kmp.found && (
              <>{en ? `Goal: ≤ ${run.kmp.comparisons} comparisons` : `目标：≤ ${run.kmp.comparisons} 次比较`}</>
            )}
          </span>
        </div>
        <div className="transport-controls">
          <button className="icon-button" type="button" aria-label={t('重置')} title={t('重置')} onClick={driveActive ? driveReset : reset}><RotateCcw size={16} /></button>
          <button
            className="icon-button"
            type="button"
            aria-label={t('上一步')}
            title={t('上一步')}
            disabled={driveActive ? drive.history.length === 0 : cursor === 0}
            onClick={driveActive ? driveBack : () => stepTo(cursor - 1)}
          ><SkipBack size={17} /></button>
          <button
            className="play-button"
            type="button"
            aria-label={driveActive
              ? (drivePlaying ? (en ? 'Pause auto compare' : '暂停自动比较') : (en ? 'Auto compare' : '自动比较'))
              : (playing ? t('暂停') : t('播放'))}
            title={driveActive
              ? (drivePlaying ? (en ? 'Pause auto compare' : '暂停自动比较') : (en ? 'Auto compare' : '自动比较'))
              : (playing ? t('暂停') : t('播放'))}
            disabled={driveActive && drive.status !== 'compare'}
            onClick={driveActive ? () => setDrivePlaying((value) => !value) : () => {
              if (playing) { setPlaying(false); return; }
              if (atEnd) setIndex(0);
              setPlaying(true);
            }}
          >
            {(driveActive ? drivePlaying : playing) ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
          </button>
          <button
            className="icon-button"
            type="button"
            aria-label={t('下一步')}
            title={t('下一步')}
            disabled={driveActive ? drive.status !== 'compare' : atEnd}
            onClick={driveActive ? driveNext : () => stepTo(cursor + 1)}
          ><SkipForward size={17} /></button>
          <button
            className="icon-button"
            type="button"
            aria-label={en ? 'Next mismatch' : '推进到下次失配'}
            title={en ? 'Next mismatch' : '推进到下次失配'}
            disabled={driveActive ? drive.status !== 'compare' : atEnd}
            onClick={driveActive ? driveJump : () => stepTo(nextMismatchFrame(frames, cursor))}
          >
            <StepForward size={16} />
          </button>
        </div>
        <div className="cmp-transport-side is-end">
          <select className="speed-select" aria-label={t('速度')} value={rate} onChange={(event) => setRate(Number(event.target.value))}>
            {RATES.map((value) => <option key={value} value={value}>{value}×</option>)}
          </select>
        </div>
      </div>

      <footer className="cmp-rules">
        {(en ? compareData.rulesEn : compareData.rules).map((rule) => <p key={rule}>{rule}</p>)}
      </footer>

      {introOpen && (
        <div className="cmp-modal" role="dialog" aria-modal="true" aria-labelledby="cmp-modal-title">
          <div className="cmp-modal-card">
            <button className="cmp-modal-close" type="button" aria-label={en ? 'Close' : '关闭'} onClick={dismissIntro}>×</button>
            <p className="cmp-modal-eyebrow">{en ? 'Drive mode' : '接管模式'}</p>
            <h2 id="cmp-modal-title">{en ? 'You drive the KMP pointer' : '你来开 KMP'}</h2>
            <ul className="cmp-modal-list">
              <li><b>{en ? 'Straight to the decision' : '直接进入决策'}</b>{en ? ': takeover continues from the current step and stops at the next mismatch, where you choose the fallback.' : '：从当前进度接手，直接推进到下一次失配，由你决定回退点。'}</li>
              <li><b>{en ? 'Pick a pattern cell' : '点一格重新对接'}</b>{en ? ': click one pattern cell to reuse the matched prefix; a correct pick keeps playing to the next mismatch, a short one is warned and can be redone.' : '：在模式串上点一格复用已匹配的前缀；选对了会接着播放到下一次失配，选短了会提示，可以换一个回退点重选。'}</li>
              <li><b>{en ? 'Only the longest border never misses' : '只有最长不漏'}</b>{en ? ': the reused prefix must match the text suffix; picking the longest proper border never skips a match.' : '：能复用的前缀必须和文本后缀对得上；选最长真前后缀才不会跳过匹配。'}</li>
            </ul>
            <p className="cmp-modal-target">
              {run.kmp.found
                ? (en
                  ? <>Goal: find the match in at most <b>{run.kmp.comparisons}</b> comparisons (naive needs {run.naive.comparisons}).</>
                  : <>本组目标：用不超过 <b>{run.kmp.comparisons}</b> 次比较找到匹配（朴素要 {run.naive.comparisons} 次）。</>)
                : (en
                  ? <>No match here: KMP reaches the end in <b>{run.kmp.comparisons}</b> comparisons — reach the same conclusion in no more.</>
                  : <>本组没有匹配：KMP 用 <b>{run.kmp.comparisons}</b> 次比较走到末尾，你也用不多于它的次数得出同样结论。</>)}
            </p>
            <div className="cmp-modal-actions">
              <button className="primary-button" type="button" autoFocus onClick={startDrive}>{en ? 'Start' : '开始驾驶'}</button>
              <button className="secondary-button" type="button" onClick={dismissIntro}>{en ? 'Watch the demo first' : '先看自动演示'}</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
