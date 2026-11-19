import { useRef } from 'react';

/**
 * 拖拽分隔条。垂直方向改变列宽，水平方向改变行高。
 * 指针捕获在自身，所以拖到窗口边缘外也不会丢事件；方向键可微调 16px。
 */
export default function Splitter({ orientation = 'horizontal', onStart, onDrag, onEnd, label }) {
  const startRef = useRef(null);
  const lastRef = useRef(0);
  const horizontal = orientation === 'horizontal';

  const position = (event) => (horizontal ? event.clientY : event.clientX);

  const onPointerDown = (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    startRef.current = position(event);
    lastRef.current = 0;
    document.body.style.userSelect = 'none';
    onStart?.();
  };

  const onPointerMove = (event) => {
    if (startRef.current == null) return;
    const delta = position(event) - startRef.current;
    if (delta === lastRef.current) return;
    lastRef.current = delta;
    onDrag?.(delta);
  };

  const finish = (event) => {
    if (startRef.current == null) return;
    startRef.current = null;
    lastRef.current = 0;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    document.body.style.userSelect = '';
    onEnd?.();
  };

  const onKeyDown = (event) => {
    const step = event.shiftKey ? 48 : 16;
    const back = horizontal ? 'ArrowUp' : 'ArrowLeft';
    const forward = horizontal ? 'ArrowDown' : 'ArrowRight';
    if (event.key !== back && event.key !== forward) return;
    event.preventDefault();
    onStart?.();
    onDrag?.(event.key === forward ? step : -step);
    onEnd?.();
  };

  return (
    <div
      className={`splitter splitter--${orientation}`}
      role="separator"
      aria-orientation={horizontal ? 'horizontal' : 'vertical'}
      aria-label={label}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finish}
      onPointerCancel={finish}
      onKeyDown={onKeyDown}
    >
      <span className="splitter__bar" />
    </div>
  );
}
