import { useEffect, useRef, useState } from 'react';
import Splitter from './Splitter.jsx';
import { usePrefs } from '../prefs.js';
import { translate } from '../i18n.js';

/**
 * 右侧三块卡片的纵向伸缩。
 *
 * 高度用「比例」保存（三块之和为 1），因此窗口上下缩放时三块等比跟随，
 * 不会出现某块被压成 0 或超出容器。拖拽只允许在两块之间搬运空间，
 * 每块都有最小高度和上限比例：日志的上限最低，输入略高，代码最高。
 */
const STORAGE = 'kmp:inspector-ratios-v2';
const HANDLE = 12;
const MIN_PX = [150, 150, 88];
const MAX_RATIO = [0.62, 0.62, 0.44];
// 矮屏（<=800px）把「输入」的说明文字需要的空间先留出来，代码与日志相应收一点。
function defaultRatios() {
  return window.innerHeight <= 800 ? [0.24, 0.58, 0.18] : [0.26, 0.56, 0.18];
}

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

function loadRatios() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE));
    if (Array.isArray(saved) && saved.length === 3 && saved.every((n) => Number.isFinite(n) && n > 0)) {
      const total = saved[0] + saved[1] + saved[2];
      return saved.map((n) => n / total);
    }
  } catch { /* 忽略损坏的本地数据 */ }
  return defaultRatios();
}

export default function Inspector({ code, config, logs }) {
  const prefs = usePrefs();
  const t = (text) => translate(text, prefs.lang);
  const showLogs = prefs.showLogs;
  const ref = useRef(null);
  const availableRef = useRef(0);
  const snapshotRef = useRef(null);
  const ratiosRef = useRef(null);
  const [ratios, setRatios] = useState(loadRatios);
  ratiosRef.current = ratios;

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const measure = () => {
      const style = getComputedStyle(element);
      const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      availableRef.current = Math.max(0, element.clientHeight - padding - HANDLE * (showLogs ? 2 : 1));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [showLogs]);

  const beginDrag = () => { snapshotRef.current = ratiosRef.current; };

  const drag = (index) => (rawDelta) => {
    const available = availableRef.current;
    const start = snapshotRef.current;
    if (!available || !start) return;

    const delta = rawDelta / available;
    const first = start[index];
    const second = start[index + 1];
    const low = Math.max(MIN_PX[index] / available - first, second - MAX_RATIO[index + 1]);
    const high = Math.min(MAX_RATIO[index] - first, second - MIN_PX[index + 1] / available);
    if (low > high) return; // 当前尺寸下两块已无余量可分配

    const move = clamp(delta, low, high);
    const next = [...start];
    next[index] = first + move;
    next[index + 1] = second - move;
    setRatios(next);
  };

  const endDrag = () => {
    snapshotRef.current = null;
    try { localStorage.setItem(STORAGE, JSON.stringify(ratiosRef.current)); } catch { /* 隐私模式下忽略 */ }
  };

  return (
    <aside
      className="inspector"
      aria-label={showLogs ? t('代码、输入和日志') : t('代码和输入')}
      ref={ref}
      style={showLogs
        ? { gridTemplateRows: `${ratios[0]}fr ${HANDLE}px ${ratios[1]}fr ${HANDLE}px ${ratios[2]}fr` }
        : { gridTemplateRows: `${ratios[0] / (ratios[0] + ratios[1])}fr ${HANDLE}px ${ratios[1] / (ratios[0] + ratios[1])}fr` }}
    >
      {code}
      <Splitter label={t('调整代码与输入的高度')} onStart={beginDrag} onDrag={drag(0)} onEnd={endDrag} />
      {config}
      {showLogs && (
        <>
          <Splitter label={t('调整输入与日志的高度')} onStart={beginDrag} onDrag={drag(1)} onEnd={endDrag} />
          {logs}
        </>
      )}
    </aside>
  );
}
