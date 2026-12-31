import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest, ApiError } from '../api/client';
import type { EmbedResult, ProviderInfo } from '../api/types';
import { BucketChart, ComponentBars, PipelineDiagram, StatusCard, type PipelineNode } from '../components/infographics';
import { PageHeader } from './PageHeader';

export const SAMPLE_TEXT = 'Meal allowance during travel is capped at 75 USD per day. Keep itemised receipts.';

export const PIPELINE: PipelineNode[] = [
  { id: 'text', label: 'Text', detail: 'request body' },
  { id: 'mask', label: 'Mask', detail: 'email, card, phone' },
  { id: 'embed', label: 'Embed', detail: 'configured provider' },
  { id: 'check', label: 'Check', detail: 'dimensions match' },
  { id: 'store', label: 'pgvector', detail: 'cosine search' },
];

export function OverviewPage() {
  const [provider, setProvider] = useState<ProviderInfo | null>(null);
  const [store, setStore] = useState<string>('unknown');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [text, setText] = useState(SAMPLE_TEXT);
  const [result, setResult] = useState<EmbedResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [embedError, setEmbedError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiRequest<ProviderInfo>('/v1/meta/provider'),
      apiRequest<{ store: string }>('/health/ready'),
    ])
      .then(([info, ready]) => {
        if (cancelled) return;
        setProvider(info);
        setStore(ready.store);
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : 'API unavailable');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function onEmbed(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setEmbedError(null);
    try {
      const out = await apiRequest<EmbedResult>('/v1/embed', { method: 'POST', body: JSON.stringify({ text }) });
      setResult(out);
    } catch (e) {
      setResult(null);
      setEmbedError(e instanceof ApiError ? `${e.code}: ${e.message}` : 'The embedding request failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Chapter 38 · Semantic memory"
        title="Embeddings and vector helpers"
        subtitle="Choose an embedding provider from configuration, embed a text, and see the vector summary. Offline by default: no cloud call is made."
      />

      {loadError && <p role="alert" className="banner banner-bad">API unavailable: {loadError}</p>}

      <section className="status-grid" aria-label="Provider status">
        <StatusCard label="Provider in use" value={provider?.provider ?? '…'}
          hint={provider?.note ?? 'Reading /v1/meta/provider'} tone={provider?.deterministic ? 'good' : 'info'} />
        <StatusCard label="Model" value={provider?.model ?? '…'} hint="Stored with every vector" />
        <StatusCard label="Dimensions" value={provider ? String(provider.dimensions) : '…'} hint="Must match the pgvector column" />
        <StatusCard label="Deterministic" value={provider ? (provider.deterministic ? 'yes' : 'no') : '…'}
          hint="Same text, same vector" tone={provider?.deterministic ? 'good' : 'warn'} />
        <StatusCard label="Vector store" value={store} hint="memory for tests, pgvector in compose" />
      </section>

      <section className="card" aria-labelledby="pipeline-title">
        <div className="card-head"><h2 id="pipeline-title">Embedding pipeline</h2><span className="chip">animated</span></div>
        <PipelineDiagram nodes={PIPELINE} activeId={busy ? 'embed' : result ? 'check' : undefined} />
      </section>

      <section className="card" aria-labelledby="embed-title">
        <div className="card-head"><h2 id="embed-title">Embed a text</h2></div>
        <form onSubmit={onEmbed} className="embed-form">
          <label className="field">
            <span>Text (up to 2000 characters, synthetic data only)</span>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={2000} />
          </label>
          <button type="submit" className="btn btn-primary" disabled={busy || text.trim().length === 0}>
            {busy ? 'Embedding…' : 'Embed text'}
          </button>
        </form>
        {embedError && <p role="alert" className="banner banner-bad">{embedError}</p>}

        {result && (
          <div className="embed-result" aria-live="polite">
            <p className="banner banner-good">
              Provider in use: <strong>{result.provider}</strong> ({result.model}), {result.deterministic ? 'deterministic' : 'managed model'}, {result.dimensions} dimensions
            </p>
            <div className="summary-grid">
              <StatusCard label="L2 norm" value={result.norm.toFixed(4)} hint="1.0 means normalised" tone="good" />
              <StatusCard label="Non-zero" value={`${result.nonzero} / ${result.dimensions}`} hint="components that carry weight" />
              <StatusCard label="Smallest" value={result.min_value.toFixed(4)} hint="lowest component" />
              <StatusCard label="Largest" value={result.max_value.toFixed(4)} hint="highest component" />
            </div>
            <div className="summary-split">
              <div>
                <h3>Energy by slice</h3>
                <BucketChart values={result.buckets} />
              </div>
              <div>
                <h3>First components</h3>
                <ComponentBars values={result.head} />
              </div>
            </div>
            <p className="small muted">Masked text that was embedded: <code>{result.masked_text}</code></p>
          </div>
        )}
      </section>

      <section className="card" aria-labelledby="routes-title">
        <div className="card-head"><h2 id="routes-title">Routes used on this page</h2><a href="/docs">Open Swagger UI</a></div>
        <ul className="route-chips">
          <li><code>GET /v1/meta/provider</code></li>
          <li><code>GET /health/ready</code></li>
          <li><code>POST /v1/embed</code></li>
        </ul>
      </section>
    </>
  );
}
