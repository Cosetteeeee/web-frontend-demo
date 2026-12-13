import { ArrowUpRight, X } from 'lucide-react';
import InkOutline from './InkOutline.jsx';
import { usePrefs } from '../prefs.js';
import { translate } from '../i18n.js';

export default function Sidebar({ lesson, page, explaining, selectedSection, open, onClose, onConcept, onNavigate }) {
  const prefs = usePrefs();
  const en = prefs.lang === 'en';
  const t = (text) => translate(text, prefs.lang);
  /* order 决定展示顺序：01 构造 LPS 表、02 对齐实验、03 匹配与回退。 */
  const notes = lesson.sidebar.notesByPage?.[page]
    || lesson.sidebar.concepts.map((concept, index) => ({ ...concept, titleEn: lesson.sidebar.conceptsEn?.[index] }));
  const footer = lesson.sidebar.footerByPage?.[page] || {
    label: '时间复杂度',
    labelEn: 'Time complexity',
    value: 'O(n + m)',
    note: '文本指针 i 始终向前',
    noteEn: 'The text pointer i only moves forward',
  };
  const entries = [
    ...lesson.sidebar.stages.map((stage) => ({ ...stage, kind: 'page' })),
    ...(lesson.sidebar.path || []).map((item) => ({ ...item, kind: 'page' })),
  ].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

  return (
    <aside className={`course-sidebar ${open ? 'is-open' : ''}`} aria-label={t('KMP 本课导航')}>
      <header className="lesson-sidebar-header">
        <h2>{en && lesson.titleEn ? lesson.titleEn : lesson.title}</h2>
        <p>{en && lesson.sidebar.taglineEn ? lesson.sidebar.taglineEn : lesson.sidebar.tagline}</p>
        <button className="icon-button sidebar-close" type="button" aria-label={t('关闭本课导航')} onClick={onClose}><X size={15} /></button>
      </header>

      <nav className="lesson-nav">
        <section className="lesson-nav-section" aria-labelledby="learning-path-heading">
          <h3 className="lesson-nav-heading" id="learning-path-heading">{t('学习路径')}<span>{entries.length} {en ? 'steps' : '个环节'}</span></h3>
          <div className="lesson-stage-list">
            {entries.map((entry, index) => {
              const active = page === entry.page;
              return (
                <a
                  className={`lesson-stage ${active ? 'is-active' : ''}`}
                  key={entry.id}
                  href={entry.href}
                  aria-current={active ? 'page' : undefined}
                  onClick={(event) => { if (active) { event.preventDefault(); onNavigate?.(); } }}
                >
                  {active && <InkOutline radius={9} seed={17 + index} />}
                  <span className="lesson-stage-index">{String(index + 1).padStart(2, '0')}</span>
                  <span className="lesson-stage-copy"><strong>{en && entry.labelEn ? entry.labelEn : entry.label}</strong><small>{en && entry.descriptionEn ? entry.descriptionEn : entry.description}</small></span>
                </a>
              );
            })}
          </div>
        </section>

        <section className="lesson-nav-section" aria-labelledby="concept-notes-heading">
          <h3 className="lesson-nav-heading" id="concept-notes-heading">{t('概念笔记')}</h3>
          <div className="concept-list">
            {notes.map((note) => {
              const active = explaining && selectedSection === note.section;
              return (
                <button className={`concept-link ${active ? 'is-active' : ''}`} type="button" key={note.section} aria-current={active ? 'location' : undefined} onClick={() => onConcept(note.section)}>
                  {active && <InkOutline radius={7} seed={29 + note.section} />}
                  <span>{en ? (note.titleEn || note.title) : note.title}</span><ArrowUpRight size={13} />
                </button>
              );
            })}
          </div>
        </section>
      </nav>

      <footer className="lesson-sidebar-footer">
        <span>{en ? footer.labelEn : footer.label}</span><strong>{en && footer.valueEn ? footer.valueEn : footer.value}</strong>
        <p>{en ? footer.noteEn : footer.note}</p>
      </footer>
    </aside>
  );
}
