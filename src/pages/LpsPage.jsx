import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Player } from '@remotion/player';
import KmpCanvas from '../kmp/KmpCanvas.jsx';
import { zhMessage } from '../kmp/draw.js';
import { buildTimeline, getStepBoundary, locateFrame } from '../kmp/engine.js';
import { buildQuiz, generateOverlapCase } from '../kmp/quiz.js';
import CodePanel from '../components/CodePanel.jsx';
import ConfigPanel from '../components/ConfigPanel.jsx';
import PlayerControls from '../components/PlayerControls.jsx';
import QuizPanel from '../components/QuizPanel.jsx';
import Inspector from '../components/Inspector.jsx';
import LogPanel from '../components/LogPanel.jsx';
import { translate } from '../i18n.js';
import { usePrefs } from '../prefs.js';
import Splitter from '../components/Splitter.jsx';
import { clampSideRatio, sideWidthOf, storedSideRatio } from '../components/sideWidth.js';
import lessonData from '../../data/d1.json';

const STORAGE = {
  config: 'kmp:config',
  language: 'kmp:language',
  rate: 'kmp:playback-rate',
  inspectorRatio: 'kmp:inspector-ratio',
  frame: 'kmp:frame',
};

function storedConfig(fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE.config));
    if (/^[A-Z]{0,16}$/.test(value?.text) && /^[A-Z]{1,10}$/.test(value?.pattern) && ['correct', 'advanceI'].includes(value?.mode)) return value;
  } catch { /* Ignore invalid or unavailable local state. */ }
  return { ...fallback };
}

