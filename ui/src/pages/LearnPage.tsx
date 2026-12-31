import { useState } from 'react';
import { QUESTIONS } from '../content/quizzes';
import { PageHeader } from './PageHeader';

export function LearnPage() {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const total = QUESTIONS.length;
  const q = QUESTIONS[index];

  function choose(option: number) {
    if (picked !== null) return;
    setPicked(option);
    if (option === q.answer) setScore((s) => s + 1);
  }

  function next() {
    if (index + 1 >= total) {
      setFinished(true);
      return;
    }
    setIndex(index + 1);
    setPicked(null);
  }

  function restart() {
    setIndex(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
  }

  return (
    <>
      <PageHeader eyebrow="Learn" title="Check my understanding"
        subtitle={`${total} questions from this project's code and README. Each has one correct answer.`} />
      <div className="quiz-progress" aria-hidden="true">
        <div className="quiz-progress-fill" style={{ width: `${((finished ? total : index) / total) * 100}%` }} />
      </div>

      {finished ? (
        <section className="card score-card" aria-live="polite">
          <div className="score-ring"><span>{score}</span>/{total}</div>
          <h2>{score === total ? 'All correct' : `You got ${score} of ${total}`}</h2>
          <p className="muted">Re-read the code explainer for any question you missed.</p>
          <button type="button" className="btn btn-primary" onClick={restart}>Start again</button>
        </section>
      ) : (
        <section className="card" aria-labelledby="question-title">
          <p className="small muted">Question {index + 1} of {total}</p>
          <h2 id="question-title">{q.question}</h2>
          <ul className="option-list">
            {q.options.map((opt, i) => {
              const correct = picked !== null && i === q.answer;
              const wrong = picked === i && i !== q.answer;
              return (
                <li key={opt}>
                  <button type="button" className={`option ${correct ? 'option-correct' : ''} ${wrong ? 'option-wrong' : ''}`}
                    onClick={() => choose(i)} disabled={picked !== null} aria-pressed={picked === i}>
                    <span className="option-letter">{String.fromCharCode(65 + i)}</span>{opt}
                  </button>
                </li>
              );
            })}
          </ul>
          {picked !== null && (
            <div className="explain" role="status">
              <strong>{picked === q.answer ? 'Correct.' : 'Not quite.'}</strong> {q.explanation}
              <div className="explain-actions">
                <button type="button" className="btn btn-primary" onClick={next}>
                  {index + 1 >= total ? 'See score' : 'Next question'}
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </>
  );
}
