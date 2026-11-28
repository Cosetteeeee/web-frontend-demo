import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Player } from '@remotion/player';
import { AlignHorizontalDistributeCenter, Binary, BookOpen, Bookmark, Check, GitCompareArrows, Home, PanelLeft, ScrollText, Settings, Share2, Trash2 } from 'lucide-react';
import KmpCanvas from './kmp/KmpCanvas.jsx';
import { zhMessage } from './kmp/draw.js';
import { buildTimeline, getStepBoundary, locateFrame } from './kmp/engine.js';
import { buildQuiz, generateOverlapCase } from './kmp/quiz.js';
import CodePanel from './components/CodePanel.jsx';
import ConfigPanel from './components/ConfigPanel.jsx';
import PlayerControls from './components/PlayerControls.jsx';
import QuizPanel from './components/QuizPanel.jsx';
import Sidebar from './components/Sidebar.jsx';
import Explanation from './components/Explanation.jsx';
import AlignmentLab from './components/AlignmentLab.jsx';
import CompareLab from './components/CompareLab.jsx';
import { SHOW_ALIGN_LAB } from './config/features.js';
import SettingsPage from './components/SettingsPage.jsx';
import { usePrefs } from './prefs.js';
import { translate } from './i18n.js';
import InkOutline from './components/InkOutline.jsx';
import InkCard from './components/InkCard.jsx';
import InkRule from './components/InkRule.jsx';
import Inspector from './components/Inspector.jsx';
import Splitter from './components/Splitter.jsx';
import lessonData from '../data/d1.json';

const STORAGE = {
  config: 'kmp:config',
  language: 'kmp:language',
  rate: 'kmp:playback-rate',
  bookmark: 'kmp:bookmark',
  inspectorRatio: 'kmp:inspector-ratio',
};

/**
 * 右栏宽度以「视口比例」保存，而不是像素：
 * 默认 27%，可拖到 38%（参考图右栏约占 38%），下限 300px。
 * 因为是比例，窗口放大/缩小时右栏跟着一起变，不会卡在一个固定上限。
 */
const INSPECTOR_MIN_PX = 300;
const INSPECTOR_MAX_RATIO = 0.38;
const INSPECTOR_DEFAULT_RATIO = 0.235;

function clampInspectorRatio(ratio, viewportWidth) {
  const low = Math.min(INSPECTOR_MIN_PX / viewportWidth, INSPECTOR_MAX_RATIO);
  return Math.min(Math.max(ratio, low), INSPECTOR_MAX_RATIO);
}

function inspectorWidthOf(ratio, viewportWidth) {
  const max = Math.max(INSPECTOR_MIN_PX, Math.round(viewportWidth * INSPECTOR_MAX_RATIO));
  return Math.round(Math.min(Math.max(clampInspectorRatio(ratio, viewportWidth) * viewportWidth, INSPECTOR_MIN_PX), max));
}

function storedInspectorRatio() {
  const saved = Number(localStorage.getItem(STORAGE.inspectorRatio));
  if (Number.isFinite(saved) && saved > 0) return Math.min(Math.max(saved, 0.12), INSPECTOR_MAX_RATIO);
  return INSPECTOR_DEFAULT_RATIO;
}

function storedConfig(fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE.config));
    if (/^[A-Z]{0,16}$/.test(value?.text) && /^[A-Z]{1,10}$/.test(value?.pattern) && ['correct', 'advanceI'].includes(value?.mode)) return value;
  } catch { /* Ignore invalid or unavailable local state. */ }
  return { ...fallback };
}

