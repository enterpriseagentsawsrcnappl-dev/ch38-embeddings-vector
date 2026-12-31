import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { embedReply, PROVIDER_OFFLINE, READY_MEMORY, stubFetch } from '../test/fetchStub';
import { OverviewPage, SAMPLE_TEXT } from './OverviewPage';

describe('OverviewPage', () => {
  it('shows the offline provider in use by default', async () => {
    stubFetch({ 'GET /v1/meta/provider': PROVIDER_OFFLINE, 'GET /health/ready': READY_MEMORY });
    render(<MemoryRouter><OverviewPage /></MemoryRouter>);
    expect(await screen.findByText('offline')).toBeInTheDocument();
    expect(screen.getByText('offline-hash-v1')).toBeInTheDocument();
    expect(screen.getByText('256')).toBeInTheDocument();
    expect(screen.getByText('memory')).toBeInTheDocument();
  });

  it('embeds the text and shows the vector summary and the provider', async () => {
    const user = userEvent.setup();
    const { calls } = stubFetch({
      'GET /v1/meta/provider': PROVIDER_OFFLINE,
      'GET /health/ready': READY_MEMORY,
      'POST /v1/embed': embedReply(SAMPLE_TEXT),
    });
    render(<MemoryRouter><OverviewPage /></MemoryRouter>);
    await user.click(screen.getByRole('button', { name: /embed text/i }));
    await waitFor(() => expect(screen.getByText(/Provider in use:/)).toBeInTheDocument());
    expect(screen.getByText('1.0000')).toBeInTheDocument();
    expect(screen.getByText('12 / 256')).toBeInTheDocument();
    const post = calls.find((c) => c.method === 'POST');
    expect(post?.path).toBe('/v1/embed');
    expect(post?.headers.get('X-Account-Id')).toBe('ACC-DEMO-0001');
    expect(JSON.parse(post?.body ?? '{}')).toEqual({ text: SAMPLE_TEXT });
  });

  it('shows the API error code when embedding fails', async () => {
    const user = userEvent.setup();
    stubFetch({
      'GET /v1/meta/provider': PROVIDER_OFFLINE,
      'GET /health/ready': READY_MEMORY,
      'POST /v1/embed': { status: 502, body: { code: 'embedding_failed', message: 'bedrock down' } },
    });
    render(<MemoryRouter><OverviewPage /></MemoryRouter>);
    await user.click(screen.getByRole('button', { name: /embed text/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('embedding_failed: bedrock down');
  });

  it('reports when the API is unavailable', async () => {
    stubFetch({
      'GET /v1/meta/provider': { status: 503, body: { code: 'down', message: 'no api' } },
      'GET /health/ready': READY_MEMORY,
    });
    render(<MemoryRouter><OverviewPage /></MemoryRouter>);
    expect(await screen.findByText(/API unavailable/)).toBeInTheDocument();
  });
});
