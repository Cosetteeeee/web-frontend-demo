import { useRef } from 'react';
import { useInkFrame } from './inkFrame.js';

export default function InkCard({ as: Tag = 'section', className = '', radius = 11, seed = 11, children, ...rest }) {
  const hostRef = useRef(null);
  const frameRef = useRef(null);
  useInkFrame(hostRef, frameRef, { radius, seed });

  return (
    <Tag ref={hostRef} className={`ink-card ${className}`.trim()} {...rest}>
      <svg className="ink-card__frame" ref={frameRef} aria-hidden="true" focusable="false" />
      {children}
    </Tag>
  );
}
