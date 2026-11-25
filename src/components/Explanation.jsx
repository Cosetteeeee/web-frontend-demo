import { useEffect, useRef } from 'react';
import { usePrefs } from '../prefs.js';
import { translate } from '../i18n.js';

function renderInline(text, keyPrefix) {
  return text.split(/(`[^`]+`)/).map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 1) {
      return <code key={`${keyPrefix}-${index}`}>{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

export default function Explanation({ lesson, selectedSection }) {
  const prefs = usePrefs();
  const en = prefs.lang === 'en';
  const t = (text) => translate(text, prefs.lang);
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
        <h1>{en && lesson.titleEn ? lesson.titleEn : lesson.title}</h1>
        <p className="explanation-lead">{en && lesson.subtitleEn ? lesson.subtitleEn : lesson.subtitle}</p>
        <p>{en && lesson.descriptionEn ? lesson.descriptionEn : lesson.description}</p>
        {lesson.explanation.map((section, index) => {
          const title = en && section.titleEn ? section.titleEn : section.title;
          const paragraphs = en && section.paragraphsEn ? section.paragraphsEn : section.paragraphs;
          const bullets = en && section.bulletsEn ? section.bulletsEn : section.bullets;
          const steps = en && section.stepsEn ? section.stepsEn : section.steps;
          return (
            <section className="explanation-section" data-explanation-section={index} key={title}>
              <h2>{title}</h2>
              {paragraphs?.map((paragraph) => <p key={paragraph}>{renderInline(paragraph, 'p')}</p>)}
              {section.code && <pre><code>{section.code}</code></pre>}
              {steps && (
                <ol className="explanation-steps">
                  {steps.map((step) => <li key={step}>{renderInline(step, 's')}</li>)}
                </ol>
              )}
              {bullets && <ul>{bullets.map((bullet) => <li key={bullet}>{renderInline(bullet, 'b')}</li>)}</ul>}
            </section>
          );
        })}
        <section>
          <h2>{t('时间与空间复杂度')}</h2>
          <table>
            <thead><tr><th>{t('阶段')}</th><th>{t('时间')}</th><th>{t('辅助空间')}</th></tr></thead>
            <tbody>
              <tr><td>{t('构造 LPS')}</td><td>O(m)</td><td>O(m)</td></tr>
              <tr><td>{t('搜索文本')}</td><td>O(n)</td><td>{t('表之外 O(1)')}</td></tr>
              <tr><td>{t('总体')}</td><td>O(n + m)</td><td>O(m)</td></tr>
            </tbody>
          </table>
        </section>
      </article>
    </main>
  );
}
