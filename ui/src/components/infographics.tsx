// SVG and CSS infographics. Animations are CSS only and stop under prefers-reduced-motion.
import type { CSSProperties } from 'react';

export interface PipelineNode {
  id: string;
  label: string;
  detail: string;
}

/** Horizontal flow of the embedding pipeline with a dot that travels along each link. */
export function PipelineDiagram({ nodes, activeId }: { nodes: PipelineNode[]; activeId?: string }) {
  const width = 960;
  const gap = width / nodes.length;
  return (
    <svg viewBox={`0 0 ${width} 150`} className="pipeline-svg" role="img"
      aria-label={`Pipeline: ${nodes.map((n) => n.label).join(' then ')}`}>
      {nodes.slice(0, -1).map((node, i) => {
        const x1 = gap * i + gap / 2 + 56;
        const x2 = gap * (i + 1) + gap / 2 - 56;
        return (
          <g key={`link-${node.id}`}>
            <line x1={x1} y1={60} x2={x2} y2={60} className="pipeline-link" />
            <circle r={5} cy={60} className="pipeline-dot" style={{ animationDelay: `${i * 0.5}s` } as CSSProperties}>
              <animate attributeName="cx" values={`${x1};${x2}`} dur="2.4s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
            </circle>
          </g>
        );
      })}
      {nodes.map((node, i) => {
        const cx = gap * i + gap / 2;
        const active = node.id === activeId;
        return (
          <g key={node.id} className={`pipeline-node ${active ? 'pipeline-node-active' : ''}`}
            style={{ animationDelay: `${i * 0.12}s` } as CSSProperties}>
            <rect x={cx - 62} y={32} width={124} height={56} rx={14} className="pipeline-box" />
            <text x={cx} y={56} textAnchor="middle" className="pipeline-label">{node.label}</text>
            <text x={cx} y={74} textAnchor="middle" className="pipeline-sub">{node.detail}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function StatusCard({ label, value, hint, tone = 'info' }: {
  label: string; value: string; hint: string; tone?: 'good' | 'warn' | 'info';
}) {
  return (
    <article className={`status-card status-${tone}`}>
      <p className="status-label">{label}</p>
      <p className="status-value">{value}</p>
      <p className="status-hint muted small">{hint}</p>
    </article>
  );
}

/** Bars for the 16 bucket sums of a vector. Heights grow from zero on mount. */
export function BucketChart({ values }: { values: number[] }) {
  const max = Math.max(...values, 1e-9);
  return (
    <div className="bucket-chart" role="img" aria-label={`Vector energy in ${values.length} slices`}>
      {values.map((v, i) => (
        <div key={i} className="bucket-col" title={`slice ${i + 1}: ${v.toFixed(4)}`}>
          <div className="bucket-bar" style={{ height: `${(v / max) * 100}%`, animationDelay: `${i * 0.04}s` } as CSSProperties} />
        </div>
      ))}
    </div>
  );
}

/** Signed bars for the first components of a vector, centred on zero. */
export function ComponentBars({ values }: { values: number[] }) {
  const max = Math.max(...values.map((v) => Math.abs(v)), 1e-9);
  return (
    <ol className="component-bars" aria-label="First vector components">
      {values.map((v, i) => (
        <li key={i} className="component-row">
          <span className="component-index">[{i}]</span>
          <span className="component-track">
            <span
              className={`component-fill ${v < 0 ? 'component-neg' : 'component-pos'}`}
              style={{ width: `${(Math.abs(v) / max) * 50}%`, [v < 0 ? 'right' : 'left']: '50%' } as CSSProperties}
            />
          </span>
          <span className="component-value">{v.toFixed(4)}</span>
        </li>
      ))}
    </ol>
  );
}
