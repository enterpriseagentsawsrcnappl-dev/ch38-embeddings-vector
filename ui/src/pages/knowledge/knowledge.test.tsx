import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { GLOSSARY } from '../../content/glossary';
import { TOOLS } from '../../content/tools';
import { AboutPage } from './AboutPage';
import { CodePage } from './CodePage';
import { GlossaryPage } from './GlossaryPage';
import { ToolsPage } from './ToolsPage';

describe('Knowledge Base pages', () => {
  it('glossary renders every term and filters by text', async () => {
    const user = userEvent.setup();
    render(<GlossaryPage />);
    for (const t of GLOSSARY) expect(screen.getByRole('heading', { name: t.term })).toBeInTheDocument();
    await user.type(screen.getByRole('searchbox'), 'cosine');
    expect(screen.getByRole('heading', { name: 'Cosine distance' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Feature hashing' })).not.toBeInTheDocument();
  });

  it('about page quotes the not-exercised list and shows acceptance status', () => {
    render(<AboutPage />);
    expect(screen.getByText(/Quoted from the README/)).toBeInTheDocument();
    expect(screen.getAllByText('met (offline test)')).toHaveLength(4);
    expect(screen.getAllByText(/PRD-CH38-EMBEDDINGS-VECTOR/).length).toBeGreaterThan(0);
  });

  it('tools page lists every tool and filters by group', async () => {
    const user = userEvent.setup();
    render(<ToolsPage />);
    expect(screen.getByRole('heading', { name: 'FastAPI' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Frontend' }));
    expect(screen.getByRole('heading', { name: 'Vite' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'FastAPI' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'All' }));
    expect(TOOLS.every((t) => t.name.length > 0)).toBe(true);
  });

  it('code explainer shows file excerpts and switches to the request flow tab', async () => {
    const user = userEvent.setup();
    render(<CodePage />);
    expect(screen.getByRole('heading', { name: 'app/llm.py' })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Request flow' }));
    expect(screen.getByRole('heading', { name: 'POST /v1/embed' })).toBeInTheDocument();
    expect(screen.getByText('Check all')).toBeInTheDocument();
  });
});