function LogPanel({ logs, onClear, t, en }) {
  const scrollRef = useRef(null);
  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [logs]);
  return (
    <InkCard className="logs-panel" aria-label={t('运行日志')} seed={89}>
      <header className="panel-header">
        <div className="panel-title"><ScrollText size={16} />{t('日志')}</div>
        <button className="icon-button" type="button" aria-label={t('清空日志')} onClick={onClear}><Trash2 size={15} /></button>
      </header>
      <InkRule seed={67} />
      <div className={`logs-scroll ${logs.length === 0 ? 'is-empty' : ''}`} ref={scrollRef}>
        {logs.length === 0 ? (
          <div className="logs-empty">
            <ScrollText size={26} strokeWidth={1.5} aria-hidden="true" />
            <p>{t('点击播放查看执行日志')}</p>
          </div>
        ) : (
          <ol>
            {logs.map((log, index) => {
              const latest = index === logs.length - 1;
              return (
                <li key={`${log.step}-${log.phase}`} className={latest ? 'is-latest' : undefined}>
                  <span className="log-index">{index + 1}</span>
                  <span className="log-dot" aria-hidden="true" />
                  <p>{en ? (log.en || log.zh || log.label) : (log.zh || log.en || log.label)}</p>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </InkCard>
  );
}

export default function App() {
  const prefs = usePrefs();
  const t = (text) => translate(text, prefs.lang);
  const lesson = lessonData;
  const [config, setConfig] = useState(() => storedConfig(lessonData.defaultConfig));
  const [frame, setFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(() => Number(localStorage.getItem(STORAGE.rate)) || 1);
  const [language, setLanguage] = useState(() => localStorage.getItem(STORAGE.language) || 'python');
  const [logs, setLogs] = useState([]);
  const [view, setView] = useState('visual');
  const [sidebarOpen, setSidebarOpen] = useState(() => window.matchMedia('(min-width: 1051px)').matches);
  const [explanationSection, setExplanationSection] = useState(null);
  const [bookmarked, setBookmarked] = useState(() => localStorage.getItem(STORAGE.bookmark) === 'true');
  const [toast, setToast] = useState('');
  const [quiz, setQuiz] = useState(null);
  const [inspectorRatio, setInspectorRatio] = useState(storedInspectorRatio);
  const [resizing, setResizing] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(() => window.innerWidth);
  const ratioStartRef = useRef(inspectorRatio);
  const ratioRef = useRef(inspectorRatio);
  ratioRef.current = inspectorRatio;
  const inspectorWidth = inspectorWidthOf(inspectorRatio, viewportWidth);
  const playerRef = useRef(null);
  const quizOriginRef = useRef(null);
  const logTimelineRef = useRef(null);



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

  /* 离开可视化视图就暂停：Player 会被卸载，否则状态会停在「正在播放」。 */
  useEffect(() => {
    if (view === 'visual') return;
    playerRef.current?.pause();
    setIsPlaying(false);
  }, [view]);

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
    /* 任何手动定位都先暂停：拖动进度条时动画停下，松手后保持暂停 */
    playerRef.current?.pause();
    setIsPlaying(false);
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
    // 以播放器实例的真实状态为准：切换视图后 Player 会重新挂载，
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

      /* 视图与侧栏：任何页面都能用 */
      if (event.ctrlKey && key === 'b') { event.preventDefault(); setSidebarOpen((value) => !value); return; }
      if (key === 'v') { event.preventDefault(); setView('visual'); return; }
      if (key === 'e') { event.preventDefault(); setView('explain'); setExplanationSection(null); return; }
      if (view !== 'visual') return;

      /* 播放与步进：只在可视化视图 */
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
  }, [jumpPhase, reset, step, togglePlay, view, setPlaybackRate]);

  useEffect(() => {
    const onResize = () => {
      setViewportWidth(window.innerWidth);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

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

  const showStage = useCallback((stage) => {
    const target = timeline.steps.findIndex((item) => item.stage === stage);
    if (target < 0) return;
    pause();
    setView('visual');
    seek(getStepBoundary(timeline, target));
    if (window.matchMedia('(max-width: 1050px)').matches) setSidebarOpen(false);
  }, [pause, seek, timeline]);

  const showConcept = useCallback((section) => {
    pause();
    setExplanationSection(section);
    setView('explain');
    if (window.matchMedia('(max-width: 1050px)').matches) setSidebarOpen(false);
  }, [pause]);

  // 右栏拖宽到接近上限时，播放控制行按比例逐级省略，最多到「只保留计时起点」。
  if (!lesson || !config || !timeline || !currentStep) {
    return <main className="loading-screen"><div className="loading-mark">K</div><p>{t('正在准备 KMP 可视化…')}</p></main>;
  }

  return (
    <div className="app-shell">
      <aside className="app-rail" aria-label="学习工具">
        <button className="rail-link" type="button" aria-label={t('首页')} title={t('首页')}><Home size={20} /></button>
        <div className="rail-group">
          <button className={`rail-link ${view === 'visual' ? 'is-active' : ''}`} type="button" aria-label={t('算法')} title={t('算法')} onClick={() => setView('visual')}><Binary size={20} /></button>
          {SHOW_ALIGN_LAB && (
            <button className={`rail-link ${view === 'align' ? 'is-active' : ''}`} type="button" aria-label={t('对齐实验')} title={t('对齐实验')} onClick={() => setView('align')}><AlignHorizontalDistributeCenter size={20} /></button>
          )}
          <button className={`rail-link ${view === 'compare' ? 'is-active' : ''}`} type="button" aria-label={t('匹配对照')} title={t('匹配对照')} onClick={() => setView('compare')}><GitCompareArrows size={20} /></button>
          <button className={`rail-link ${view === 'explain' ? 'is-active' : ''}`} type="button" aria-label={t('讲解')} title={t('讲解')} onClick={() => showConcept(null)}><BookOpen size={20} /></button>
        </div>
        <div className="rail-spacer" />
        <button className={`rail-link ${view === 'settings' ? 'is-active' : ''}`} type="button" aria-label={t('设置')} title={t('设置')} onClick={() => setView('settings')}><Settings size={19} /></button>
      </aside>

      <div className="app-workspace">
        {view === 'settings' ? (
          <header className="topbar topbar--settings">
            <span className="settings-topbar-title">{t('设置')}</span>
          </header>
        ) : (
        <header className="topbar">
            <div className="topbar-left">
              <button className="icon-button" type="button" aria-label={t('切换侧边栏')} aria-expanded={sidebarOpen} onClick={() => setSidebarOpen((value) => !value)}><PanelLeft size={17} /></button>
              <span className="header-separator" />
              <nav className="breadcrumb" aria-label={t('面包屑')}><span>{t('算法')}</span><span>/</span><strong>{t('字符串算法')}</strong></nav>
            </div>
            <div className="view-tabs" role="tablist" aria-label="课程视图">
              <button type="button" role="tab" aria-selected={view === 'visual'} onClick={() => setView('visual')}>{view === 'visual' && <InkOutline radius={7} seed={5} />}<Binary size={14} />{t('可视化')}</button>
              {SHOW_ALIGN_LAB && (
                <button type="button" role="tab" aria-selected={view === 'align'} onClick={() => setView('align')}>{view === 'align' && <InkOutline radius={7} seed={11} />}<AlignHorizontalDistributeCenter size={14} />{t('对齐实验')}</button>
              )}
              <button type="button" role="tab" aria-selected={view === 'compare'} onClick={() => setView('compare')}>{view === 'compare' && <InkOutline radius={7} seed={13} />}<GitCompareArrows size={14} />{t('匹配对照')}</button>
              <button type="button" role="tab" aria-selected={view === 'explain'} onClick={() => showConcept(null)}>{view === 'explain' && <InkOutline radius={7} seed={9} />}<BookOpen size={14} />{t('讲解')}</button>
            </div>
            <div className="header-actions">
              <button className={`icon-button ${bookmarked ? 'is-bookmarked' : ''}`} type="button" aria-label={t('收藏')} aria-pressed={bookmarked} onClick={() => {
                const next = !bookmarked;
                setBookmarked(next);
                localStorage.setItem(STORAGE.bookmark, String(next));
                setToast(next ? t('已收藏本课') : t('已取消收藏'));
              }}>{bookmarked ? <Check size={16} /> : <Bookmark size={16} />}</button>
              <button className="icon-button" type="button" aria-label={t('分享')} onClick={async () => {
                try {
                  await navigator.clipboard.writeText(window.location.href);
                  setToast(t('链接已复制'));
                } catch { setToast(t('复制失败，请使用浏览器地址栏复制链接')); }
              }}><Share2 size={16} /></button>
            </div>
          </header>
        )}

        <div className="topic-body">
          {view !== 'settings' && <Sidebar lesson={lesson} view={view} currentStage={currentStep.stage} selectedSection={explanationSection} open={sidebarOpen} onClose={() => setSidebarOpen(false)} onStage={showStage} onConcept={showConcept} onNavigate={setView} />}
          {sidebarOpen && <button className="sidebar-backdrop" type="button" aria-label="关闭本课导航" onClick={() => setSidebarOpen(false)} />}
          <main className={`lesson-main ${view === 'visual' ? '' : 'is-hidden'} ${sidebarOpen ? '' : 'is-sidebar-collapsed'} ${resizing ? 'is-resizing' : ''}`.trim()} style={{ '--inspector-width': `${inspectorWidth}px` }}>
              <section className="visual-panel" aria-label="KMP 动画工作台">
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

              <Splitter
                orientation="vertical"
                label="调整动画区与右栏的宽度"
                onStart={() => { ratioStartRef.current = inspectorRatio; setResizing(true); }}
                onDrag={(delta) => {
                  const startPx = inspectorWidthOf(ratioStartRef.current, viewportWidth);
                  const next = clampInspectorRatio((startPx - delta) / viewportWidth, viewportWidth);
                  ratioRef.current = next;
                  setInspectorRatio(next);
                }}
                onEnd={() => { setResizing(false); try { localStorage.setItem(STORAGE.inspectorRatio, String(ratioRef.current)); } catch { /* 隐私模式下忽略 */ } }}
              />

              <Inspector
                code={<CodePanel language={language} onLanguageChange={setLanguage} mode={config.mode} op={currentStep.op} />}
                config={<ConfigPanel config={config} presets={lesson.presets} disabled={isPlaying || Boolean(quiz)} onApply={applyConfig} onRandom={() => applyConfig(generateOverlapCase(config.mode))} />}
                logs={<LogPanel logs={logs} onClear={() => setLogs([])} t={t} en={prefs.lang === 'en'} />}
              />
          </main>
          {SHOW_ALIGN_LAB && view === 'align' && <AlignmentLab />}
          {view === 'compare' && <CompareLab />}
          {view === 'settings' && <SettingsPage />}
          {view === 'explain' && <Explanation lesson={lesson} selectedSection={explanationSection} />}
        </div>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
