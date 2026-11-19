import { useEffect, useRef } from 'react';
import rough from 'roughjs';

/** 手绘分隔线：卡片内部的浅色横线，比 1px 实线更像铅笔画出的界线。 */
export default function InkRule({ className = '', seed = 23 }) {
  const hostRef = useRef(null);
  const svgRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const svg = svgRef.current;
    if (!host || !svg) return undefined;

    let frame = 0;
    const draw = () => {
      frame = 0;
      const width = Math.round(host.getBoundingClientRect().width);
      if (!width) return;
      svg.setAttribute('viewBox', `0 0 ${width} 8`);
      svg.setAttribute('width', width);
      svg.setAttribute('height', 8);
      svg.replaceChildren();
      const rc = rough.svg(svg);
      svg.appendChild(rc.line(0, 4, width, 4, { stroke: '#c6c0b9', strokeWidth: 0.9, roughness: 0.85, bowing: 0.5, seed, disableMultiStroke: true }));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };

    schedule();
    const observer = new ResizeObserver(schedule);
    observer.observe(host);
    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [seed]);

  return <div className={`ink-rule ${className}`.trim()} ref={hostRef} aria-hidden="true"><svg ref={svgRef} focusable="false" /></div>;
}
