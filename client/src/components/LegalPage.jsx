import { Children, cloneElement } from 'react';
import { useTitle } from '../lib/useTitle';

// Renders a legal document and builds its table of contents from the <h2>s.
export default function LegalPage({ title, children }) {
  useTitle(title);
  const toc = [];
  const body = Children.map(children, (child) => {
    if (!child || child.type !== 'h2') return child;
    const id = `section-${toc.length + 1}`;
    toc.push({ id, text: child.props.children });
    return cloneElement(child, { id });
  });
  return (
    <div className="container page legal">
      <nav className="legal-toc" aria-label="On this page">
        {toc.map((t) => <a key={t.id} href={`#${t.id}`}>{t.text}</a>)}
      </nav>
      <article className="legal-body">
        <h1>{title}</h1>
        {body}
      </article>
    </div>
  );
}
