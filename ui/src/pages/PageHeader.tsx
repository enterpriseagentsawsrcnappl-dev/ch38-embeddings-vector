import type { ReactNode } from 'react';

export function PageHeader({ eyebrow, title, subtitle, actions }: {
  eyebrow: string; title: string; subtitle: string; actions?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="subtitle">{subtitle}</p>
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}
