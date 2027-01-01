import { useId, useRef, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { LichessAccountControl } from '@/features/play-online/LichessAccountUI';
import { useDialogMotion } from '@/shared/components/useDialogMotion';
import { PlayerAvatar } from '@/shared/icons';
import { FriendActionIcon } from './MobileHomeArt';
import type { UnifiedGameItem } from './unifiedGames';
import {
  formatFriendStatus,
  sanitizeFriendUsername,
  useLocalFriends,
} from './useLocalFriends';
import styles from './MobileHomeFriends.module.css';

export function MobileHomeFriends({
  account,
  recentGames,
  onChallengeFriend,
  showActionCards = true,
  sheetOpen: controlledOpen,
  onSheetOpenChange,
}: {
  account: LichessAccountControl;
  recentGames: readonly UnifiedGameItem[];
  onChallengeFriend: (username?: string) => void;
  showActionCards?: boolean;
  sheetOpen?: boolean;
  onSheetOpenChange?: (open: boolean) => void;
}) {
  const uid = useId().replace(/:/g, '');
  const headingId = `${uid}-friends-heading`;
  const inputId = `${uid}-add-friend-input`;
  const signedIn = account.status === 'signed_in' && account.profile !== null;
  const selfUsername = account.profile?.username;
  const { friends, addFriend, removeFriend } = useLocalFriends(
    account.following,
    signedIn,
    selfUsername,
  );
  const [internalOpen, setInternalOpen] = useState(false);
  const sheetOpen = controlledOpen ?? internalOpen;
  const setSheetOpen = (next: boolean) => {
    setInternalOpen(next);
    onSheetOpenChange?.(next);
  };
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [shareNote, setShareNote] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { requestClose } = useDialogMotion(dialogRef, sheetOpen, () => {
    setSheetOpen(false);
    setError('');
  });

  if (!signedIn) return null;

  const existingIds = new Set(friends.map((f) => f.id));
  const selfKey = selfUsername?.trim().toLowerCase();
  const recentOpponents: string[] = [];
  const seenRecent = new Set<string>();
  for (const game of recentGames) {
    if (game.source !== 'lichess' || !game.opponent) continue;
    const valid = sanitizeFriendUsername(game.opponent);
    if (!valid) continue;
    const key = valid.toLowerCase();
    if (key === selfKey || existingIds.has(key) || seenRecent.has(key)) {
      continue;
    }
    seenRecent.add(key);
    recentOpponents.push(valid);
    if (recentOpponents.length >= 5) break;
  }

  function handleAddSubmit(event: React.FormEvent) {
    event.preventDefault();
    const result = addFriend(input);
    if (!result.ok) {
      setError(result.error ?? 'Invalid username.');
      return;
    }
    setInput('');
    setError('');
  }

  function handleAddChip(name: string) {
    const result = addFriend(name);
    if (!result.ok) {
      setError(result.error ?? 'Invalid username.');
      return;
    }
    setError('');
  }

  async function handleShareProfile() {
    const username = account.profile?.username;
    const url = username
      ? `https://lichess.org/@/${encodeURIComponent(username)}`
      : location.href;
    try {
      await navigator.clipboard.writeText(url);
      setShareNote('Profile link copied');
      window.setTimeout(() => setShareNote(''), 2400);
    } catch {
      setShareNote('Copy link from Profile');
      window.setTimeout(() => setShareNote(''), 2400);
    }
  }

  return (
    <section className={styles.section} aria-labelledby={headingId}>
      <div className={styles.head}>
        <div className={styles.headLeft}>
          <h2 id={headingId} className={styles.heading}>
            Friends
          </h2>
          {friends.length > 0 && (
            <small className={styles.count}>{friends.length}</small>
          )}
        </div>
        <button
          type="button"
          className={styles.viewAll}
          onClick={() => setSheetOpen(true)}
        >
          View All
        </button>
      </div>

      {!showActionCards && friends.length === 0 ? (
        <div className={styles.emptyRow}>
          <p>No friends added yet.</p>
          <button
            type="button"
            className={styles.emptyAddBtn}
            onClick={() => setSheetOpen(true)}
          >
            Add Friends
          </button>
        </div>
      ) : (
        <div
          className={styles.rail}
          aria-label="Friends list"
          data-home-carousel="true"
        >
          {friends.map((friend) => (
            <div className={styles.friendCard} key={friend.id}>
              <div className={styles.avatarWrap}>
                <PlayerAvatar
                  size={72}
                  radius={8}
                  className={styles.avatarImg}
                />
                {friend.online && (
                  <span className={styles.onlineDot} aria-label="Online" />
                )}
              </div>
              <strong className={styles.name}>
                {friend.title ? `${friend.title} ` : ''}
                {friend.username}
              </strong>
              <small className={styles.status}>
                {formatFriendStatus(friend)}
              </small>
              <button
                type="button"
                className={styles.challengeBtn}
                aria-label={`Challenge ${friend.username}`}
                onClick={() => onChallengeFriend(friend.username)}
              >
                Challenge
              </button>
            </div>
          ))}

          {showActionCards && (
            <>
              <button
                type="button"
                className={styles.actionCard}
                onClick={() => setSheetOpen(true)}
              >
                <span className={styles.actionArt}>
                  <FriendActionIcon kind="add" size={68} />
                </span>
                <strong className={styles.actionLabel}>Find Friends</strong>
              </button>

              <button
                type="button"
                className={styles.actionCard}
                onClick={() => onChallengeFriend()}
              >
                <span className={styles.actionArt}>
                  <FriendActionIcon kind="challenge" size={74} />
                </span>
                <strong className={styles.actionLabel}>Challenge</strong>
              </button>

              <button
                type="button"
                className={styles.actionCard}
                onClick={() => void handleShareProfile()}
              >
                <span className={styles.actionArt}>
                  <FriendActionIcon kind="share" size={68} />
                </span>
                <strong className={styles.actionLabel}>
                  {shareNote || 'Share Profile'}
                </strong>
              </button>
            </>
          )}
        </div>
      )}

      {sheetOpen && (
        <dialog
          ref={dialogRef}
          className="mobile-sheet"
          aria-label="Manage friends"
          onCancel={(event) => {
            event.preventDefault();
            requestClose();
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) requestClose();
          }}
        >
          <div className="mobile-sheet-handle" aria-hidden="true" />
          <section className={`mobile-sheet-actions ${styles.sheetBody}`}>
            <div className="mobile-sheet-header">
              <strong>Friends</strong>
              <button
                type="button"
                className="mobile-sheet-close"
                aria-label="Close friends"
                onClick={() => requestClose()}
              >
                <X />
              </button>
            </div>

            <form className={styles.addForm} onSubmit={handleAddSubmit}>
              <input
                id={inputId}
                type="text"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Lichess username"
                aria-label="Add friend Lichess username"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (error) setError('');
                }}
              />
              <button type="submit" className={styles.addSubmit}>
                <Plus size={18} aria-hidden="true" />
                Add
              </button>
            </form>

            {error && (
              <p className={styles.sheetError} role="alert">
                {error}
              </p>
            )}

            {friends.length > 0 ? (
              <div className={styles.savedList}>
                <small>All friends ({friends.length})</small>
                {friends.map((friend) => (
                  <div className={styles.savedRow} key={friend.id}>
                    <div className={styles.savedIdentity}>
                      <span className={styles.savedName}>
                        {friend.online && (
                          <span
                            className={styles.savedOnlineDot}
                            aria-hidden="true"
                          />
                        )}
                        <strong>
                          {friend.title ? `${friend.title} ` : ''}@
                          {friend.username}
                        </strong>
                      </span>
                      <small>{formatFriendStatus(friend)}</small>
                    </div>
                    <div className={styles.savedActions}>
                      <button
                        type="button"
                        className={styles.sheetChallengeBtn}
                        onClick={() => {
                          setSheetOpen(false);
                          onChallengeFriend(friend.username);
                        }}
                      >
                        Challenge
                      </button>
                      {friend.source === 'local' && (
                        <button
                          type="button"
                          className={styles.removeBtn}
                          aria-label={`Remove ${friend.username}`}
                          onClick={() => removeFriend(friend.username)}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className={styles.scopeHint}>
                No friends yet. Add a Lichess username above or follow players
                on Lichess to see them here.
              </p>
            )}

            {recentOpponents.length > 0 && (
              <div className={styles.suggestions}>
                <small>Recent Lichess opponents</small>
                <div className={styles.suggestionChips}>
                  {recentOpponents.map((name) => (
                    <button
                      key={name}
                      type="button"
                      className={styles.suggestionChip}
                      onClick={() => handleAddChip(name)}
                    >
                      <Plus size={14} aria-hidden="true" />
                      {name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!account.hasFollowScope && (
              <p className={styles.scopeHint}>
                Reconnect Lichess in Accounts to auto-sync players you follow.
              </p>
            )}
          </section>
        </dialog>
      )}
    </section>
  );
}
