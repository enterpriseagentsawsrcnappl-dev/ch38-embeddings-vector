import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Icon, type IconName } from './icons';

export interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  end?: boolean;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

/** Left menu. The order here is the order on screen. Check My Understanding sits at the bottom. */
export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'project',
    label: 'Project',
    items: [
      { to: '/', label: 'Overview', icon: 'overview', end: true },
      { to: '/reference', label: 'API reference', icon: 'api' },
    ],
  },
  {
    id: 'knowledge',
    label: 'Knowledge Base',
    items: [
      { to: '/knowledge/glossary', label: 'Term glossary', icon: 'glossary' },
      { to: '/knowledge/about', label: 'About this Project', icon: 'about' },
      { to: '/knowledge/tools', label: 'Tools & Frameworks', icon: 'tools' },
      { to: '/knowledge/code', label: 'Code explainer', icon: 'code' },
    ],
  },
];

export const LEARN_ITEM: NavItem = { to: '/learn', label: 'Check My Understanding', icon: 'learn' };

export function AppShell() {
  const [navOpen, setNavOpen] = useState(false);
  const location = useLocation();
  const close = () => setNavOpen(false);
  const linkClass = ({ isActive }: { isActive: boolean }) => `nav-link ${isActive ? 'nav-link-active' : ''}`;

  return (
    <div className={`shell ${navOpen ? 'nav-open' : ''}`}>
      <aside className="sidebar" id="primary-nav" aria-label="Primary">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <Icon name="knowledge" size={20} />
          </span>
          <div>
            <strong>Embeddings &amp; Vectors</strong>
            <span className="brand-sub">Chapter 38 · pgvector</span>
          </div>
        </div>
        <nav aria-label="Main navigation" className="nav">
          {NAV_GROUPS.map((group) => (
            <div className="nav-group" key={group.id}>
              <p className="nav-label" id={`nav-${group.id}`}>{group.label}</p>
              <ul aria-labelledby={`nav-${group.id}`}>
                {group.items.map((item) => (
                  <li key={item.to}>
                    <NavLink to={item.to} end={item.end} className={linkClass} onClick={close}>
                      <Icon name={item.icon} />
                      <span>{item.label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="nav-footer">
          <hr className="nav-divider" />
          <NavLink to={LEARN_ITEM.to} className={linkClass} onClick={close}>
            <Icon name={LEARN_ITEM.icon} />
            <span>{LEARN_ITEM.label}</span>
          </NavLink>
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <button type="button" className="btn btn-ghost btn-icon nav-toggle" aria-expanded={navOpen}
            aria-controls="primary-nav" onClick={() => setNavOpen((v) => !v)} aria-label="Toggle navigation">
            <Icon name="menu" />
          </button>
          <div className="topbar-meta">
            <span className="chip">Port 18038 UI · API 19038</span>
          </div>
        </header>
        <main id="main" className="content" key={location.pathname} tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