export default function LpsPage({ active = true }) {
  const prefs = usePrefs();
  const t = (text) => translate(text, prefs.lang);
  const lesson = lessonData;

  const [config, setConfig] = useState(() => storedConfig(lessonData.defaultConfig));
  const [frame, setFrame] = useState(0);
  const frameRef = useRef(0);
  frameRef.current = frame;
  const configKeyRef = useRef('');
  configKeyRef.current = config ? `${config.text}|${config.pattern}|${config.mode}` : '';
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(() => Number(localStorage.getItem(STORAGE.rate)) || 1);
  const [language, setLanguage] = useState(() => localStorage.getItem(STORAGE.language) || 'python');
  const [logs, setLogs] = useState([]);
  const [quiz, setQuiz] = useState(null);
  const [inspectorRatio, setInspectorRatio] = useState(() => storedSideRatio(STORAGE.inspectorRatio));
  const [resizing, setResizing] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(() => window.innerWidth);
  const ratioStartRef = useRef(inspectorRatio);
  const ratioRef = useRef(inspectorRatio);
  ratioRef.current = inspectorRatio;
  const inspectorWidth = sideWidthOf(inspectorRatio, viewportWidth);
  const playerRef = useRef(null);
  const quizOriginRef = useRef(null);
  const logTimelineRef = useRef(null);

  const timeline = useMemo(() => (config ? buildTimeline(config) : null), [config]);
  const current = timeline ? locateFrame(timeline, Math.min(frame, timeline.totalFrames - 1)) : null;
  const stepIndex = current?.stepIndex ?? 0;
  const currentStep = current?.step ?? null;

  useEffect(() => {
    const player = playerRef.current;
    if (!player || !timeline) return undefined;
    const onFrame = (event) => setFrame(event.detail.frame);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => setIsPlaying(false);
    player.addEventListener('frameupdate', onFrame);
    player.addEventListener('play', onPlay);
    player.addEventListener('pause', onPause);
    player.addEventListener('ended', onEnded);
    return () => {
      player.removeEventListener('frameupdate', onFrame);
      player.removeEventListener('play', onPlay);
      player.removeEventListener('pause', onPause);
      player.removeEventListener('ended', onEnded);
    };
  }, [timeline]);

  /* 打开讲解或设置时页面只是隐藏，播放器必须暂停。 */
  useEffect(() => {
    if (active) return;
    playerRef.current?.pause();
    setIsPlaying(false);
  }, [active]);

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => () => {
    playerRef.current?.pause();
  }, []);

  /* 同标签页内换页再回来：停在上次的帧；换了输入（configKey 不同）才回到开头 */
  useEffect(() => {
    if (!timeline) return;
    let start = 0;
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORAGE.frame) || 'null');
      if (saved && saved.key === configKeyRef.current && Number.isFinite(saved.frame)) start = saved.frame;
    } catch { /* 隐私模式下忽略 */ }
    const bounded = Math.max(0, Math.min(timeline.totalFrames - 1, start));
    playerRef.current?.pause();
    playerRef.current?.seekTo(bounded);
    setFrame(bounded);
    setIsPlaying(false);
  }, [timeline]);

  useEffect(() => {
    const save = () => {
      try {
        sessionStorage.setItem(STORAGE.frame, JSON.stringify({ key: configKeyRef.current, frame: frameRef.current }));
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
    if (!timeline || !currentStep) return;
    if (logTimelineRef.current !== timeline) {
      logTimelineRef.current = timeline;
      setLogs([{
        step: stepIndex,
        phase: currentStep.op,
        zh: zhMessage(currentStep, timeline.config.text, timeline.config.pattern) || currentStep.message,
        en: currentStep.message,
      }]);
      return;
    }
    setLogs((previous) => {
      const retained = previous.filter((log) => log.step <= stepIndex);
      if (retained.some((log) => log.step === stepIndex)) return retained;
      return [...retained, {
        step: stepIndex,
        phase: currentStep.op,
        zh: zhMessage(currentStep, timeline.config.text, timeline.config.pattern) || currentStep.message,
        en: currentStep.message,
      }].slice(-500);
    });
  }, [timeline, stepIndex, currentStep]);

  useEffect(() => {
    if (config) localStorage.setItem(STORAGE.config, JSON.stringify(config));
  }, [config]);
  useEffect(() => { localStorage.setItem(STORAGE.language, language); }, [language]);
  useEffect(() => { localStorage.setItem(STORAGE.rate, String(playbackRate)); }, [playbackRate]);

  const pause = useCallback(() => {
    playerRef.current?.pause();
    setIsPlaying(false);
  }, []);

  const seek = useCallback((nextFrame) => {
    /* 任何手动定位都先暂停：拖动进度条时动画停下，松手后保持暂停 */
    playerRef.current?.pause();
    setIsPlaying(false);
    if (!timeline) return;
    const bounded = Math.max(0, Math.min(timeline.totalFrames - 1, Math.round(nextFrame)));
    playerRef.current?.seekTo(bounded);
    setFrame(bounded);
  }, [timeline]);

  const reset = useCallback(() => {
    pause();
    seek(0);
    setLogs([]);
  }, [pause, seek]);

  const step = useCallback((direction) => {
    if (!timeline) return;
    pause();
    const target = Math.max(0, Math.min(timeline.steps.length - 1, stepIndex + direction));
    seek(getStepBoundary(timeline, target));
  }, [pause, seek, stepIndex, timeline]);

  const togglePlay = useCallback(() => {
    const player = playerRef.current;
    if (!player || !timeline) return;
    // 以播放器实例的真实状态为准：页面被隐藏后 Player 会重新挂载，
    // 只依赖 React state 会出现「按钮显示暂停但点了没反应」。
    if (player.isPlaying() || isPlaying) {
      pause();
      return;
    }
    if (stepIndex >= timeline.steps.length - 1) {
      seek(0);
      setLogs([]);
    }
    player.play();
  }, [isPlaying, pause, seek, stepIndex, timeline]);

  const jumpPhase = useCallback((direction) => {
    if (!timeline || !currentStep) return;
    const stages = [...new Set(timeline.steps.map((item) => item.stage))];
    const nextStage = stages[Math.max(0, Math.min(stages.length - 1, stages.indexOf(currentStep.stage) + direction))];
    const target = timeline.steps.findIndex((item) => item.stage === nextStage);
    if (target >= 0) step(target - stepIndex);
  }, [currentStep, step, stepIndex, timeline]);

  useEffect(() => {
    if (!timeline || !currentStep) return undefined;
    const RATES = [0.25, 0.5, 1, 1.5, 2];
    const shiftRate = (direction) => {
      setPlaybackRate((prev) => {
        const index = Math.max(0, Math.min(RATES.length - 1, RATES.indexOf(prev)));
        return RATES[Math.max(0, Math.min(RATES.length - 1, index + direction))];
      });
    };

    const onKeyDown = (event) => {
      const el = event.target;
      const tag = el && el.tagName ? el.tagName : '';
      const typing = el && el.isContentEditable
        || tag === 'TEXTAREA'
        || tag === 'SELECT'
        || (tag === 'INPUT' && !['range', 'checkbox', 'radio', 'button', 'submit'].includes(el.type));
      if (typing) return;
      const key = event.key.toLowerCase();

      if (event.code === 'Space') { event.preventDefault(); togglePlay(); }
      else if (event.key === 'ArrowRight') { event.preventDefault(); step(1); }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1); }
      else if (key === 'r') reset();
      else if (event.key === ']') jumpPhase(1);
      else if (event.key === '[') jumpPhase(-1);
      else if (event.key === '=' || event.key === '+') { event.preventDefault(); shiftRate(1); }
      else if (event.key === '-' || event.key === '_') { event.preventDefault(); shiftRate(-1); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [jumpPhase, reset, setPlaybackRate, step, togglePlay, timeline, currentStep]);

  const applyConfig = useCallback((next) => {
    pause();
    setConfig({ text: next.text, pattern: next.pattern, mode: next.mode });
  }, [pause]);

  const startQuiz = useCallback(() => {
    pause();
    if (!quizOriginRef.current) quizOriginRef.current = config;
    const nextConfig = generateOverlapCase(config.mode);
    setQuiz({ questions: buildQuiz(nextConfig), index: 0, selected: null, score: 0, completed: false });
    applyConfig(nextConfig);
  }, [applyConfig, config, pause]);

  const exitQuiz = useCallback(() => {
    const original = quizOriginRef.current;
    quizOriginRef.current = null;
    setQuiz(null);
    if (original) applyConfig(original);
  }, [applyConfig]);

  const reviewQuizStep = useCallback((index) => {
    pause();
    seek(getStepBoundary(timeline, index));
  }, [pause, seek, timeline]);

  if (!config || !timeline || !currentStep) {
    return <main className="loading-screen"><div className="loading-mark">K</div><p>{t('正在准备 KMP 可视化…')}</p></main>;
  }

  return (
    <main className={`lesson-main ${resizing ? 'is-resizing' : ''}`.trim()} style={{ '--inspector-width': `${inspectorWidth}px` }}>
      <section className="visual-panel" aria-label={t('KMP 动画工作台')}>
        <div className="player-stage">
          <Player
            ref={playerRef}
            component={KmpCanvas}
            inputProps={{ timeline, lang: prefs.lang, background: prefs.background }}
            durationInFrames={timeline.totalFrames}
            compositionWidth={1920}
            compositionHeight={1080}
            fps={30}
            playbackRate={playbackRate}
            controls={false}
            acknowledgeRemotionLicense
            autoPlay={false}
            loop={false}
            clickToPlay={false}
            doubleClickToFullscreen={false}
            spaceKeyToPlayOrPause={false}
            style={{ width: '100%', height: '100%' }}
          />
          {quiz && <QuizPanel
            quiz={quiz}
            onExit={exitQuiz}
            onReview={reviewQuizStep}
            onRestart={startQuiz}
            onAnswer={(answer) => setQuiz((previous) => ({
              ...previous,
              selected: answer,
              score: previous.score + (answer === previous.questions[previous.index].answer ? 1 : 0),
            }))}
            onNext={() => setQuiz((previous) => (previous.index === previous.questions.length - 1
              ? { ...previous, completed: true }
              : { ...previous, index: previous.index + 1, selected: null }))}
          />}
        </div>
        <PlayerControls
          frame={frame}
          totalFrames={timeline.totalFrames}
          stepIndex={stepIndex}
          totalSteps={timeline.steps.length}
          isPlaying={isPlaying}
          playbackRate={playbackRate}
          onPlayPause={togglePlay}
          onSeek={seek}
          onStep={step}
          onReset={reset}
          onRateChange={setPlaybackRate}
          onQuiz={quiz ? exitQuiz : startQuiz}
          quizActive={Boolean(quiz)}
        />
      </section>

      <Splitter
        orientation="vertical"
        label={t('调整动画区与右栏的宽度')}
        onStart={() => { ratioStartRef.current = inspectorRatio; setResizing(true); }}
        onDrag={(delta) => {
          const startPx = sideWidthOf(ratioStartRef.current, viewportWidth);
          const next = clampSideRatio((startPx - delta) / viewportWidth, viewportWidth);
          ratioRef.current = next;
          setInspectorRatio(next);
        }}
        onEnd={() => {
          setResizing(false);
          try { localStorage.setItem(STORAGE.inspectorRatio, String(ratioRef.current)); } catch { /* 隐私模式下忽略 */ }
        }}
      />

      <Inspector
        code={<CodePanel language={language} onLanguageChange={setLanguage} mode={config.mode} op={currentStep.op} />}
        config={<ConfigPanel config={config} presets={lesson.presets} disabled={isPlaying || Boolean(quiz)} onApply={applyConfig} onRandom={() => applyConfig(generateOverlapCase(config.mode))} />}
        logs={<LogPanel logs={logs} onClear={() => setLogs([])} t={t} en={prefs.lang === 'en'} />}
      />
    </main>
  );
}
