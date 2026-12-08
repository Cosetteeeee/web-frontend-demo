import { useEffect, useRef } from 'react';
import { ScrollText, Trash2 } from 'lucide-react';
import InkCard from './InkCard.jsx';
import InkRule from './InkRule.jsx';

export default function LogPanel({ logs, onClear, t, en }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [logs]);

  return (
    <InkCard className="logs-panel" aria-label={t('运行日志')} seed={89}>
      <header className="panel-header">
        <div className="panel-title"><ScrollText size={16} />{t('日志')}</div>
        <button className="icon-button" type="button" aria-label={t('清空日志')} onClick={onClear}><Trash2 size={15} /></button>
      </header>
      <InkRule seed={67} />
      <div className={`logs-scroll ${logs.length === 0 ? 'is-empty' : ''}`} ref={scrollRef}>
        {logs.length === 0 ? (
          <div className="logs-empty">
            <ScrollText size={26} strokeWidth={1.5} aria-hidden="true" />
            <p>{t('点击播放查看执行日志')}</p>
          </div>
        ) : (
          <ol>
            {logs.map((log, index) => {
              const latest = index === logs.length - 1;
              return (
                <li key={`${log.step}-${log.phase}`} className={latest ? 'is-latest' : undefined}>
                  <span className="log-index">{index + 1}</span>
                  <span className="log-dot" aria-hidden="true" />
                  <p>{en ? (log.en || log.zh || log.label) : (log.zh || log.en || log.label)}</p>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </InkCard>
  );
}
