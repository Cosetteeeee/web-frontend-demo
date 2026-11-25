import { Check, ChevronRight, History, X, XCircle } from 'lucide-react';
import { usePrefs } from '../prefs.js';
import { translate } from '../i18n.js';

export default function QuizPanel({ quiz, onAnswer, onNext, onExit, onReview, onRestart }) {
  const prefs = usePrefs();
  const en = prefs.lang === 'en';
  const t = (text) => translate(text, prefs.lang);
  if (quiz.completed) {
    return (
      <section className="quiz-panel quiz-result" aria-label={t('测验结果')}>
        <button className="icon-button quiz-close" type="button" aria-label={t('退出测验')} onClick={onExit}><X size={16} /></button>
        <span className="quiz-category">{t('完成')}</span>
        <h2>{quiz.score} / {quiz.questions.length}</h2>
        <p>{quiz.score === quiz.questions.length ? t('所有不变量都掌握正确。') : t('可以回看相关步骤，再试一组。')}</p>
        <div className="quiz-result-actions">
          <button className="secondary-button" type="button" onClick={onExit}>{t('返回动画')}</button>
          <button className="primary-button" type="button" onClick={onRestart}>{t('再来一组')}</button>
        </div>
      </section>
    );
  }

  const question = quiz.questions[quiz.index];
  const answered = quiz.selected !== null;
  return (
    <section className="quiz-panel" aria-label="KMP quiz">
      <div className="quiz-topline">
        <span>{quiz.index + 1} / {quiz.questions.length}</span>
        <span className="quiz-category">{en && question.categoryEn ? question.categoryEn : question.category}</span>
        <button className="review-button" type="button" aria-label={t('回看前面的步骤')} onClick={() => onReview(question.stepIndex)}><History size={13} />{t('回看')}</button>
        <button className="icon-button quiz-close" type="button" aria-label={t('退出测验')} onClick={onExit}><X size={16} /></button>
      </div>
      <h2>{en && question.questionEn ? question.questionEn : question.question}</h2>
      <div className="quiz-options">
        {(en && question.optionsEn ? question.optionsEn : question.options).map((option, index) => {
          const isAnswer = index === question.answer;
          const isSelected = index === quiz.selected;
          return (
            <button key={option} type="button" disabled={answered} className={`${answered && isAnswer ? 'is-correct' : ''} ${answered && isSelected && !isAnswer ? 'is-wrong' : ''}`} onClick={() => onAnswer(index)}>
              <span>{option}</span>
              {answered && isAnswer && <Check size={15} />}
              {answered && isSelected && !isAnswer && <XCircle size={15} />}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className="quiz-feedback">
          <p>{en && question.explanationEn ? question.explanationEn : question.explanation}</p>
          <button className="primary-button" type="button" onClick={onNext}>{quiz.index === quiz.questions.length - 1 ? t('查看结果') : t('下一题')}<ChevronRight size={14} /></button>
        </div>
      )}
    </section>
  );
}
