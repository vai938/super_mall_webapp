import { Component } from "react";

/** Catches render errors so one broken screen doesn't blank the whole app. */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) console.error(error, info);
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="shell py-16">
        <div role="alert" className="panel max-w-xl p-8">
          <h1 className="text-2xl font-bold">This page couldn&apos;t be displayed</h1>
          <p className="mt-2 text-ink-2">
            Something unexpected happened while showing this screen. Reload the page, or go back to the directory.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
              Reload page
            </button>
            <a href="/" className="btn btn-secondary">
              Go to the directory
            </a>
          </div>
        </div>
      </div>
    );
  }
}
