import { useLayoutEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward, GraduationCap } from 'lucide-react';
import { FPS } from '../kmp/engine.js';
import InkCard from './InkCard.jsx';
import { usePrefs } from '../prefs.js';
import { translate } from '../i18n.js';

function formatTime(frame) {
  const seconds = Math.floor(frame / FPS);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/**
 * 控制行按「实际宽度」收缩，而不是按右栏拖宽的比例：
 * 播放条还有余量就保持全套元素，只有真的变窄时才逐级省略。
 */
/* 阈值按“放得下完整一行”来定：低于它就整块隐藏，绝不压缩到换行 */
const HIDE_STEP_PX = 760;
const HIDE_TOTAL_PX = 600;

export default function PlayerControls({ frame, totalFrames, stepIndex, totalSteps, isPlaying, playbackRate, onPlayPause, onSeek, onStep, onReset, onRateChange, onQuiz, quizActive }) {
  const prefs = usePrefs();
  const t = (text) => translate(text, prefs.lang);
  const max = Math.max(0, totalFrames - 1);
  const rowRef = useRef(null);
  const [level, setLevel] = useState(0);

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return undefined;
    const measure = () => {
      const width = row.clientWidth;
      setLevel(width < HIDE_TOTAL_PX ? 2 : width < HIDE_STEP_PX ? 1 : 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => observer.disconnect();
  }, []);

  return (
    <InkCard className="player-controls" aria-label={t('动画播放控制')} seed={5}>
      <div className="timeline-row">
        <input
          className="timeline"
          type="range"
          aria-label={t('进度')}
          min={0}
          max={Math.max(0, totalFrames - 1)}
          value={frame}
          style={{ '--progress': `${max > 0 ? Math.min(100, Math.max(0, (frame / max) * 100)) : 0}%` }}
          onChange={(event) => onSeek(Number(event.target.value))}
        />
      </div>
      <div className="control-row" ref={rowRef} data-level={level}>
        <div className="control-left">
          <div className="step-readout"><span className="step-hash">#</span><span>{t('步骤')}</span><strong>{stepIndex + 1}</strong><span>/ {totalSteps}</span></div>
          <button className={`quiz-button ${quizActive ? 'is-active' : ''}`} type="button" onClick={onQuiz}><GraduationCap size={14} />{t('测验')}</button>
        </div>
        {/* 重置、上一步、播放、下一步、倍速作为一个整体恒定居中：左右两栏等宽 1fr，中间 auto */}
        <div className="control-center">
          <div className="transport-controls">
            <button className="icon-button" type="button" aria-label={t('重置')} onClick={onReset}><RotateCcw size={16} /></button>
            <button className="icon-button" type="button" aria-label={t('上一步')} disabled={stepIndex <= 0} onClick={() => onStep(-1)}><SkipBack size={17} /></button>
            <button className="play-button" type="button" aria-label={isPlaying ? t('暂停') : t('播放')} onClick={onPlayPause}>{isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}</button>
            <button className="icon-button" type="button" aria-label={t('下一步')} disabled={stepIndex >= totalSteps - 1} onClick={() => onStep(1)}><SkipForward size={17} /></button>
          </div>
          <select className="speed-select" aria-label={t('速度')} value={playbackRate} onChange={(event) => onRateChange(Number(event.target.value))}>
            {[0.25, 0.5, 1, 1.5, 2].map((rate) => <option key={rate} value={rate}>{rate}×</option>)}
          </select>
        </div>
        <div className="control-right">
          <span className="time-readout"><span className="time-elapsed">{formatTime(frame >= totalFrames - 1 ? totalFrames : frame)}</span><span className="time-total"> / {formatTime(totalFrames)}</span></span>
        </div>
      </div>
    </InkCard>
  );
}
