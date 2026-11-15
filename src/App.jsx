import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Player } from '@remotion/player';
import { Binary, BookOpen, Bookmark, Check, Home, Keyboard, PanelLeft, ScrollText, Share2, Trash2 } from 'lucide-react';
import KmpCanvas from './kmp/KmpCanvas.jsx';
import { buildTimeline, getStepBoundary, locateFrame } from './kmp/engine.js';
import { buildQuiz, generateOverlapCase } from './kmp/quiz.js';
import CodePanel from './components/CodePanel.jsx';
import ConfigPanel from './components/ConfigPanel.jsx';
import PlayerControls from './components/PlayerControls.jsx';
import QuizPanel from './components/QuizPanel.jsx';
import Sidebar from './components/Sidebar.jsx';
import Explanation from './components/Explanation.jsx';
import lessonDataUrl from '../data/d1.json?url';

const STORAGE = {
  config: 'kmp:config',
  language: 'kmp:language',
  rate: 'kmp:playback-rate',
  bookmark: 'kmp:bookmark',
};

function storedConfig(fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE.config));
    if (/^[A-Z]{0,16}$/.test(value?.text) && /^[A-Z]{1,10}$/.test(value?.pattern) && ['correct', 'advanceI'].includes(value?.mode)) return value;
  } catch { /* Ignore invalid or unavailable local state. */ }
  return { ...fallback };
}

function LogPanel({ logs, onClear }) {
  const scrollRef = useRef(null);
  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [logs]);
  return (
    <section className="logs-panel" aria-label="运行日志">
      <header className="panel-header">
        <div className="panel-title"><ScrollText size={15} />日志</div>
        <button className="icon-button" type="button" aria-label="清空日志" onClick={onClear}><Trash2 size={14} /></button>
      </header>
      <div className="logs-scroll" ref={scrollRef}>
        {logs.length === 0 ? <p className="empty-log">播放或单步执行后，这里会记录算法事件。</p> : (
          <ol>
            {logs.map((log) => <li key={`${log.step}-${log.phase}`}><span>{log.step + 1}</span><p>{log.label}</p></li>)}
          </ol>
        )}
      </div>
    </section>
  );
}

