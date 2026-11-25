import { useEffect } from 'react';
import rough from 'roughjs';

/**
 * 手绘墨线的统一画法。
 *
 * 只画单道描边（disableMultiStroke），并把 roughness 压到 0.32：
 * rough.js 默认会描两遍，叠出来又粗又毛边，转角尤其明显；
 * preserveVertices 保证四角不被随机位移，长边保留轻微起伏。
 */
export const INK = '#3a3633';
const INSET = 1.2;

export function roundedRectPath(w, h, radius) {
  const i = INSET;
  const r = Math.max(2, Math.min(radius, Math.min(w, h) / 2 - i));
  return [
    `M ${w / 2} ${i}`,
    `L ${w - i - r} ${i}`,
    `A ${r} ${r} 0 0 1 ${w - i} ${i + r}`,
    `L ${w - i} ${h - i - r}`,
    `A ${r} ${r} 0 0 1 ${w - i - r} ${h - i}`,
    `L ${i + r} ${h - i}`,
    `A ${r} ${r} 0 0 1 ${i} ${h - i - r}`,
    `L ${i} ${i + r}`,
    `A ${r} ${r} 0 0 1 ${i + r} ${i}`,
    `L ${w / 2} ${i} Z`,
  ].join(' ');
}

export function paintFrame(svg, width, height, { radius = 11, seed = 11, strokeWidth = 1.1, roughness = 0.22, bowing = 0.12 } = {}) {
  const w = Math.round(width);
  const h = Math.round(height);
  if (!w || !h) return;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.setAttribute('width', w);
  svg.setAttribute('height', h);
  /* 尺寸变化时由 CSS 拉伸贴合盒子，避免边框比盒子窄/宽 */
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.replaceChildren();
  const rc = rough.svg(svg);
  const path = rc.path(roundedRectPath(w, h, radius), {
    stroke: INK,
    strokeWidth,
    fill: 'none',
    roughness,
    bowing,
    seed,
    disableMultiStroke: true,
    preserveVertices: true,
  });
  /* 盒子被拉伸时线宽不跟着缩放：否则快速拖宽左/右边框会变粗、拖窄会变细 */
  path.setAttribute('vector-effect', 'non-scaling-stroke');
  svg.appendChild(path);
}

/** 观察宿主尺寸并在变化时重绘；返回的清理函数会断开观察器。 */
export function useInkFrame(hostRef, svgRef, options = {}) {
  const { radius, seed, strokeWidth, roughness, bowing } = options;
  useEffect(() => {
    const host = hostRef.current;
    const svg = svgRef.current;
    if (!host || !svg) return undefined;

    let frame = 0;
    let settle = 0;
    const draw = () => {
      frame = 0;
      const { width, height } = host.getBoundingClientRect();
      paintFrame(svg, width, height, { radius, seed, strokeWidth, roughness, bowing });
    };
    const paintNow = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    /* 拖拽/收起动画期间尺寸每帧都在变：先等尺寸稳定再重画，
       否则手绘路径每帧重算，右边框会出现抖动。 */
    const schedule = () => {
      window.clearTimeout(settle);
      settle = window.setTimeout(paintNow, 90);
    };

    paintNow();
    const observer = new ResizeObserver(schedule);
    observer.observe(host);
    return () => {
      observer.disconnect();
      window.clearTimeout(settle);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [radius, seed, strokeWidth, roughness, bowing]);
}
