import { useEffect, useState } from 'react';
import { Check, Dices, SlidersHorizontal } from 'lucide-react';
import InkCard from './InkCard.jsx';
import InkRule from './InkRule.jsx';
import { usePrefs } from '../prefs.js';
import { translate } from '../i18n.js';

export default function ConfigPanel({ config, presets, disabled, onApply, onRandom }) {
  const prefs = usePrefs();
  const t = (text) => translate(text, prefs.lang);
  const [text, setText] = useState(config.text);
  const [pattern, setPattern] = useState(config.pattern);
  const [error, setError] = useState('');

  useEffect(() => {
    setText(config.text);
    setPattern(config.pattern);
    setError('');
  }, [config]);

  const apply = (next = {}) => {
    const candidate = { text, pattern, mode: config.mode, ...next };
    if (!/^[A-Z]{0,16}$/.test(candidate.text)) {
      setError(t('文本必须由 0–16 个大写英文字母 A–Z 组成'));
      return;
    }
    if (!/^[A-Z]{1,10}$/.test(candidate.pattern)) {
      setError(t('模式串必须由 1–10 个大写英文字母 A–Z 组成'));
      return;
    }
    setError('');
    onApply(candidate);
  };

  const onEnter = (event) => {
    if (event.key === 'Enter' && !disabled) {
      event.preventDefault();
      apply();
    }
  };

  return (
    <InkCard className="config-panel" aria-label={t('输入配置')} seed={57}>
      <header className="panel-header">
        <div className="panel-title"><SlidersHorizontal size={16} />{t('输入')}</div>
        {disabled && <span className="panel-note">{t('暂停动画或退出测验后可修改')}</span>}
      </header>
      <InkRule seed={43} />
      <div className="config-body">
        <div className="field-group">
          <span className="field-label">{t('变体')}</span>
          <div className="segmented" role="tablist" aria-label={t('变体')}>
            <button type="button" role="tab" aria-selected={config.mode === 'correct'} disabled={disabled} onClick={() => apply({ mode: 'correct' })}>Correct</button>
            <button type="button" role="tab" aria-selected={config.mode === 'advanceI'} disabled={disabled} onClick={() => apply({ mode: 'advanceI' })}>advance i (bug)</button>
          </div>
        </div>

        <label className="field-group">
          <span className="field-label">{t('文本')}</span>
          <input aria-label={t('要搜索的文本')} value={text} disabled={disabled} maxLength={16} autoCapitalize="characters" spellCheck={false} placeholder="例如：ABABABACA" onChange={(event) => setText(event.target.value)} onKeyDown={onEnter} />
          <span className="field-help">{t('0–16 个大写英文字母 A–Z（允许空文本）')}</span>
        </label>

        <label className="field-group">
          <span className="field-label">{t('模式串')}</span>
          <input aria-label={t('要查找的模式串')} value={pattern} disabled={disabled} maxLength={10} autoCapitalize="characters" spellCheck={false} placeholder="例如：ABABACA" onChange={(event) => setPattern(event.target.value)} onKeyDown={onEnter} />
          <span className="field-help">{t('1–10 个大写英文字母 A–Z')}</span>
        </label>

        <p className="field-note">{t('A–Z 限制只为保持画布清晰；KMP 可处理任何可判等序列。空模式串因各库返回值约定不同而不接受。')}</p>
        {error && <p className="form-error" role="alert">{error}</p>}

        <div className="apply-row">
          <button className="icon-button roll-button" type="button" aria-label={t('生成一组重叠丰富的文本与模式串')} title={t('生成一组重叠丰富的文本与模式串')} disabled={disabled} onClick={onRandom}><Dices size={16} /></button>
          <button className="primary-button apply-button" type="button" disabled={disabled} onClick={() => apply()}><Check size={14} />{t('应用')}</button>
        </div>

        <div className="config-divider" />

        <div className="field-group scenario-group">
          <span className="field-label">{t('情景')}</span>
          <span className="field-help">{t('选择预设，观察边界情况。')}</span>
          <div className="preset-list">
            {presets.map((preset) => (
              <button key={preset.id} type="button" className="preset-button" title={prefs.lang === 'en' && preset.descriptionEn ? preset.descriptionEn : preset.description} disabled={disabled} onClick={() => onApply({ ...preset.config })}>{prefs.lang === 'en' && preset.labelEn ? preset.labelEn : preset.label}</button>
            ))}
          </div>
        </div>
      </div>
    </InkCard>
  );
}
