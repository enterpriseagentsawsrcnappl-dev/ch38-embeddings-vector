import { useState } from 'react';
import { TOOLS, type ToolGroup } from '../../content/tools';
import { PageHeader } from '../PageHeader';

const GROUPS: ('All' | ToolGroup)[] = ['All', 'Backend', 'Data', 'Platform', 'Tests', 'Frontend'];

export function ToolsPage() {
  const [group, setGroup] = useState<'All' | ToolGroup>('All');
  const shown = group === 'All' ? TOOLS : TOOLS.filter((t) => t.group === group);
  return (
    <>
      <PageHeader eyebrow="Knowledge Base" title="Tools & frameworks"
        subtitle="Every tool, library and framework this project uses, with its version and role. Versions come from pyproject.toml, the UI lock file and the Dockerfiles." />
      <div className="chips" role="group" aria-label="Filter by group">
        {GROUPS.map((g) => (
          <button key={g} type="button" className={`filter-chip ${group === g ? 'filter-chip-active' : ''}`}
            aria-pressed={group === g} onClick={() => setGroup(g)}>{g}</button>
        ))}
      </div>
      <div className="tool-grid">
        {shown.map((t, i) => (
          <article className="card tool-card" key={t.name} style={{ animationDelay: `${i * 0.03}s` }}>
            <span className="pill pill-info">{t.group}</span>
            <h2>{t.name}</h2>
            <p className="mono small">{t.version}</p>
            <p>{t.role}</p>
            <p className="small muted">Used in <code>{t.usedIn}</code></p>
          </article>
        ))}
      </div>
    </>
  );
}
