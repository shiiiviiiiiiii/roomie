import { Link } from 'react-router-dom';
import { useTitle } from '../lib/useTitle';
import { EmptyState } from '../components/ui';

export default function NotFound() {
  useTitle('Page not found');
  return (
    <div className="container page">
      <EmptyState title="This room doesn't exist" action={<Link to="/search" className="btn">Find a room</Link>}>
        The page may have moved, or the link is wrong.
      </EmptyState>
    </div>
  );
}
