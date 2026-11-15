import { Check, ChevronRight, History, X, XCircle } from 'lucide-react';

export default function QuizPanel({ quiz, onAnswer, onNext, onExit, onReview, onRestart }) {
  if (quiz.completed) {
    return (
      <section className="quiz-panel quiz-result" aria-label="测验结果">
        <button className="icon-button quiz-close" type="button" aria-label="退出测验" onClick={onExit}><X size={16} /></button>
        <span className="quiz-category">完成</span>
        <h2>{quiz.score} / {quiz.questions.length}</h2>
        <p>{quiz.score === quiz.questions.length ? '所有不变量都掌握正确。' : '可以回看相关步骤，再试一组。'}</p>
        <div className="quiz-result-actions">
          <button className="secondary-button" type="button" onClick={onExit}>返回动画</button>
          <button className="primary-button" type="button" onClick={onRestart}>再来一组</button>
        </div>
      </section>
    );
  }

  const question = quiz.questions[quiz.index];
  const answered = quiz.selected !== null;
  return (
    <section className="quiz-panel" aria-label="KMP 测验">
      <div className="quiz-topline">
        <span>{quiz.index + 1} / {quiz.questions.length}</span>
        <span className="quiz-category">{question.category}</span>
        <button className="review-button" type="button" aria-label="回看前面的步骤" onClick={() => onReview(question.stepIndex)}><History size={13} />回看</button>
        <button className="icon-button quiz-close" type="button" aria-label="退出测验" onClick={onExit}><X size={16} /></button>
      </div>
      <h2>{question.question}</h2>
      <div className="quiz-options">
        {question.options.map((option, index) => {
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
          <p>{question.explanation}</p>
          <button className="primary-button" type="button" onClick={onNext}>{quiz.index === quiz.questions.length - 1 ? '查看结果' : '下一题'}<ChevronRight size={14} /></button>
        </div>
      )}
    </section>
  );
}
