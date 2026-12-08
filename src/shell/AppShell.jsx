import { useEffect, useState } from 'react';
import {
  AlignHorizontalDistributeCenter,
  Binary,
  BookOpen,
  Bookmark,
  Check,
  GitCompareArrows,
  Home,
  PanelLeft,
  Settings,
  Share2,
} from 'lucide-react';
import Explanation from '../components/Explanation.jsx';
import SettingsPage from '../components/SettingsPage.jsx';
import Sidebar from '../components/Sidebar.jsx';
import InkOutline from '../components/InkOutline.jsx';
import { translate } from '../i18n.js';
import { usePrefs } from '../prefs.js';

const BOOKMARK_KEY = 'kmp:bookmark';
const SIDEBAR_KEY = 'kmp:sidebar-open';

const PAGES = [
  {
    id: 'd1',
    href: './d1.html',
    tab: '可视化',
    tabEn: 'Visualization',
    title: '构造 LPS 表',
    titleEn: 'Build the LPS table',
    rail: '构造 LPS 表',
    railEn: 'Build the LPS table',
    icon: Binary,
    seed: 5,
  },
  {
    id: 'd2',
    href: './d2.html',
    tab: '对齐实验',
    tabEn: 'Alignment lab',
    title: '对齐实验',
    titleEn: 'Alignment lab',
    rail: '对齐实验',
    railEn: 'Alignment lab',
    icon: AlignHorizontalDistributeCenter,
    seed: 11,
  },
  {
    id: 'd3',
    href: './d3.html',
    tab: '匹配对照',
    tabEn: 'Matching comparison',
    title: '匹配与回退',
    titleEn: 'Matching and fallback',
    rail: '匹配与回退',
    railEn: 'Matching and fallback',
    icon: GitCompareArrows,
    seed: 13,
  },
];

function storedSidebarOpen() {
  const saved = localStorage.getItem(SIDEBAR_KEY);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  return window.matchMedia('(min-width: 1051px)').matches;
}

