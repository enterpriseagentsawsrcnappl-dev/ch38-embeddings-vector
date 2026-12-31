import { ACCEPTANCE, IMPLEMENTED, NOT_IMPLEMENTED_OR_NOT_EXERCISED, PRD_FILE, PRD_PATH, PURPOSE } from '../../content/about';
import { PageHeader } from '../PageHeader';

export function AboutPage() {
  return (
    <>
      <PageHeader eyebrow="Knowledge Base" title="About this project"
        subtitle="What the project is for, what it implements, what it does not exercise, and the PRD acceptance criteria." />

      <section className="card" aria-labelledby="purpose-title">
        <h2 id="purpose-title">Purpose</h2>
        <p>{PURPOSE}</p>
        <p className="small">
          PRD: <code>{PRD_PATH}</code> (file <code>{PRD_FILE}</code>, PRD ID PRD-CH38-EMBEDDINGS-VECTOR). Ports: API 19038, Postgres 25038, UI 18038.
        </p>
      </section>

      <div className="grid grid-2">
        <section className="card" aria-labelledby="implemented-title">
          <h2 id="implemented-title">Implemented</h2>
          <ul className="check-list">
            {IMPLEMENTED.map((item) => <li key={item}><span className="tick" aria-hidden="true">✓</span>{item}</li>)}
          </ul>
        </section>
        <section className="card" aria-labelledby="not-implemented-title">
          <h2 id="not-implemented-title">Not exercised</h2>
          <p className="small muted">Quoted from the README "Not exercised" list.</p>
          <ul className="check-list cross">
            {NOT_IMPLEMENTED_OR_NOT_EXERCISED.map((item) => <li key={item}><span className="tick" aria-hidden="true">–</span>{item}</li>)}
          </ul>
        </section>
      </div>

      <section className="card" aria-labelledby="criteria-title">
        <h2 id="criteria-title">PRD acceptance criteria (section 8)</h2>
        <table className="table">
          <thead><tr><th>Criterion</th><th>Status</th><th>Evidence</th></tr></thead>
          <tbody>
            {ACCEPTANCE.map((c) => (
              <tr key={c.criterion}>
                <td>{c.criterion}</td>
                <td><span className={`pill ${c.status.startsWith('met') ? 'pill-good' : 'pill-warn'}`}>{c.status}</span></td>
                <td><code className="small">{c.evidence}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
