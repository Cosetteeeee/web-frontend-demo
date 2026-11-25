import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CornerDownLeft, Pause, Play, RotateCcw, Search } from 'lucide-react';
import alignData from '../../data/align.json';
import InkCard from './InkCard.jsx';
import { judgeAlignment, longestValid, nextArray } from '../align/align.js';

const STORAGE = {
  preset: 'align:preset',
  custom: 'align:custom',
  candidates: 'align:candidates',
  chosen: 'align:chosen',
};

const CUSTOM_LIMIT = { min: 2, max: 8 };
const VALID_TEXT = /^[A-Z]+$/;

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
  return { preset, custom, candidates, chosen };
}

export default function AlignmentLab() {
  const initial = useMemo(readStored, []);
  const [presetId, setPresetId] = useState(initial.preset);
  const [customText, setCustomText] = useState(initial.custom);
  const [customInput, setCustomInput] = useState(initial.custom);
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

  const isCustom = presetId === 'custom' && isValidText(customText);
  const preset = alignData.presets.find((item) => item.id === presetId) || alignData.presets[0];
  const pattern = isCustom ? customText : preset.text;
  const n = pattern.length;
  /* 格子尺寸固定：长串不再缩小，超出时实验台横向滚动 */
  const STEP = 88;
  const MIN_L = n >= 4 ? 2 : 1;      // 最少保留的重叠长度
  const MAX_OFFSET = n - MIN_L;      // 下条最多右移的格数
  const CELL = STEP - 8;
  const chars = [...pattern];
  const L = n - offset;
  const live = judgeAlignment(pattern, L);
  const verdict = checked && checked.L === L ? checked : null;
  const next = nextArray(pattern);
  const validCandidates = candidates.filter((item) => item.valid !== false);
  const best = longestValid(validCandidates);
  const dragRef = useRef(null);
  const benchRef = useRef(null);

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

  const applyCustom = useCallback(() => {
    const value = customInput.trim().toUpperCase();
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
    setCandidates([]);
    setChosen(null);
  }, [customInput]);

  const reset = useCallback(() => {
    setPlaying(false);
    setOffset(0);
    setChecked(null);
    setCandidates([]);
    setChosen(null);
  }, []);

  const switchPreset = useCallback((id) => {
    if (id === presetId) return;
    setCustomError('');
    setPresetId(id);
    setPlaying(false);
    setOffset(0);
    setChecked(null);
    setCandidates([]);
    setChosen(null);
  }, [presetId]);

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
  };

  const choose = () => {
    if (!best) return;
    setChosen(best.L);
    setL(best.L, { autoCheck: true });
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

  const startGuide = () => { setGuide('task'); };
  const finishGuide = () => {
    setGuide('done');
    localStorage.setItem('align:guide', 'done');
    setTaskDone(false);
    setPick(null);
    setPickError('');
  };
  const replayGuide = () => { setGuide('intro'); setTaskDone(false); setPick(null); setPickError(''); };
  const pickCell = (index) => {
    if (guide !== 'task' || taskDone) return;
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

  return (
    <main className="align-page">
      <header className="align-head">
        <div className="align-head-copy">
          <h1>最长相等真前后缀</h1>
          <p className="align-lead">拖动下条字符带，让它的前缀与上条的后缀重叠；先判断这次对齐是否合法，再点检查核对；检查过的条目会进入候选表，最后选出最长的一个——它就是 <code>next[{n}]</code>。</p>
        </div>
        <div className="align-head-tools">
          <div className="align-presets" role="group" aria-label="字符串预设">
            {alignData.presets.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`preset-button ${item.id === presetId ? 'is-active' : ''}`}
                aria-pressed={item.id === presetId}
                onClick={() => switchPreset(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className={`align-custom ${isCustom ? 'is-active' : ''}`}>
            <input
              type="text"
              value={customInput}
              maxLength={CUSTOM_LIMIT.max}
              placeholder={`自定义 ${CUSTOM_LIMIT.min}–${CUSTOM_LIMIT.max} 个字母`}
              aria-label="自定义字符串"
              onChange={(event) => setCustomInput(event.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
              onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); applyCustom(); } }}
            />
            <button type="button" className="primary-button" onClick={applyCustom}>应用</button>
          </div>
        </div>
        <p className={`align-preset-note ${customError ? 'is-error' : ''}`}>
          {customError || (isCustom ? `自定义字符串 · 长度 ${n}` : preset.note)}
          {guide === 'done' && (
            <button className="align-replay" type="button" onClick={replayGuide}>重看引导</button>
          )}
        </p>
      </header>

      <div className="align-body">
        <InkCard className="align-stage" aria-label="对齐实验区">
          {guide === 'intro' && (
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
            <div className={`align-row align-row--top ${guide === 'task' && !taskDone ? 'is-target' : ''}`}>
              {chars.map((ch, i) => (
                <span
                  key={`top-${i}`}
                  className={`align-cell ${i >= suffixStart ? 'is-suffix' : ''} ${chosen === L && i >= suffixStart ? 'is-chosen' : ''} ${guide === 'task' && taskDone && i <= Math.min(1, n - 1) ? 'is-prefix' : ''} ${guide === 'task' && taskDone && i >= n - 2 ? 'is-suffix' : ''} ${pick === i && pickError ? 'is-wrong-pick' : ''}`}
                  style={{ left: i * STEP }}
                  role={guide === 'task' ? 'button' : undefined}
                  tabIndex={guide === 'task' && !taskDone ? 0 : undefined}
                  onClick={guide === 'task' ? () => pickCell(i) : undefined}
                  onKeyDown={guide === 'task' ? (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pickCell(i); } } : undefined}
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
              style={{ transform: `translateX(${offset * STEP}px)` }}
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
              <span className="align-guide-dots" aria-hidden="true">● ○ ○ ○</span>
              <span className="align-hint">任务 1 / 4 · 认位置</span>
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

        <aside className="align-side" data-guide={guide === 'done' ? 'off' : 'on'}>
          {guide === 'task' ? (
            <InkCard className="align-panel align-task" aria-label="引导任务">
              <header className="panel-header"><div className="panel-title"><Search size={15} />引导</div><span className="panel-note">任务 1 / 4</span></header>
              <div className="ink-rule" />
              <div className="align-panel-body">
                {taskDone ? (
                  <>
                    <p className="align-guess-result is-right"><Check size={13} /> 认位置完成</p>
                    <p className="align-hint">
                      前缀是 <span className="is-mono">{pattern.slice(0, Math.min(2, n))}</span>（第 0–{Math.min(1, n - 1)} 格），
                      后缀是 <span className="is-mono">{pattern.slice(Math.max(0, n - 2))}</span>（第 {Math.max(0, n - 2)}–{n - 1} 格）。
                    </p>
                    <div className="align-actions"><button className="primary-button" type="button" onClick={finishGuide}>进入实验台</button></div>
                  </>
                ) : (
                  <>
                    <h3 className="align-task-title">① 认位置</h3>
                    <p className="align-hint">前缀从第 0 位开始。<b>点一下前缀（前 2 个字符）的最后一格。</b></p>
                    {pickError && <p className="align-hint is-warn">{pickError}</p>}
                    <p className="align-hint">提示：先找最左边那一段，再看它的最后一个字符。</p>
                  </>
                )}
              </div>
            </InkCard>
          ) : (
          <InkCard className="align-panel" aria-label="判定结果">
            <header className="panel-header"><div className="panel-title"><Search size={15} />判定</div><span className="panel-note">{preset.label}</span></header>
            <div className="ink-rule" />
            <div className="align-panel-body">
              <dl className="align-facts">
                <div><dt>候选长度 L</dt><dd>{L}</dd></div>
                <div><dt>前缀 p[0..{L - 1}]</dt><dd className="is-mono">{live?.prefix}</dd></div>
                <div><dt>后缀 p[{n - L}..{n - 1}]</dt><dd className="is-mono">{live?.suffix}</dd></div>
              </dl>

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
                  {L === n && (
                    <p className="align-hint is-warn">两串完全重叠：即使字符全部相等，也不属于真前后缀。</p>
                  )}
                  <div className="align-actions">
                    <button className="primary-button" type="button" onClick={checkNow}>检查此对齐</button>
                  </div>
                </>
              )}
            </div>
          </InkCard>

                    )}<InkCard className="align-panel" aria-label="候选表">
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
              ) : <p className="align-hint">检查过的对齐会记录在这里；只有标 ✓ 的条目参与「选最长」。</p>}
              <div className="align-actions">
                <button className="primary-button" type="button" disabled={!best || chosen === best.L} onClick={choose}>
                  选中最长{best ? `（${best.L}）` : ''}
                </button>
              </div>
            </div>
          </InkCard>

          <InkCard className="align-panel" aria-label="next 数组">
            <header className="panel-header"><div className="panel-title"><ArrowRight size={15} />next 数组</div><span className="panel-note">j = 0…n</span></header>
            <div className="ink-rule" />
            <div className="align-panel-body">
              <p className="align-hint">next[j] = p[0..j-1] 的最长相等真前后缀长度。</p>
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
                  ? `记录至少一条合法候选后，选中最长值会写入 next[${n}]。`
                  : `next[${n}] = ${chosen}：匹配到第 ${n} 位失配时，模式串回退到下标 ${chosen} 继续比较。`}
              </p>
            </div>
          </InkCard>
        </aside>
      </div>
    </main>
  );
}
