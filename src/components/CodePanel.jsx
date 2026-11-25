import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Code2 } from 'lucide-react';
import { getCodeSnippet } from '../kmp/code.js';
import { highlightCode } from '../kmp/highlighter.js';
import InkCard from './InkCard.jsx';
import InkRule from './InkRule.jsx';
import { usePrefs } from '../prefs.js';
import { translate } from '../i18n.js';

const LANGUAGES = [
  { id: 'python', label: 'Python' },
  { id: 'javascript', label: 'JavaScript' },
];

/** 语言选择：自定义下拉，样式与代码卡一致（细边框 + 圆角 + 选中打勾）。 */
function LanguageSelect({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const current = LANGUAGES.find((item) => item.id === value) || LANGUAGES[0];

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (menuRef.current?.contains(event.target) || triggerRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    const onKeyDown = (event) => { if (event.key === 'Escape') setOpen(false); };
    const close = () => setOpen(false);
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  const toggle = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) setPos({ top: Math.round(rect.bottom + 6), right: Math.round(window.innerWidth - rect.right) });
    setOpen((prev) => !prev);
  };

  return (
    <>
      <button
        ref={triggerRef}
        className="lang-trigger"
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Language"
        onClick={toggle}
      >
        {current.label}
        <ChevronDown size={13} />
      </button>
      {open && pos && (
        <div className="lang-menu" style={{ top: pos.top, right: pos.right }} role="listbox" aria-label="Language" ref={menuRef}>
          {LANGUAGES.map((item) => {
            const selected = item.id === value;
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={selected}
                className={`lang-item ${selected ? 'is-selected' : ''}`}
                onClick={() => { onChange(item.id); setOpen(false); }}
              >
                <span>{item.label}</span>
                {selected && <Check size={14} className="lang-check" />}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}

export default function CodePanel({ language, onLanguageChange, mode, op }) {
  const prefs = usePrefs();
  const t = (text) => translate(text, prefs.lang);
  const snippet = useMemo(() => getCodeSnippet(language, mode), [language, mode]);
  const highlighted = snippet.lineMap[op] ?? [];
  const highlightKey = highlighted.join(',');
  const [html, setHtml] = useState('');

  useEffect(() => {
    let cancelled = false;
    const activeLines = new Set(highlightKey ? highlightKey.split(',').map(Number) : []);
    highlightCode(snippet.code, language, activeLines)
      .then((result) => {
        if (!cancelled) setHtml(result);
      })
      .catch(() => {
        if (!cancelled) setHtml('');
      });
    return () => { cancelled = true; };
  }, [snippet.code, language, highlightKey]);

  useEffect(() => {
    const scroller = document.querySelector('.code-scroll');
    const active = scroller?.querySelector('.line.is-active');
    const first = scroller?.querySelector('.line');
    if (!scroller || !active || !first) return;

    // 以「行边界」为单位滚动：视口顶部永远落在两行之间，
    // 因此换行后的长行也不会在卡片里被切掉半截。
    const box = scroller.getBoundingClientRect();
    const step = active.getBoundingClientRect().height || 26;
    const contentTop = (element) => element.getBoundingClientRect().top - box.top + scroller.scrollTop;
    const lineTop = contentTop(active);
    const firstTop = contentTop(first);
    const want = lineTop - (scroller.clientHeight - step) / 2;
    const snapped = Math.max(firstTop - 12, firstTop + Math.round((want - firstTop) / step) * step);
    scroller.scrollTo({ top: Math.max(0, snapped), behavior: 'smooth' });
  }, [html]);

  return (
    <InkCard className="code-panel" aria-label={t('代码')} seed={13}>
      <header className="panel-header">
        <div className="panel-title"><Code2 size={16} />{t('代码')}</div>
        <LanguageSelect value={language} onChange={onLanguageChange} />
      </header>
      <InkRule seed={31} />
      <div className="code-scroll">
        {html
          ? <div className="shiki-host" dangerouslySetInnerHTML={{ __html: html }} />
          : <pre className="plain-code"><code>{snippet.code}</code></pre>}
      </div>
    </InkCard>
  );
}
