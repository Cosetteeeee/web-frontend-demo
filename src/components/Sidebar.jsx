import { ArrowUpRight, X } from 'lucide-react';
import InkOutline from './InkOutline.jsx';
import { SHOW_ALIGN_LAB } from '../config/features.js';
import { usePrefs } from '../prefs.js';
import { translate } from '../i18n.js';

export default function Sidebar({ lesson, view, currentStage, selectedSection, open, onClose, onStage, onConcept, onNavigate }) {
  const prefs = usePrefs();
  const en = prefs.lang === 'en';
  const t = (text) => translate(text, prefs.lang);
  /* 对齐实验放在最后：先看 KMP 主流程，再回到难点一的对齐实验 */
  /* order 决定展示顺序：01 构造 LPS 表（难点一）、02 对齐实验（难点二）、03 匹配与回退（难点三） */
  const entries = [
    ...lesson.sidebar.stages.map((stage) => ({ ...stage, kind: 'stage' })),
    ...(lesson.sidebar.path || []).map((item) => ({ ...item, kind: 'view' })),
  ]
    .filter((entry) => SHOW_ALIGN_LAB || entry.view !== 'align')
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

  return (
    <aside className={`course-sidebar ${open ? 'is-open' : ''}`} aria-label="KMP 本课导航">
      <header className="lesson-sidebar-header">
        <div className="lesson-sidebar-kicker"><span className="lesson-badge">K</span><span>{t('交互式课程')}</span></div>
        <h2>{en && lesson.titleEn ? lesson.titleEn : lesson.title}</h2>
        <p>{en && lesson.sidebar.taglineEn ? lesson.sidebar.taglineEn : lesson.sidebar.tagline}</p>
        <button className="icon-button sidebar-close" type="button" aria-label={t('关闭本课导航')} onClick={onClose}><X size={15} /></button>
      </header>

      <nav className="lesson-nav">
        <section className="lesson-nav-section" aria-labelledby="learning-path-heading">
          <h3 className="lesson-nav-heading" id="learning-path-heading">{t('学习路径')}<span>{entries.length} {en ? 'steps' : '个环节'}</span></h3>
          <div className="lesson-stage-list">
            {entries.map((entry, index) => {
              const active = entry.kind === 'view'
                ? view === entry.view
                : view === 'visual' && currentStage === entry.id;
              return (
                <button
                  className={`lesson-stage ${active ? 'is-active' : ''}`}
                  type="button"
                  key={entry.id}
                  aria-current={active ? 'step' : undefined}
                  onClick={() => (entry.kind === 'view' ? onNavigate(entry.view) : onStage(entry.id))}
                >
                  {active && <InkOutline radius={9} seed={17 + index} />}
                  <span className="lesson-stage-index">{String(index + 1).padStart(2, '0')}</span>
                  <span className="lesson-stage-copy"><strong>{en && entry.labelEn ? entry.labelEn : entry.label}</strong><small>{en && entry.descriptionEn ? entry.descriptionEn : entry.description}</small></span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="lesson-nav-section" aria-labelledby="concept-notes-heading">
          <h3 className="lesson-nav-heading" id="concept-notes-heading">{t('概念笔记')}</h3>
          <div className="concept-list">
            {lesson.sidebar.concepts.map((concept, index) => {
              const active = view === 'explain' && selectedSection === concept.section;
              return (
                <button className={`concept-link ${active ? 'is-active' : ''}`} type="button" key={concept.section} aria-current={active ? 'location' : undefined} onClick={() => onConcept(concept.section)}>
                  {active && <InkOutline radius={7} seed={29 + concept.section} />}
                  <span>{en && lesson.sidebar.conceptsEn?.[index] ? lesson.sidebar.conceptsEn[index] : concept.title}</span><ArrowUpRight size={13} />
                </button>
              );
            })}
          </div>
        </section>
      </nav>

      <footer className="lesson-sidebar-footer">
        <span>{t('时间复杂度')}</span><strong>O(n + m)</strong>
        <p>{t('文本指针 i 始终向前')}</p>
      </footer>
    </aside>
  );
}
