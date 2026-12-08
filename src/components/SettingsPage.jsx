import { usePrefs, setPref } from '../prefs.js';
import InkCard from './InkCard.jsx';
import { translate } from '../i18n.js';

const LANGS = [{ id: 'en', label: 'English' }, { id: 'zh', label: '中文' }];
const BACKGROUNDS = [
  { id: 'white', label: '白色' },
  { id: 'grid', label: '网格' },
  { id: 'dots', label: '点阵' },
];
const SHORTCUTS = [
  {
    group: '播放控制',
    items: [
      ['播放 / 暂停', 'Space'],
      ['下一步', '→'],
      ['上一步', '←'],
      ['下一阶段', ']'],
      ['上一阶段', '['],
      ['重置', 'R'],
      ['加速', '+'],
      ['减速', '−'],
    ],
  },
  { group: '导航', items: [['构造 LPS 页', 'V'], ['讲解视图', 'E'], ['展开 / 收起侧栏', 'Ctrl+B']] },
];

export default function SettingsPage() {
  const prefs = usePrefs();
  const t = (text) => translate(text, prefs.lang);

  return (
    <main className="settings-page">
      <div className="settings-inner">
        <h1>{t('设置')}</h1>

        <section className="settings-section">
          <h2>{t('通用')}</h2>
          <InkCard className="settings-card">
          <div className="settings-row">
            <span className="settings-label">{t('语言')}</span>
            <div className="settings-seg" role="group" aria-label={t('语言')}>
              {LANGS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={prefs.lang === item.id ? 'is-active' : ''}
                  aria-pressed={prefs.lang === item.id}
                  onClick={() => setPref('lang', item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          </InkCard>
        </section>

        <section className="settings-section">
          <h2>{t('外观')}</h2>
          <InkCard className="settings-card">
          <div className="settings-row">
            <div className="settings-copy">
              <span className="settings-label">{t('背景')}</span>
              <span className="settings-help">{t('课程动画后面的背景')}</span>
            </div>
            <div className="settings-seg" role="group" aria-label={t('背景')}>
              {BACKGROUNDS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={prefs.background === item.id ? 'is-active' : ''}
                  aria-pressed={prefs.background === item.id}
                  onClick={() => setPref('background', item.id)}
                >
                  {t(item.label)}
                </button>
              ))}
            </div>
          </div>
          <div className="settings-row">
            <div className="settings-copy">
              <span className="settings-label">{t('日志面板')}</span>
              <span className="settings-help">{t('课程旁边的步骤记录')}</span>
            </div>
            <label className="settings-switch">
              <input
                type="checkbox"
                checked={prefs.showLogs}
                onChange={(event) => setPref('showLogs', event.target.checked)}
                aria-label={t('日志面板')}
              />
              <span aria-hidden="true" />
            </label>
          </div>
          </InkCard>
        </section>

        <section className="settings-section">
          <h2>{t('快捷键')}</h2>
          <p className="settings-lead">{t('导航与播放的快速按键。')}</p>
          <InkCard className="settings-card settings-card--keys">
            {SHORTCUTS.map((group) => (
              <div className="settings-keys" key={group.group}>
                <h3>{t(group.group)}</h3>
                <dl>
                  {group.items.map(([label, key]) => (
                    <div key={`${group.group}-${label}`}>
                      <dt>{t(label)}</dt>
                      <dd><kbd>{key}</kbd></dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </InkCard>
        </section>
      </div>
    </main>
  );
}
