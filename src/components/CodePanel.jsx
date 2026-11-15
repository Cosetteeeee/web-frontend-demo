import { useEffect, useMemo, useState } from 'react';
import { Code2 } from 'lucide-react';
import { getCodeSnippet } from '../kmp/code.js';
import { highlightCode } from '../kmp/highlighter.js';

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
    const active = document.querySelector('.code-scroll .line.is-active');
    const scroller = document.querySelector('.code-scroll');
    if (!active || !scroller) return;
    const top = active.offsetTop - scroller.clientHeight / 2;
    scroller.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }, [html]);

  return (
    <section className="code-panel" aria-label="算法代码">
      <header className="panel-header">
        <div className="panel-title"><Code2 size={15} />代码</div>
        <select aria-label="代码语言" value={language} onChange={(event) => onLanguageChange(event.target.value)}>
          <option value="python">Python</option>
          <option value="javascript">JavaScript</option>
        </select>
      </header>
      <div className="code-scroll">
        {html
          ? <div className="shiki-host" dangerouslySetInnerHTML={{ __html: html }} />
          : <pre className="plain-code"><code>{snippet.code}</code></pre>}
      </div>
    </section>
  );
}
