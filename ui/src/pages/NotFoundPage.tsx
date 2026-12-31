import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="card empty-state">
      <h1>Page not found</h1>
      <p className="muted">Use the left menu to open a page.</p>
      <Link to="/">Back to Overview</Link>
    </section>
  );
}