export default function AppShell({ page, Page, lesson }) {
  const prefs = usePrefs();
  const en = prefs.lang === 'en';
  const t = (text) => translate(text, prefs.lang);
  const meta = PAGES.find((item) => item.id === page) || PAGES[0];

  const [sidebarOpen, setSidebarOpen] = useState(storedSidebarOpen);
  const [overlay, setOverlay] = useState('none');
  const [explanationSection, setExplanationSection] = useState(null);
  const [bookmarked, setBookmarked] = useState(() => localStorage.getItem(BOOKMARK_KEY) === 'true');
  const [toast, setToast] = useState('');

  useEffect(() => {
    const title = en ? meta.titleEn : meta.title;
    const lessonTitle = en && lesson.titleEn ? lesson.titleEn : lesson.title;
    document.title = `${title} · ${lessonTitle}`;
  }, [en, lesson, meta]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const openPage = (event, id) => {
    if (id !== page) return;
    event.preventDefault();
    setOverlay('none');
    setExplanationSection(null);
  };

  const setSidebar = (next) => {
    setSidebarOpen(next);
    try { localStorage.setItem(SIDEBAR_KEY, String(next)); } catch { /* 隐私模式下忽略 */ }
  };

  const toggleSidebar = () => setSidebar(!sidebarOpen);
  const closeSidebar = () => setSidebar(false);

  const toggleExplain = (section = null) => {
    if (overlay === 'explain' && section === null) {
      setOverlay('none');
      return;
    }
    setExplanationSection(section);
    setOverlay('explain');
  };

  const toggleSettings = () => {
    setOverlay(overlay === 'settings' ? 'none' : 'settings');
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      const el = event.target;
      const tag = el && el.tagName ? el.tagName : '';
      const typing = el && el.isContentEditable
        || tag === 'TEXTAREA'
        || tag === 'SELECT'
        || (tag === 'INPUT' && !['range', 'checkbox', 'radio', 'button', 'submit'].includes(el.type));
      if (typing) return;

      const key = event.key.toLowerCase();
      if (event.ctrlKey && key === 'b') {
        event.preventDefault();
        toggleSidebar();
        return;
      }
      if (key === 'e') {
        event.preventDefault();
        toggleExplain();
        return;
      }
      if (key === 'v') {
        event.preventDefault();
        if (page !== 'd1') window.location.assign('./d1.html');
        else {
          setOverlay('none');
          setExplanationSection(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [overlay, page, sidebarOpen]);

  return (
    <div className="app-shell">
      <aside className="app-rail" aria-label={t('学习工具')}>
        <a
          className={`rail-link ${overlay === 'none' && page === 'd1' ? 'is-active' : ''}`}
          href="./d1.html"
          aria-label={t('首页')}
          title={t('首页')}
          onClick={(event) => openPage(event, 'd1')}
        >
          <Home size={20} />
        </a>
        <div className="rail-group">
          {PAGES.map((item) => {
            const Icon = item.icon;
            const active = overlay === 'none' && page === item.id;
            return (
              <a
                key={item.id}
                className={`rail-link ${active ? 'is-active' : ''}`}
                href={item.href}
                aria-label={en ? item.railEn : item.rail}
                title={en ? item.railEn : item.rail}
                aria-current={active ? 'page' : undefined}
                onClick={(event) => openPage(event, item.id)}
              >
                <Icon size={20} />
              </a>
            );
          })}
          <button
            className={`rail-link ${overlay === 'explain' ? 'is-active' : ''}`}
            type="button"
            aria-label={t('讲解')}
            title={t('讲解')}
            aria-pressed={overlay === 'explain'}
            onClick={() => toggleExplain()}
          >
            <BookOpen size={20} />
          </button>
        </div>
        <div className="rail-spacer" />
        <button
          className={`rail-link ${overlay === 'settings' ? 'is-active' : ''}`}
          type="button"
          aria-label={t('设置')}
          title={t('设置')}
          aria-pressed={overlay === 'settings'}
          onClick={() => toggleSettings()}
        >
          <Settings size={19} />
        </button>
      </aside>

      <div className="app-workspace">
        {overlay === 'settings' ? (
          <header className="topbar topbar--settings">
            <span className="settings-topbar-title">{t('设置')}</span>
          </header>
        ) : (
          <header className="topbar">
            <div className="topbar-left">
              <button
                className="icon-button"
                type="button"
                aria-label={t('切换侧边栏')}
                aria-expanded={sidebarOpen}
                onClick={() => toggleSidebar()}
              >
                <PanelLeft size={17} />
              </button>
              <span className="header-separator" />
              <nav className="breadcrumb" aria-label={t('面包屑')}>
                <span>{t('算法')}</span>
                <span>/</span>
                <span>{t('字符串算法')}</span>
                <span>/</span>
                <strong>{en ? meta.titleEn : meta.title}</strong>
              </nav>
            </div>
            <div className="view-tabs" role="tablist" aria-label={t('课程视图')}>
              {PAGES.map((item) => {
                const Icon = item.icon;
                const active = overlay === 'none' && page === item.id;
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    role="tab"
                    aria-selected={active}
                    className={active ? 'is-active' : ''}
                    onClick={(event) => openPage(event, item.id)}
                  >
                    {active && <InkOutline radius={7} seed={item.seed} />}
                    <Icon size={14} />
                    {en ? item.tabEn : item.tab}
                  </a>
                );
              })}
              <button
                type="button"
                role="tab"
                aria-selected={overlay === 'explain'}
                className={overlay === 'explain' ? 'is-active' : ''}
                onClick={() => toggleExplain()}
              >
                {overlay === 'explain' && <InkOutline radius={7} seed={9} />}
                <BookOpen size={14} />
                {t('讲解')}
              </button>
            </div>
            <div className="header-actions">
              <button
                className={`icon-button ${bookmarked ? 'is-bookmarked' : ''}`}
                type="button"
                aria-label={t('收藏')}
                aria-pressed={bookmarked}
                onClick={() => {
                  const next = !bookmarked;
                  setBookmarked(next);
                  localStorage.setItem(BOOKMARK_KEY, String(next));
                  setToast(next ? t('已收藏本课') : t('已取消收藏'));
                }}
              >
                {bookmarked ? <Check size={16} /> : <Bookmark size={16} />}
              </button>
              <button
                className="icon-button"
                type="button"
                aria-label={t('分享')}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(window.location.href);
                    setToast(t('链接已复制'));
                  } catch {
                    setToast(t('复制失败，请使用浏览器地址栏复制链接'));
                  }
                }}
              >
                <Share2 size={16} />
              </button>
            </div>
          </header>
        )}

        <div className="topic-body">
          {overlay !== 'settings' && (
            <Sidebar
              lesson={lesson}
              page={page}
              explaining={overlay === 'explain'}
              selectedSection={explanationSection}
              open={sidebarOpen}
              onClose={closeSidebar}
              onConcept={toggleExplain}
              onNavigate={() => { setOverlay('none'); setExplanationSection(null); }}
            />
          )}
          {sidebarOpen && overlay !== 'settings' && (
            <button className="sidebar-backdrop" type="button" aria-label={t('关闭本课导航')} onClick={closeSidebar} />
          )}

          <div className={`page-host ${overlay === 'none' ? '' : 'is-hidden'}`}>
            <Page active={overlay === 'none'} />
          </div>

          {overlay === 'explain' && <Explanation lesson={lesson} selectedSection={explanationSection} />}
          {overlay === 'settings' && <SettingsPage />}
        </div>
      </div>

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
