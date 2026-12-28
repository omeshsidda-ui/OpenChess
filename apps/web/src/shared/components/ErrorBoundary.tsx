import { Component, type ErrorInfo, type ReactNode } from 'react';

export interface ErrorBoundaryProps {
  children: ReactNode;
  /** Changing this key resets a caught error so the user can recover by navigating. */
  resetKey?: string | number;
  /** Optional handler to return to Home / clear the failed route without reloading. */
  onReturnHome?: () => void;
  /** Optional accessible heading override. */
  title?: string;
}

interface ErrorBoundaryState {
  error: unknown;
  prevResetKey: string | number | undefined;
}

export function isChunkLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const text = `${error.name} ${error.message}`;
  return (
    /ChunkLoadError/i.test(text) ||
    /Failed to fetch dynamically imported module/i.test(text) ||
    /Importing a module script failed/i.test(text) ||
    /error loading dynamically imported module/i.test(text) ||
    /Unable to preload CSS/i.test(text)
  );
}

/**
 * Crash-recovery boundary that renders zero wrapper DOM nodes on the happy path
 * so fixed-board geometry stays identical at 0 px.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    error: null,
    prevResetKey: this.props.resetKey,
  };

  static getDerivedStateFromError(error: unknown): Partial<ErrorBoundaryState> {
    return { error };
  }

  static getDerivedStateFromProps(
    props: ErrorBoundaryProps,
    state: ErrorBoundaryState,
  ): Partial<ErrorBoundaryState> | null {
    if (props.resetKey !== state.prevResetKey) {
      return { error: null, prevResetKey: props.resetKey };
    }
    return null;
  }

  componentDidCatch(_error: unknown, _info: ErrorInfo) {
    // Error state is rendered via getDerivedStateFromError; keep local and silent.
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleReturnHome = () => {
    this.setState({ error: null });
    if (this.props.onReturnHome) {
      this.props.onReturnHome();
      return;
    }
    const base = import.meta.env?.BASE_URL ?? './';
    try {
      window.location.assign(base);
    } catch {
      window.location.reload();
    }
  };

  render() {
    if (this.state.error === null) {
      return this.props.children;
    }

    const chunkError = isChunkLoadError(this.state.error);
    const heading =
      this.props.title ??
      (chunkError ? 'Unable to load this screen' : 'Something went wrong');
    const detail = chunkError
      ? 'OpenChess may have updated in the background or lost connection while loading this screen. Reload to continue.'
      : 'An unexpected error interrupted this screen. Your saved games and settings are safe.';

    return (
      <div
        role="alert"
        aria-live="assertive"
        style={{
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
          padding: '24px 16px',
          background: 'var(--canvas, #f4f3ef)',
          color: 'var(--ink, #292825)',
          fontFamily: 'var(--font-ui, system-ui, sans-serif)',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '420px',
            background: 'var(--surface, #fff)',
            border: '1px solid var(--line, #deddd9)',
            borderRadius: '14px',
            padding: '24px 20px',
            display: 'grid',
            gap: '14px',
          }}
        >
          <h1
            style={{
              margin: 0,
              fontSize: '1.15rem',
              lineHeight: 1.3,
              fontWeight: 700,
            }}
          >
            {heading}
          </h1>
          <p
            style={{
              margin: 0,
              fontSize: '0.95rem',
              lineHeight: 1.5,
              color: 'var(--ink-muted, #625f59)',
            }}
          >
            {detail}
          </p>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '10px',
              marginTop: '4px',
            }}
          >
            <button
              type="button"
              onClick={this.handleReload}
              style={{
                flex: '1 1 130px',
                minHeight: 'var(--touch-target, 44px)',
                padding: '10px 16px',
                borderRadius: 'var(--control-radius, 8px)',
                border: '1px solid var(--action-edge, #386325)',
                background: 'var(--action, #528533)',
                color: 'var(--on-action, #fff)',
                fontWeight: 700,
                fontSize: '0.95rem',
                cursor: 'pointer',
              }}
            >
              Reload
            </button>
            <button
              type="button"
              onClick={this.handleReturnHome}
              style={{
                flex: '1 1 130px',
                minHeight: 'var(--touch-target, 44px)',
                padding: '10px 16px',
                borderRadius: 'var(--control-radius, 8px)',
                border: '1px solid var(--line, #deddd9)',
                background: 'transparent',
                color: 'var(--ink, #292825)',
                fontWeight: 600,
                fontSize: '0.95rem',
                cursor: 'pointer',
              }}
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }
}
