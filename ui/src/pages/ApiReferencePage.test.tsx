import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import fixture from '../test/openapi.fixture.json';
import { stubFetch } from '../test/fetchStub';
import { ApiReferencePage } from './ApiReferencePage';

describe('ApiReferencePage', () => {
  it('renders every operation from the API document, with a Swagger link', async () => {
    stubFetch({});
    render(<MemoryRouter><ApiReferencePage /></MemoryRouter>);
    const paths = fixture.paths as Record<string, Record<string, { summary: string }>>;
    for (const [path, methods] of Object.entries(paths)) {
      for (const [method, op] of Object.entries(methods)) {
        const card = await screen.findByText(op.summary);
        const item = card.closest('li') as HTMLElement;
        expect(within(item).getByText(path)).toBeInTheDocument();
        expect(within(item).getByText(method.toUpperCase())).toBeInTheDocument();
      }
    }
    expect(screen.getByRole('link', { name: /open swagger ui/i })).toHaveAttribute('href', '/docs');
    expect(screen.getByText(/operations in/, { selector: 'p' })).toHaveTextContent('8 operations');
  });

  it('shows the request and response model names', async () => {
    stubFetch({});
    render(<MemoryRouter><ApiReferencePage /></MemoryRouter>);
    const summary = await screen.findByText(/Embed one text/);
    const item = summary.closest('li') as HTMLElement;
    expect(within(item).getByText('EmbedIn')).toBeInTheDocument();
    expect(within(item).getByText('EmbedOut')).toBeInTheDocument();
  });

  it('shows an error when the document cannot be loaded', async () => {
    const mock = stubFetch({});
    mock.mock.mockImplementation(async () => new Response('nope', { status: 503 }));
    render(<MemoryRouter><ApiReferencePage /></MemoryRouter>);
    expect(await screen.findByRole('alert')).toHaveTextContent(/503/);
  });
});
