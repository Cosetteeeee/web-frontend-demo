import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Columns2, GitCompareArrows, Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import compareData from '../../data/d3.json';
import InkCard from './InkCard.jsx';
import { buildCompare, nextMismatchFrame } from '../compare/engine.js';
import { usePrefs } from '../prefs.js';
import { translate } from '../i18n.js';

const PRESET_KEY = 'compare:preset';
const RATES = [0.5, 1, 1.5, 2];

function statusOf(side, state, en) {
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

function Column({ side, state, text, pattern, lps, en }) {
  const isKmp = side === 'kmp';
  const align = Math.max(0, state.align);
  const matched = state.matched;
  const active = !state.done;

  return (
    <InkCard className="cmp-col" aria-label={isKmp ? 'KMP' : en ? 'Naive matching' : '朴素匹配'}>
      <header className="panel-header">
        <div className="panel-title">
          {isKmp ? <GitCompareArrows size={15} /> : <Columns2 size={15} />}
          {isKmp ? 'KMP' : en ? 'Naive matching' : '朴素匹配'}
        </div>
        <span className="cmp-badge">
          {state.comparisons} {en ? (state.comparisons === 1 ? 'comparison' : 'comparisons') : '次比较'}
        </span>
      </header>
      <div className="ink-rule" />
      <div className="cmp-col-body">
        <div className="cmp-strip-wrap">
          <div className="cmp-strip">
            <div className="cmp-row">
              {[...text].map((ch, index) => {
                const current = active && index === state.i;
                const bad = current && state.equal === false;
                return (
                  <span
                    key={`t-${index}`}
                    className={`cmp-cell ${index >= align && index < align + matched ? 'is-matched' : ''} ${current ? 'is-current' : ''} ${bad ? 'is-bad' : ''}`}
                  >
                    <span className="cmp-cell-index">{index}</span>
                    {ch}
                  </span>
                );
              })}
            </div>
            <div
              className="cmp-row cmp-row--pattern"
              style={{ marginLeft: `calc((var(--cmp-cell) + var(--cmp-gap)) * ${align})` }}
            >
              {[...pattern].map((ch, index) => {
                const current = active && index === state.j;
                const bad = current && state.equal === false;
                return (
                  <span
                    key={`p-${index}`}
                    className={`cmp-cell ${index < matched ? 'is-matched' : ''} ${current ? 'is-current' : ''} ${bad ? 'is-bad' : ''}`}
                  >
                    <span className="cmp-cell-index">{index}</span>
                    {ch}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
        <p className="cmp-status">{statusOf(side, state, en)}</p>
        {isKmp && (
          <div className="cmp-next" aria-label="next 表">
            <span className="cmp-chip-label">next</span>
            {lps.map((value, index) => (
              <span
                key={index}
                className={`cmp-chip ${state.fallbackTo !== null && index === state.j - 1 ? 'is-used' : ''}`}
              >
                {value}
              </span>
            ))}
          </div>
        )}
      </div>
    </InkCard>
  );
}

export default function CompareLab({ active = true }) {
  const prefs = usePrefs();
  const en = prefs.lang === 'en';
  const t = (text) => translate(text, prefs.lang);
  const [presetId, setPresetId] = useState(() => {
    const saved = localStorage.getItem(PRESET_KEY);
    return compareData.presets.some((item) => item.id === saved) ? saved : compareData.presets[0].id;
  });
  const preset = compareData.presets.find((item) => item.id === presetId) || compareData.presets[0];
  const run = useMemo(() => buildCompare(preset.text, preset.pattern), [preset.text, preset.pattern]);
  const frames = run.frames;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);

  const last = frames.length - 1;
  const cursor = Math.min(index, last);
  const frame = frames[cursor];
  const previous = frames[Math.max(0, cursor - 1)];
  const atEnd = cursor >= last;

  useEffect(() => { localStorage.setItem(PRESET_KEY, presetId); }, [presetId]);
  useEffect(() => {
    setPlaying(false);
    setIndex(0);
  }, [run]);

  useEffect(() => {
    if (!active) setPlaying(false);
  }, [active]);

  const stepTo = useCallback((next) => {
    setPlaying(false);
    setIndex(Math.max(0, Math.min(last, next)));
  }, [last]);

  const reset = useCallback(() => {
    setPlaying(false);
    setIndex(0);
  }, []);

  useEffect(() => {
    if (!playing) return undefined;
    if (cursor >= last) { setPlaying(false); return undefined; }
    const timer = setTimeout(() => setIndex(cursor + 1), 900 / rate);
    return () => clearTimeout(timer);
  }, [playing, rate, cursor, last]);

  useEffect(() => {
    const onKeyDown = (event) => {
      const el = event.target;
      const tag = el && el.tagName ? el.tagName : '';
      const typing = el && el.isContentEditable || tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && !['range', 'checkbox', 'radio', 'button', 'submit'].includes(el.type));
      if (typing) return;
      if (event.key === 'ArrowRight') { event.preventDefault(); stepTo(cursor + 1); }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); stepTo(cursor - 1); }
      else if (event.code === 'Space') { event.preventDefault(); setPlaying((value) => !value); }
      else if (event.key.toLowerCase() === 'r') reset();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cursor, reset, stepTo]);

  return (
    <main className="cmp-page" aria-label={en ? 'Matching and fallback comparison' : '匹配与回退对照'}>
      <header className="cmp-head">
        <p className="cmp-eyebrow">难点 03 · 匹配与回退</p>
        <h1>{en ? compareData.titleEn : compareData.title}</h1>
        <p>{en ? compareData.leadEn : compareData.lead}</p>
        <div className="cmp-presets" role="group" aria-label={t('情景')}>
          {compareData.presets.map((item) => (
            <button
              key={item.id}
              className={`preset-button ${item.id === preset.id ? 'is-active' : ''}`}
              type="button"
              title={en ? item.noteEn : item.note}
              onClick={() => setPresetId(item.id)}
            >
              {en ? item.labelEn : item.label}
            </button>
          ))}
        </div>
      </header>

      <div className="cmp-body">
        <Column side="naive" state={frame.naive} text={run.text} pattern={run.pattern} lps={run.lps} en={en} />
        <Column side="kmp" state={frame.kmp} text={run.text} pattern={run.pattern} lps={run.lps} en={en} />
      </div>

      <div className="cmp-track" role="status">
        <p>
          <Columns2 size={13} />
          {en ? 'i (naive)' : '主串指针 i（朴素）'}
          <strong>{previous.naive.i} → {frame.naive.i}</strong>
        </p>
        <p>
          <GitCompareArrows size={13} />
          {en ? 'i (KMP)' : '主串指针 i（KMP）'}
          <strong>{previous.kmp.i} → {frame.kmp.i}</strong>
        </p>
      </div>

      <div className="cmp-transport">
        <span className="step-readout">
          {t('步骤')} <strong>{cursor + 1}</strong> / {frames.length}
        </span>
        <div className="transport-controls">
          <button className="icon-button" type="button" aria-label={t('重置')} title={t('重置')} onClick={reset}><RotateCcw size={16} /></button>
          <button className="icon-button" type="button" aria-label={t('上一步')} title={t('上一步')} disabled={cursor === 0} onClick={() => stepTo(cursor - 1)}><ArrowLeft size={16} /></button>
          <button
            className="play-button"
            type="button"
            aria-label={playing ? t('暂停') : t('播放')}
            title={playing ? t('暂停') : t('播放')}
            onClick={() => {
              if (playing) { setPlaying(false); return; }
              if (atEnd) setIndex(0);
              setPlaying(true);
            }}
          >
            {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
          </button>
          <button className="icon-button" type="button" aria-label={t('下一步')} title={t('下一步')} disabled={atEnd} onClick={() => stepTo(cursor + 1)}><ArrowRight size={16} /></button>
          <button
            className="icon-button"
            type="button"
            aria-label={en ? 'Next mismatch' : '推进到下次失配'}
            title={en ? 'Next mismatch' : '推进到下次失配'}
            disabled={atEnd}
            onClick={() => stepTo(nextMismatchFrame(frames, cursor))}
          >
            <StepForward size={16} />
          </button>
        </div>
        <div className="cmp-result">
          {atEnd && (
            <span>
              {en ? 'Comparisons' : '比较次数'}：{en ? 'naive' : '朴素'} {run.naive.comparisons} · KMP {run.kmp.comparisons}
            </span>
          )}
        </div>
        <select className="speed-select" aria-label={t('速度')} value={rate} onChange={(event) => setRate(Number(event.target.value))}>
          {RATES.map((value) => <option key={value} value={value}>{value}×</option>)}
        </select>
      </div>

      <footer className="cmp-rules">
        {(en ? compareData.rulesEn : compareData.rules).map((rule) => <p key={rule}>{rule}</p>)}
      </footer>
    </main>
  );
}
