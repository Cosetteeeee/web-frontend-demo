import { useEffect, useLayoutEffect, useRef } from 'react';
import { useCurrentFrame } from 'remotion';
import { HEIGHT, WIDTH } from './engine.js';
import { drawFrame } from './draw.js';

/**
 * Single-bitmap renderer for the whole KMP scene.
 *
 * The canvas keeps a device-pixel backing store (devicePixelRatio aware) while
 * its CSS box is 100% x 100% of the composition, so the fixed 1920x1080 logical
 * scene stays sharp at any player zoom. Every frame is repainted from the
 * timeline snapshot: no DOM/CSS animation and no React keys are involved, so
 * scrubbing and pausing are deterministic.
 */
export default function KmpCanvas({ timeline, lang, background }) {
  const frame = useCurrentFrame();
  const canvasRef = useRef(null);
  const frameRef = useRef(frame);
  const timelineRef = useRef(timeline);
  const optionsRef = useRef({ lang, background });
  const sizeRef = useRef({ width: 0, height: 0 });

  frameRef.current = frame;
  timelineRef.current = timeline;
  optionsRef.current = { lang, background };

  const paintRef = useRef(null);
  if (!paintRef.current) {
    paintRef.current = () => {
      const canvas = canvasRef.current;
      if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return;

      let { width, height } = sizeRef.current;
      if (!width || !height) {
        const box = canvas.getBoundingClientRect();
        width = box.width > 0 ? box.width : WIDTH;
        height = box.height > 0 ? box.height : HEIGHT;
        sizeRef.current = { width, height };
      }

      const ratio = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
      const bitmapWidth = Math.max(1, Math.round(width * ratio));
      const bitmapHeight = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== bitmapWidth) canvas.width = bitmapWidth;
      if (canvas.height !== bitmapHeight) canvas.height = bitmapHeight;

      drawFrame(canvas, timelineRef.current, frameRef.current, optionsRef.current);
    };
  }

  useLayoutEffect(() => {
    paintRef.current();
  }, [frame, timeline, lang, background]);

  useEffect(() => {
    const canvas = canvasRef.current;
    paintRef.current();
    if (!canvas || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const box = entry.contentRect;
        if (box.width > 0 && box.height > 0) {
          sizeRef.current = { width: box.width, height: box.height };
        }
      }
      paintRef.current();
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="算法动画"
      style={{ display: 'block', width: '100%', height: '100%' }}
    />
  );
}
