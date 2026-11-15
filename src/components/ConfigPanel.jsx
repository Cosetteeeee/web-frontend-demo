import { useEffect, useState } from 'react';
import { Dices, Play, SlidersHorizontal } from 'lucide-react';

export default function ConfigPanel({ config, presets, disabled, onApply, onRandom }) {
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
      setError('文本必须由 0–16 个大写英文字母 A–Z 组成');
      return;
    }
    if (!/^[A-Z]{1,10}$/.test(candidate.pattern)) {
      setError('模式串必须由 1–10 个大写英文字母 A–Z 组成');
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
    <section className="config-panel" aria-label="输入配置">
      <header className="panel-header">
        <div className="panel-title"><SlidersHorizontal size={15} />输入</div>
        {disabled && <span className="panel-note">暂停动画或退出测验后可修改</span>}
      </header>
      <div className="config-body">
        <div className="field-group">
          <span className="field-label">变体</span>
          <div className="segmented" role="tablist" aria-label="算法变体">
            <button type="button" role="tab" aria-selected={config.mode === 'correct'} disabled={disabled} onClick={() => apply({ mode: 'correct' })}>Correct</button>
            <button type="button" role="tab" aria-selected={config.mode === 'advanceI'} disabled={disabled} onClick={() => apply({ mode: 'advanceI' })}>advance i (bug)</button>
          </div>
        </div>
        <label className="field-group">
          <span className="field-label">文本</span>
          <input aria-label="要搜索的文本" value={text} disabled={disabled} maxLength={16} autoCapitalize="characters" spellCheck={false} placeholder="例如：ABABABACA" onChange={(event) => setText(event.target.value)} onKeyDown={onEnter} />
          <span className="field-help">0–16 个大写英文字母 A–Z（允许空文本）</span>
        </label>
        <label className="field-group">
          <span className="field-label">模式串</span>
          <input aria-label="要查找的模式串" value={pattern} disabled={disabled} maxLength={10} autoCapitalize="characters" spellCheck={false} placeholder="例如：ABABACA" onChange={(event) => setPattern(event.target.value)} onKeyDown={onEnter} />
          <span className="field-help">1–10 个大写英文字母 A–Z</span>
        </label>
        <p className="field-note">A–Z 限制用于保持画布清晰；KMP 可处理任何能判断相等的序列。</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="apply-row">
          <button className="icon-button" type="button" aria-label="生成一组重叠丰富的文本与模式串" title="生成一组重叠丰富的文本与模式串" disabled={disabled} onClick={onRandom}><Dices size={16} /></button>
          <button className="primary-button apply-button" type="button" disabled={disabled} onClick={() => apply()}><Play size={14} />应用</button>
        </div>
        <div className="field-group scenario-group">
          <span className="field-label">情景</span>
          <span className="field-help">选择预设，观察边界情况。</span>
          <div className="preset-list">
            {presets.map((preset) => (
              <button key={preset.id} type="button" className="preset-button" title={preset.description} disabled={disabled} onClick={() => onApply({ ...preset.config })}>{preset.label}</button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
