import { useRef } from 'react';
import { useInkFrame } from './inkFrame.js';

/** 选中态的手绘方框：绝对定位覆盖在按钮/条目上，不参与布局。 */
export default function InkOutline({ radius = 9, seed = 3, strokeWidth = 1.2 }) {
  const svgRef = useRef(null);
  const hostRef = useRef(null);
  useInkFrame(hostRef, svgRef, { radius, seed, strokeWidth, roughness: 0.3, bowing: 0.14 });

  return (
    <span className="ink-outline-host" ref={hostRef} aria-hidden="true">
      <svg className="ink-outline" ref={svgRef} focusable="false" />
    </span>
  );
}
