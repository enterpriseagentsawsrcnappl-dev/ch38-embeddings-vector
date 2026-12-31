import { describe, expect, it } from 'vitest';
import { GLOSSARY } from './glossary';
import { QUESTIONS } from './quizzes';
import { TOOLS } from './tools';
import { ACCEPTANCE, IMPLEMENTED, NOT_IMPLEMENTED_OR_NOT_EXERCISED } from './about';
import { LAYOUT } from './codeExplainer';

describe('glossary', () => {
  it('has at least 12 entries, each with a term, definition and location', () => {
    expect(GLOSSARY.length).toBeGreaterThanOrEqual(12);
    for (const t of GLOSSARY) {
      expect(t.term.trim()).not.toBe('');
      expect(t.definition.trim()).not.toBe('');
      expect(t.where.trim()).not.toBe('');
    }
  });

  it('has unique terms', () => {
    const names = GLOSSARY.map((t) => t.term);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe('check my understanding', () => {
  it('has at least 7 questions with 4 options each', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(7);
    for (const q of QUESTIONS) expect(q.options).toHaveLength(4);
  });

  it('has exactly one correct answer index inside the options', () => {
    for (const q of QUESTIONS) {
      expect(Number.isInteger(q.answer)).toBe(true);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(q.options.length);
      const correct = q.options.filter((_, i) => i === q.answer);
      expect(correct).toHaveLength(1);
    }
  });

  it('gives an explanation for every question', () => {
    for (const q of QUESTIONS) expect(q.explanation.length).toBeGreaterThan(20);
  });
});

describe('about and tools content', () => {
  it('lists implemented items, the README not-exercised list and four acceptance criteria with a status', () => {
    expect(IMPLEMENTED.length).toBeGreaterThan(0);
    expect(NOT_IMPLEMENTED_OR_NOT_EXERCISED).toHaveLength(7);
    expect(ACCEPTANCE).toHaveLength(4);
    for (const c of ACCEPTANCE) expect(c.status).toMatch(/met|not exercised/);
  });

  it('has no Azure, Redis, OpenTelemetry or LangChain entries', () => {
    const text = JSON.stringify({ TOOLS, IMPLEMENTED, GLOSSARY, LAYOUT }).toLowerCase();
    for (const banned of ['azure', 'redis', 'opentelemetry', 'langchain']) {
      expect(text).not.toContain(banned);
    }
  });

  it('describes every tool with a version and a role', () => {
    expect(TOOLS.length).toBeGreaterThanOrEqual(10);
    for (const t of TOOLS) {
      expect(t.version.trim()).not.toBe('');
      expect(t.role.trim()).not.toBe('');
    }
  });

  it('explains the code file by file with excerpts', () => {
    expect(LAYOUT.length).toBeGreaterThanOrEqual(8);
    for (const f of LAYOUT) expect(f.excerpt.length).toBeGreaterThan(0);
  });
});