export default function App() {
  const [lesson, setLesson] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [config, setConfig] = useState(null);
  const [frame, setFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(() => Number(localStorage.getItem(STORAGE.rate)) || 1);
  const [language, setLanguage] = useState(() => localStorage.getItem(STORAGE.language) || 'python');
  const [logs, setLogs] = useState([]);
  const [view, setView] = useState('visual');
  const [sidebarOpen, setSidebarOpen] = useState(() => window.matchMedia('(min-width: 1051px)').matches);
  const [query, setQuery] = useState('');
  const [bookmarked, setBookmarked] = useState(() => localStorage.getItem(STORAGE.bookmark) === 'true');
  const [toast, setToast] = useState('');
  const [quiz, setQuiz] = useState(null);
  const playerRef = useRef(null);
  const quizOriginRef = useRef(null);
  const logTimelineRef = useRef(null);

  const loadLesson = useCallback(async () => {
    setLoadError('');
    try {
      const response = await fetch(lessonDataUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      setLesson(data);
      setConfig((current) => current ?? storedConfig(data.defaultConfig));
    } catch (error) {
      setLoadError(`课程数据加载失败：${error.message}`);
    }
  }, []);

  useEffect(() => { loadLesson(); }, [loadLesson]);

  const timeline = useMemo(() => config ? buildTimeline(config) : null, [config]);
  const current = timeline ? locateFrame(timeline, Math.min(frame, timeline.totalFrames - 1)) : null;
  const stepIndex = current?.stepIndex ?? 0;
  const currentStep = current?.step ?? null;

  useEffect(() => {
    if (lesson) document.title = `${lesson.title}动画演示`;
  }, [lesson]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player || !timeline) return;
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

  useEffect(() => {
    if (!timeline) return;
    playerRef.current?.pause();
    playerRef.current?.seekTo(0);
    setFrame(0);
    setIsPlaying(false);
  }, [timeline]);

  useEffect(() => {
    if (!timeline || !currentStep) return;
    if (logTimelineRef.current !== timeline) {
      logTimelineRef.current = timeline;
      setLogs([{ step: stepIndex, phase: currentStep.op, label: currentStep.message }]);
      return;
    }
    setLogs((previous) => {
      const retained = previous.filter((log) => log.step <= stepIndex);
      if (retained.some((log) => log.step === stepIndex)) return retained;
      return [...retained, { step: stepIndex, phase: currentStep.op, label: currentStep.message }].slice(-500);
    });
  }, [timeline, stepIndex, currentStep]);

  useEffect(() => {
    if (config) localStorage.setItem(STORAGE.config, JSON.stringify(config));
  }, [config]);
  useEffect(() => { localStorage.setItem(STORAGE.language, language); }, [language]);
  useEffect(() => { localStorage.setItem(STORAGE.rate, String(playbackRate)); }, [playbackRate]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const pause = useCallback(() => {
    playerRef.current?.pause();
    setIsPlaying(false);
  }, []);

  const seek = useCallback((nextFrame) => {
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
    pause();
    const target = Math.max(0, Math.min(timeline.steps.length - 1, stepIndex + direction));
    seek(getStepBoundary(timeline, target));
  }, [pause, seek, stepIndex, timeline]);

  const togglePlay = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    if (isPlaying) {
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
    const stages = [...new Set(timeline.steps.map((item) => item.stage))];
    const nextStage = stages[Math.max(0, Math.min(stages.length - 1, stages.indexOf(currentStep.stage) + direction))];
    const target = timeline.steps.findIndex((item) => item.stage === nextStage);
    if (target >= 0) step(target - stepIndex);
  }, [currentStep, step, stepIndex, timeline]);

  useEffect(() => {
    if (!timeline || !currentStep) return undefined;
    const onKeyDown = (event) => {
      if (event.target.closest('input, textarea, select, button, [contenteditable="true"]')) return;
      if (event.code === 'Space') { event.preventDefault(); togglePlay(); }
      else if (event.key === 'ArrowRight') { event.preventDefault(); step(1); }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1); }
      else if (event.key.toLowerCase() === 'r') reset();
      else if (event.key === ']') jumpPhase(1);
      else if (event.key === '[') jumpPhase(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [jumpPhase, reset, step, togglePlay]);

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

  if (loadError) {
    return <main className="loading-screen"><h1>无法加载课程</h1><p>{loadError}</p><button className="primary-button" onClick={loadLesson}>重试</button></main>;
  }
  if (!lesson || !config || !timeline || !currentStep) {
    return <main className="loading-screen"><div className="loading-mark">K</div><p>正在准备 KMP 可视化…</p></main>;
  }

  return (
    <div className="app-shell">
      <aside className="app-rail" aria-label="学习工具">
        <button className={`rail-link ${view === 'visual' ? 'is-active' : ''}`} type="button" aria-label="首页" title="首页" onClick={() => setView('visual')}><Home size={20} /></button>
        <div className="rail-group">
          <button className={`rail-link ${view === 'visual' ? 'is-active' : ''}`} type="button" aria-label="算法" title="算法" onClick={() => setView('visual')}><Binary size={20} /></button>
          <button className={`rail-link ${view === 'explain' ? 'is-active' : ''}`} type="button" aria-label="讲解" title="讲解" onClick={() => setView('explain')}><BookOpen size={20} /></button>
        </div>
        <div className="rail-spacer" />
        <button className="rail-link" type="button" aria-label="键盘快捷键" title="键盘快捷键" onClick={() => setToast('空格：播放/暂停 · ←/→：步进 · R：重置 · [/]：阶段')}><Keyboard size={19} /></button>
      </aside>

      <div className="app-workspace">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button" type="button" aria-label="切换侧边栏" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen((value) => !value)}><PanelLeft size={17} /></button>
            <span className="header-separator" />
            <nav className="breadcrumb" aria-label="面包屑"><span>算法</span><span>/</span><strong>字符串算法</strong></nav>
          </div>
          <div className="view-tabs" role="tablist" aria-label="课程视图">
            <button type="button" role="tab" aria-selected={view === 'visual'} onClick={() => setView('visual')}><Binary size={14} />可视化</button>
            <button type="button" role="tab" aria-selected={view === 'explain'} onClick={() => setView('explain')}><BookOpen size={14} />讲解</button>
          </div>
          <div className="header-actions">
            <button className={`icon-button ${bookmarked ? 'is-bookmarked' : ''}`} type="button" aria-label="收藏" aria-pressed={bookmarked} onClick={() => {
              const next = !bookmarked;
              setBookmarked(next);
              localStorage.setItem(STORAGE.bookmark, String(next));
              setToast(next ? '已收藏本课' : '已取消收藏');
            }}>{bookmarked ? <Check size={16} /> : <Bookmark size={16} />}</button>
            <button className="icon-button" type="button" aria-label="分享" onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                setToast('链接已复制');
              } catch { setToast('复制失败，请使用浏览器地址栏复制链接'); }
            }}><Share2 size={16} /></button>
          </div>
        </header>

        <div className="topic-body">
          <Sidebar navigation={lesson.navigation} query={query} onQuery={setQuery} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
          {sidebarOpen && <button className="sidebar-backdrop" type="button" aria-label="关闭课程目录" onClick={() => setSidebarOpen(false)} />}
          {view === 'explain' ? <Explanation lesson={lesson} /> : (
            <main className="lesson-main">
              <section className="visual-panel" aria-label="KMP 动画工作台">
                <div className="player-stage">
                  <Player
                    ref={playerRef}
                    component={KmpCanvas}
                    inputProps={{ timeline }}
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
                    onNext={() => setQuiz((previous) => previous.index === previous.questions.length - 1
                      ? { ...previous, completed: true }
                      : { ...previous, index: previous.index + 1, selected: null })}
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

              <aside className="inspector" aria-label="代码、输入和日志">
                <CodePanel language={language} onLanguageChange={setLanguage} mode={config.mode} op={currentStep.op} />
                <ConfigPanel config={config} presets={lesson.presets} disabled={isPlaying || Boolean(quiz)} onApply={applyConfig} onRandom={() => applyConfig(generateOverlapCase(config.mode))} />
                <LogPanel logs={logs} onClear={() => setLogs([])} />
              </aside>
            </main>
          )}
        </div>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
