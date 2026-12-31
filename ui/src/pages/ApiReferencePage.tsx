import { useEffect, useMemo, useState } from 'react';
import { listOperations, type Operation, type OpenApiDocument } from '../lib/openapi';
import { PageHeader } from './PageHeader';

/** Loads the API's own OpenAPI document through the UI proxy (/openapi.json is forwarded to the API). */
export async function fetchOpenApi(): Promise<OpenApiDocument> {
  const response = await fetch('/openapi.json', { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`openapi.json returned HTTP ${response.status}`);
  return (await response.json()) as OpenApiDocument;
}

export function groupByTag(ops: Operation[]): Map<string, Operation[]> {
  const groups = new Map<string, Operation[]>();
  for (const op of ops) {
    const tag = op.tags[0] ?? 'untagged';
    groups.set(tag, [...(groups.get(tag) ?? []), op]);
  }
  return groups;
}

export function ApiReferencePage() {
  const [ops, setOps] = useState<Operation[] | null>(null);
  const [title, setTitle] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchOpenApi()
      .then((doc) => {
        if (cancelled) return;
        setTitle(doc.info?.title ?? '');
        setOps(listOperations(doc));
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'OpenAPI document unavailable');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const groups = useMemo(() => (ops ? groupByTag(ops) : new Map<string, Operation[]>()), [ops]);

  return (
    <>
      <PageHeader
        eyebrow="Developer"
        title="API reference"
        subtitle="Every operation in the API, read from /openapi.json at run time. The same document drives Swagger UI."
        actions={<a className="btn btn-primary" href="/docs">Open Swagger UI</a>}
      />
      {error && <p role="alert" className="banner banner-bad">Could not load the API document: {error}</p>}
      {ops && (
        <p className="muted">{title}: <strong>{ops.length}</strong> operations in {groups.size} tags.</p>
      )}
      {[...groups.entries()].map(([tag, list]) => (
        <section className="card" key={tag} aria-labelledby={`tag-${tag}`}>
          <div className="card-head"><h2 id={`tag-${tag}`}>{tag}</h2><span className="chip">{list.length}</span></div>
          <ul className="op-list">
            {list.map((op) => (
              <li key={`${op.method} ${op.path}`} className="op-card">
                <div className="op-head">
                  <span className={`method method-${op.method.toLowerCase()}`}>{op.method}</span>
                  <code className="op-path">{op.path}</code>
                </div>
                <p className="op-summary">{op.summary}</p>
                <dl className="op-meta">
                  <dt>Request</dt><dd>{op.requestModel ?? 'none'}</dd>
                  <dt>Response</dt><dd>{op.responseModel ?? 'no body'}</dd>
                  <dt>Status</dt><dd>{op.statuses.join(', ')}</dd>
                </dl>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
