import { createContext, useContext, type ReactNode } from 'react';
import type { ReviewWorkspaceProps } from './ReviewWorkspace';

const ReviewWorkspaceContext = createContext<ReviewWorkspaceProps | null>(null);

export function ReviewWorkspaceProvider({
  value,
  children,
}: {
  value: ReviewWorkspaceProps;
  children: ReactNode;
}) {
  return (
    <ReviewWorkspaceContext.Provider value={value}>
      {children}
    </ReviewWorkspaceContext.Provider>
  );
}

export function useReviewWorkspace(): ReviewWorkspaceProps {
  const ctx = useContext(ReviewWorkspaceContext);
  if (!ctx) {
    throw new Error(
      'useReviewWorkspace must be used inside a ReviewWorkspaceProvider',
    );
  }
  return ctx;
}

function mergeDefinedOverrides(
  base: ReviewWorkspaceProps,
  overrides: Partial<ReviewWorkspaceProps>,
): ReviewWorkspaceProps {
  const merged = { ...base };
  for (const key of Object.keys(overrides) as Array<
    keyof ReviewWorkspaceProps
  >) {
    const val = overrides[key];
    if (val !== undefined) {
      (merged as Record<string, unknown>)[key] = val;
    }
  }
  return merged;
}

/**
 * Resolves shared review workspace state from ReviewWorkspaceContext, allowing
 * screen-specific prop overrides (e.g. custom onNavigate) and direct prop
 * fixtures in isolated component unit tests.
 */
export function useResolvedReviewWorkspace(
  overrides?: Partial<ReviewWorkspaceProps>,
): ReviewWorkspaceProps {
  const ctx = useContext(ReviewWorkspaceContext);
  if (ctx) {
    return overrides ? mergeDefinedOverrides(ctx, overrides) : ctx;
  }
  if (overrides && overrides.nodes && overrides.review && overrides.mainline) {
    return overrides as ReviewWorkspaceProps;
  }
  throw new Error(
    'Review workspace components require ReviewWorkspaceProvider or full ReviewWorkspaceProps',
  );
}
