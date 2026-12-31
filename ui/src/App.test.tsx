import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import App from './App';
import { NAV_GROUPS, LEARN_ITEM } from './components/AppShell';
import { PROVIDER_OFFLINE, READY_MEMORY, stubFetch } from './test/fetchStub';

const HEADINGS: Record<string, RegExp> = {
  '/': /embeddings and vector helpers/i,
  '/reference': /^api reference$/i,
  '/knowledge/glossary': /term glossary/i,
  '/knowledge/about': /about this project/i,
  '/knowledge/tools': /tools & frameworks/i,
  '/knowledge/code': /code explainer/i,
  '/learn': /check my understanding/i,
};

describe('routing and left menu', () => {
  it('the left menu lists Overview, API reference, the Knowledge Base items, then Check My Understanding last', () => {
    const labels = NAV_GROUPS.flatMap((g) => g.items.map((i) => i.label));
    expect(labels).toEqual([
      'Overview',
      'API reference',
      'Term glossary',
      'About this Project',
      'Tools & Frameworks',
      'Code explainer',
    ]);
    expect(LEARN_ITEM.label).toBe('Check My Understanding');
  });

  it.each(Object.entries(HEADINGS))('renders the page for %s', async (path, heading) => {
    stubFetch({ 'GET /v1/meta/provider': PROVIDER_OFFLINE, 'GET /health/ready': READY_MEMORY });
    render(
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>,
    );
    expect((await screen.findAllByRole('heading', { name: heading })).length).toBeGreaterThan(0);
  });

  it('shows a not-found page for unknown routes', () => {
    render(
      <MemoryRouter initialEntries={['/nope']}>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
  });
});
