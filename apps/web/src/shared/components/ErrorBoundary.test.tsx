import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ErrorBoundary, isChunkLoadError } from './ErrorBoundary';

describe('ErrorBoundary', () => {
  it('detects stale deploy / dynamic import chunk errors', () => {
    expect(
      isChunkLoadError(
        new TypeError('Failed to fetch dynamically imported module'),
      ),
    ).toBe(true);
    expect(
      isChunkLoadError(new Error('ChunkLoadError: Loading chunk 42 failed')),
    ).toBe(true);
    expect(
      isChunkLoadError(new Error('Importing a module script failed.')),
    ).toBe(true);
    expect(isChunkLoadError(new Error('Normal render bug'))).toBe(false);
    expect(isChunkLoadError('plain string')).toBe(false);
  });

  it('renders children directly with zero wrapper DOM on the happy path', () => {
    const html = renderToStaticMarkup(
      <ErrorBoundary resetKey="home">
        <main data-testid="board">ok</main>
      </ErrorBoundary>,
    );
    expect(html).toBe('<main data-testid="board">ok</main>');
  });

  it('captures render errors into an accessible recovery UI and resets on resetKey change', () => {
    const onReturnHome = vi.fn();
    const boundary = new ErrorBoundary({
      resetKey: 'route-a',
      onReturnHome,
      children: <div>ok</div>,
    });

    const nextState = ErrorBoundary.getDerivedStateFromError(
      new TypeError('Failed to fetch dynamically imported module'),
    );
    boundary.state = { ...boundary.state, ...nextState };

    const fallbackHtml = renderToStaticMarkup(<>{boundary.render()}</>);
    expect(fallbackHtml).toContain('role="alert"');
    expect(fallbackHtml).toContain('Unable to load this screen');
    expect(fallbackHtml).toContain('Reload');
    expect(fallbackHtml).toContain('Return Home');

    const resetPatch = ErrorBoundary.getDerivedStateFromProps(
      { resetKey: 'route-b', onReturnHome, children: <div>ok</div> },
      boundary.state,
    );
    expect(resetPatch).toEqual({ error: null, prevResetKey: 'route-b' });
  });
});
