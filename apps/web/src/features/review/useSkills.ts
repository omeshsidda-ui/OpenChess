import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  reviewedSkills,
  type ReviewNode,
  type ReviewReport,
  type Skill,
  type SkillMoment,
} from '@openchess/review-engine';
import { db } from '@/shared/data/db';
import {
  claimSkills,
  skillDecisionKey,
  skillGameKey,
} from '@/shared/data/skillProgress';
import {
  setSkillEarningEnabled,
  useSkillEarningPreference,
} from '@/shared/lib/skillPreference';

export { setSkillEarningEnabled, useSkillEarningPreference };

const skills: readonly Skill[] = [
  'development',
  'castling',
  'opening',
  'fork',
  'pin',
  'hanging',
];

export function useSkills({
  nodes,
  report,
  book,
  finished,
  side,
  activeId,
  paused,
  onSkillEarned,
}: {
  nodes: readonly ReviewNode[];
  report: ReviewReport;
  book: ReadonlySet<string>;
  finished: boolean;
  side?: 'w' | 'b';
  activeId?: string;
  paused: boolean;
  onSkillEarned?: () => void;
}) {
  const { enabled, toggle } = useSkillEarningPreference();
  const onSkillEarnedRef = useRef(onSkillEarned);
  useLayoutEffect(() => {
    onSkillEarnedRef.current = onSkillEarned;
  }, [onSkillEarned]);
  const [identity, setIdentity] = useState<{
    nodes: typeof nodes;
    game: string;
  }>();
  const [storageError, setStorageError] = useState(false);
  const game = identity?.nodes === nodes ? identity.game : undefined;

  useEffect(() => {
    if (!finished || nodes.length < 2) return;
    let current = true;
    void skillGameKey(nodes)
      .then((key) => {
        if (current) setIdentity({ nodes, game: key });
      })
      .catch(() => {
        if (current) setStorageError(true);
      });
    return () => {
      current = false;
    };
  }, [finished, nodes]);

  const moments = useMemo(
    () => (finished ? reviewedSkills(nodes, report, book, side) : []),
    [finished, nodes, report, book, side],
  );
  const byMove = useMemo(() => {
    const result = new Map<string, SkillMoment[]>();
    for (const moment of moments) {
      const list = result.get(moment.nodeId);
      if (list) list.push(moment);
      else result.set(moment.nodeId, [moment]);
    }
    return result;
  }, [moments]);

  const counts = useLiveQuery(async () => {
    try {
      const pairs = await Promise.all(
        skills.map(
          async (skill) =>
            [
              skill,
              await db.skillCredits.where('skill').equals(skill).count(),
            ] as const,
        ),
      );
      return Object.fromEntries(pairs) as Record<Skill, number>;
    } catch {
      setStorageError(true);
    }
  }, []);
  const ledger = useLiveQuery(async () => {
    if (!game) return;
    try {
      const rows = await db.skillCredits.where('game').equals(game).toArray();
      return { game, claimed: new Set(rows.map(skillDecisionKey)) };
    } catch {
      setStorageError(true);
    }
  }, [game]);

  const claimed = ledger?.game === game ? ledger?.claimed : undefined;
  const current = activeId ? byMove.get(activeId) : undefined;
  useEffect(() => {
    if (paused || !enabled || !game || !current?.length || !claimed) return;
    const earned = current.filter(
      (moment) => !claimed.has(skillDecisionKey(moment)),
    );
    if (earned.length)
      void claimSkills(game, earned)
        .then(() => onSkillEarnedRef.current?.())
        .catch(() => setStorageError(true));
  }, [paused, enabled, game, current, claimed]);

  return useMemo(
    () => ({
      enabled,
      toggle,
      counts,
      storageError,
      byMove,
      current,
      moments,
      claimed,
      ready: finished,
    }),
    [
      enabled,
      toggle,
      counts,
      storageError,
      byMove,
      current,
      moments,
      claimed,
      finished,
    ],
  );
}

export type SkillsProgress = ReturnType<typeof useSkills>;
