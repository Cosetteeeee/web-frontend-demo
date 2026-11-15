import { Search, X } from 'lucide-react';

export default function Sidebar({ navigation, query, onQuery, open, onClose }) {
  const normalized = query.trim().toLocaleLowerCase();
  return (
    <aside className={`course-sidebar ${open ? 'is-open' : ''}`} aria-label="算法课程目录">
      <div className="sidebar-search">
        <Search size={14} />
        <input aria-label="搜索课程..." placeholder="搜索课程..." value={query} onChange={(event) => onQuery(event.target.value)} />
        <button className="icon-button sidebar-close" type="button" aria-label="关闭课程目录" onClick={onClose}><X size={15} /></button>
      </div>
      <nav className="course-tree">
        {navigation.map((group) => {
          const items = group.items.filter((item) => item.toLocaleLowerCase().includes(normalized));
          if (!items.length) return null;
          return (
            <details key={group.label} open>
              <summary>{group.label}<span>{items.length}</span></summary>
              <div className="course-items">
                {items.map((item) => item === 'KMP 字符串匹配'
                  ? <span key={item} className="course-item is-current" aria-current="page">{item}</span>
                  : <span key={item} className="course-item">{item}</span>)}
              </div>
            </details>
          );
        })}
        {normalized && !navigation.some((group) => group.items.some((item) => item.toLocaleLowerCase().includes(normalized))) && <p className="empty-search">没有匹配的课程</p>}
      </nav>
    </aside>
  );
}
