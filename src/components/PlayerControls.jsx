import { Pause, Play, RotateCcw, SkipBack, SkipForward, GraduationCap } from 'lucide-react';
import { FPS } from '../kmp/engine.js';

function formatTime(frame) {
  const seconds = Math.floor(frame / FPS);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export default function PlayerControls({ frame, totalFrames, stepIndex, totalSteps, isPlaying, playbackRate, onPlayPause, onSeek, onStep, onReset, onRateChange, onQuiz, quizActive }) {
  return (
    <section className="player-controls" aria-label="动画播放控制">
      <div className="timeline-row">
        <input className="timeline" type="range" aria-label="进度" min={0} max={Math.max(0, totalFrames - 1)} value={frame} onChange={(event) => onSeek(Number(event.target.value))} />
      </div>
      <div className="control-row">
        <div className="step-readout"><span className="step-hash">#</span><span>步骤</span><strong>{stepIndex + 1}</strong><span>/ {totalSteps}</span></div>
        <button className={`quiz-button ${quizActive ? 'is-active' : ''}`} type="button" onClick={onQuiz}><GraduationCap size={14} />测验</button>
        <div className="transport-controls">
          <button className="icon-button" type="button" aria-label="重置" onClick={onReset}><RotateCcw size={16} /></button>
          <button className="icon-button" type="button" aria-label="上一步" disabled={stepIndex <= 0} onClick={() => onStep(-1)}><SkipBack size={17} /></button>
          <button className="play-button" type="button" aria-label={isPlaying ? '暂停' : '播放'} onClick={onPlayPause}>{isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}</button>
          <button className="icon-button" type="button" aria-label="下一步" disabled={stepIndex >= totalSteps - 1} onClick={() => onStep(1)}><SkipForward size={17} /></button>
        </div>
        <select className="speed-select" aria-label="速度" value={playbackRate} onChange={(event) => onRateChange(Number(event.target.value))}>
          {[0.25, 0.5, 1, 1.5, 2].map((rate) => <option key={rate} value={rate}>{rate}×</option>)}
        </select>
        <span className="time-readout">{formatTime(frame >= totalFrames - 1 ? totalFrames : frame)} / {formatTime(totalFrames)}</span>
      </div>
    </section>
  );
}
