import { useState } from 'react';
import { INDEX_FLOW, LAYOUT, REQUEST_FLOW, type FlowStep } from '../../content/codeExplainer';
import { PageHeader } from '../PageHeader';

type Tab = 'files' | 'flow';

function Steps({ steps }: { steps: FlowStep[] }) {
  return (
    <ol className="flow-steps">
      {steps.map((s, i) => (
        <li key={s.label} className="flow-step" style={{ animationDelay: `${i * 0.1}s` }}>
          <span className="flow-index">{i + 1}</span>
          <div><strong>{s.label}</strong><p className="small muted">{s.detail}</p></div>
        </li>
      ))}
    </ol>
  );
}

export function CodePage() {
  const [tab, setTab] = useState<Tab>('files');
  return (
    <>
      <PageHeader eyebrow="Knowledge Base" title="Code explainer"
        subtitle="The code layout file by file, and the request flow, with short excerpts from the real files." />
      <div className="tabbar" role="tablist" aria-label="Code explainer sections">
        <button role="tab" id="tab-files" aria-selected={tab === 'files'} aria-controls="panel-files"
          className={`tab ${tab === 'files' ? 'tab-active' : ''}`} onClick={() => setTab('files')}>File by file</button>
        <button role="tab" id="tab-flow" aria-selected={tab === 'flow'} aria-controls="panel-flow"
          className={`tab ${tab === 'flow' ? 'tab-active' : ''}`} onClick={() => setTab('flow')}>Request flow</button>
      </div>

      {tab === 'files' && (
        <div role="tabpanel" id="panel-files" aria-labelledby="tab-files" className="file-list">
          {LAYOUT.map((f) => (
            <article className="card" key={f.file}>
              <h2><code>{f.file}</code></h2>
              <p>{f.role}</p>
              <pre className="snippet"><code>{f.excerpt}</code></pre>
              <p className="small muted">{f.note}</p>
            </article>
          ))}
        </div>
      )}

      {tab === 'flow' && (
        <div role="tabpanel" id="panel-flow" aria-labelledby="tab-flow">
          <section className="card">
            <h2>POST /v1/embed</h2>
            <Steps steps={REQUEST_FLOW} />
          </section>
          <section className="card">
            <h2>POST /v1/documents</h2>
            <Steps steps={INDEX_FLOW} />
          </section>
        </div>
      )}
    </>
  );
}
