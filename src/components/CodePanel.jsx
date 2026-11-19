import { useEffect, useMemo, useState } from 'react';
import { Code2 } from 'lucide-react';
import { getCodeSnippet } from '../kmp/code.js';
import { highlightCode } from '../kmp/highlighter.js';
import InkCard from './InkCard.jsx';
import InkRule from './InkRule.jsx';

export default function CodePanel({ language, onLanguageChange, mode, op }) {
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
    <InkCard className="code-panel" aria-label="算法代码" seed={13}>
      <header className="panel-header">
        <div className="panel-title"><Code2 size={16} />代码</div>
        <select aria-label="代码语言" value={language} onChange={(event) => onLanguageChange(event.target.value)}>
          <option value="python">Python</option>
          <option value="javascript">JavaScript</option>
        </select>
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
