import { Component } from 'react';

// Catches render crashes and offers a reload instead of a blank page. Resets
// itself when the route changes.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) { return { error }; }

  componentDidCatch(error, info) { console.error('[roomie] render crash:', error, info); }

  componentDidUpdate(prev) {
    if (this.state.error && this.props.routeKey !== prev.routeKey) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="container empty" role="alert">
        <h1>Something went wrong</h1>
        <p>This page hit an unexpected error. Your data is safe.</p>
        <button className="btn" type="button" onClick={() => window.location.reload()}>Reload the page</button>
        {import.meta.env.DEV && <pre>{String(this.state.error.stack || this.state.error)}</pre>}
      </div>
    );
  }
}
