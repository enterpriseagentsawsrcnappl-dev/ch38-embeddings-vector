import { useMemo, useState } from 'react';
import { GLOSSARY } from '../../content/glossary';
import { PageHeader } from '../PageHeader';

export function GlossaryPage() {
  const [query, setQuery] = useState('');
  const terms = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GLOSSARY;
    return GLOSSARY.filter((t) => `${t.term} ${t.definition} ${t.where}`.toLowerCase().includes(q));
  }, [query]);

  return (
    <>
      <PageHeader eyebrow="Knowledge Base" title="Term glossary"
        subtitle={`${GLOSSARY.length} terms from this project, each with where it appears in the code.`} />
      <label className="field search-box">
        <span>Filter terms</span>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. cosine, Bedrock, dimension" />
      </label>
      <p className="muted small">Showing {terms.length} of {GLOSSARY.length}</p>
      <div className="term-grid">
        {terms.map((t, i) => (
          <article className="card term-card" key={t.term} style={{ animationDelay: `${i * 0.03}s` }}>
            <h2>{t.term}</h2>
            <p>{t.definition}</p>
            <p className="where"><span className="muted small">Where: </span><code>{t.where}</code></p>
          </article>
        ))}
      </div>
    </>
  );
}
