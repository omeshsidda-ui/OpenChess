import type { ReviewNode, Skill, SkillMoment } from '@openchess/review-engine';
import { db } from './db';

export type SkillCredit = { game: string; decision: string; skill: Skill };

// Game IDs and PGN metadata can change when the same game is pasted or shared.
export async function skillGameKey(nodes: readonly ReviewNode[]) {
  const line = JSON.stringify([
    nodes[0].fen.split(' ').slice(0, 4).join(' '),
    ...nodes.slice(1).map((node) => node.uci),
  ]);
  if (!crypto.subtle) return line;
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(line),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

export async function claimSkills(
  game: string,
  moments: readonly SkillMoment[],
) {
  await db.skillCredits.bulkPut(
    moments.map(({ decision, skill }) => ({ game, decision, skill })),
  );
}

export function skillDecisionKey(
  moment: Pick<SkillMoment, 'skill' | 'decision'>,
) {
  return `${moment.skill} ${moment.decision}`;
}
