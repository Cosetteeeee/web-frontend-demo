/**
 * 右栏宽度：按视口比例保存，默认 23.5%，最宽 38%，下限 300px。
 * 可视化（难点一）与对齐实验（难点二）共用同一套极限。
 */
export const SIDE_MIN_PX = 300;
export const SIDE_MAX_RATIO = 0.38;
export const SIDE_DEFAULT_RATIO = 0.235;

export function clampSideRatio(ratio, viewportWidth) {
  const low = Math.min(SIDE_MIN_PX / viewportWidth, SIDE_MAX_RATIO);
  return Math.min(Math.max(ratio, low), SIDE_MAX_RATIO);
}

export function sideWidthOf(ratio, viewportWidth) {
  const max = Math.max(SIDE_MIN_PX, Math.round(viewportWidth * SIDE_MAX_RATIO));
  return Math.round(Math.min(Math.max(clampSideRatio(ratio, viewportWidth) * viewportWidth, SIDE_MIN_PX), max));
}

export function storedSideRatio(key, fallback = SIDE_DEFAULT_RATIO) {
  const saved = Number(localStorage.getItem(key));
  if (Number.isFinite(saved) && saved > 0) return Math.min(Math.max(saved, 0.12), SIDE_MAX_RATIO);
  return fallback;
}

/* 对齐实验原来的列宽公式 clamp(260px, 23.5vw, 338px)：没拖过时按它换算比例，默认尺寸保持不变 */
const NATIVE_MIN_PX = 260;
const NATIVE_MAX_PX = 338;

export function nativeSideWidth(viewportWidth) {
  return Math.round(Math.min(Math.max(NATIVE_MIN_PX, viewportWidth * SIDE_DEFAULT_RATIO), NATIVE_MAX_PX));
}
