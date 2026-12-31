import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { QUESTIONS } from '../content/quizzes';
import { LearnPage } from './LearnPage';

describe('LearnPage (Check My Understanding)', () => {
  it('shows the first question with four options and reveals the explanation after a choice', async () => {
    const user = userEvent.setup();
    render(<LearnPage />);
    const first = QUESTIONS[0];
    expect(screen.getByRole('heading', { name: first.question })).toBeInTheDocument();
    expect(screen.getAllByRole('button').filter((b) => b.className.includes('option'))).toHaveLength(4);
    await user.click(screen.getByRole('button', { name: new RegExp(first.options[first.answer]) }));
    expect(screen.getByText(/Correct\./)).toBeInTheDocument();
    expect(screen.getByText(first.explanation)).toBeInTheDocument();
  });

  it('scores a wrong answer and finishes with a score', async () => {
    const user = userEvent.setup();
    render(<LearnPage />);
    for (const q of QUESTIONS) {
      const wrong = q.options.findIndex((_, i) => i !== q.answer);
      await user.click(screen.getByRole('button', { name: new RegExp(q.options[wrong]) }));
      await user.click(screen.getByRole('button', { name: /next question|see score/i }));
    }
    expect(screen.getByText(`You got 0 of ${QUESTIONS.length}`)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /start again/i }));
    expect(screen.getByText(`Question 1 of ${QUESTIONS.length}`)).toBeInTheDocument();
  });
});
