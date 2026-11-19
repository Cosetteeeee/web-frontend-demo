import { useEffect, useRef } from 'react';

export default function Explanation({ lesson, selectedSection }) {
  const articleRef = useRef(null);

  useEffect(() => {
    const container = articleRef.current?.closest('.explanation-page');
    if (!container) return;
    if (selectedSection === null) {
      container.scrollTop = 0;
      return;
    }
    articleRef.current.querySelector(`[data-explanation-section="${selectedSection}"]`)?.scrollIntoView({ block: 'start' });
  }, [selectedSection]);

  return (
    <main className="explanation-page">
      <article ref={articleRef}>
        <p className="explanation-eyebrow">算法 · 字符串算法</p>
        <h1>{lesson.title}</h1>
        <p className="explanation-lead">{lesson.subtitle}</p>
        <p>{lesson.description}</p>
        {lesson.explanation.map((section, index) => (
          <section className="explanation-section" data-explanation-section={index} key={section.title}>
            <h2>{section.title}</h2>
            {section.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            {section.code && <pre><code>{section.code}</code></pre>}
            {section.bullets && <ul>{section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>}
          </section>
        ))}
        <section>
          <h2>时间与空间复杂度</h2>
          <table>
            <thead><tr><th>阶段</th><th>时间</th><th>辅助空间</th></tr></thead>
            <tbody>
              <tr><td>构造 LPS</td><td>O(m)</td><td>O(m)</td></tr>
              <tr><td>搜索文本</td><td>O(n)</td><td>表之外 O(1)</td></tr>
              <tr><td>总体</td><td>O(n + m)</td><td>O(m)</td></tr>
            </tbody>
          </table>
        </section>
      </article>
    </main>
  );
}
