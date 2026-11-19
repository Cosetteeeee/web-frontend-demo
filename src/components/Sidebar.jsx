import { ArrowUpRight, X } from 'lucide-react';
import InkOutline from './InkOutline.jsx';

export default function Sidebar({ lesson, view, currentStage, selectedSection, open, onClose, onStage, onConcept }) {
  return (
    <aside className={`course-sidebar ${open ? 'is-open' : ''}`} aria-label="KMP 本课导航">
      <header className="lesson-sidebar-header">
        <div className="lesson-sidebar-kicker"><span className="lesson-badge">K</span><span>交互式课程</span></div>
        <h2>{lesson.title}</h2>
        <p>{lesson.sidebar.tagline}</p>
        <button className="icon-button sidebar-close" type="button" aria-label="关闭本课导航" onClick={onClose}><X size={15} /></button>
      </header>

      <nav className="lesson-nav">
        <section className="lesson-nav-section" aria-labelledby="learning-path-heading">
          <h3 className="lesson-nav-heading" id="learning-path-heading">学习路径<span>2 个阶段</span></h3>
          <div className="lesson-stage-list">
            {lesson.sidebar.stages.map((stage, index) => {
              const active = view === 'visual' && currentStage === stage.id;
              return (
                <button
                  className={`lesson-stage ${active ? 'is-active' : ''}`}
                  type="button"
                  key={stage.id}
                  aria-current={active ? 'step' : undefined}
                  onClick={() => onStage(stage.id)}
                >
                  {active && <InkOutline radius={9} seed={17 + index} />}
                  <span className="lesson-stage-index">{String(index + 1).padStart(2, '0')}</span>
                  <span className="lesson-stage-copy"><strong>{stage.label}</strong><small>{stage.description}</small></span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="lesson-nav-section" aria-labelledby="concept-notes-heading">
          <h3 className="lesson-nav-heading" id="concept-notes-heading">概念笔记</h3>
          <div className="concept-list">
            {lesson.sidebar.concepts.map((concept) => {
              const active = view === 'explain' && selectedSection === concept.section;
              return (
                <button className={`concept-link ${active ? 'is-active' : ''}`} type="button" key={concept.section} aria-current={active ? 'location' : undefined} onClick={() => onConcept(concept.section)}>
                  {active && <InkOutline radius={7} seed={29 + concept.section} />}
                  <span>{concept.title}</span><ArrowUpRight size={13} />
                </button>
              );
            })}
          </div>
        </section>
      </nav>

      <footer className="lesson-sidebar-footer">
        <span>时间复杂度</span><strong>O(n + m)</strong>
        <p>文本指针 i 始终向前</p>
      </footer>
    </aside>
  );
}
