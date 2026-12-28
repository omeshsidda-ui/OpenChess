import { useRef, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { LichessAccountControl } from '@/features/play-online/LichessAccountUI';
import { Piece } from '@/shared/board/Piece';
import { useDialogMotion } from '@/shared/components/useDialogMotion';
import { FriendActionIcon } from './MobileHomeArt';
import type { UnifiedGameItem } from './unifiedGames';
import { formatFriendStatus, useLocalFriends } from './useLocalFriends';
import styles from './MobileHomeFriends.module.css';

export function MobileHomeFriends({
  account,
  recentGames,
  onChallengeFriend,
}: {
  account: LichessAccountControl;
  recentGames: readonly UnifiedGameItem[];
  onChallengeFriend: () => void;
}) {
  const signedIn = account.status === 'signed_in' && account.profile !== null;
  const { friends, localNames, addFriend, removeFriend } = useLocalFriends(
    account.following,
    signedIn,
  );
  const [sheetOpen, setSheetOpen] = useState(false);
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
  const recentOpponents = [
    ...new Set(
      recentGames
        .filter((g) => g.source === 'lichess' && g.opponent)
        .map((g) => g.opponent!)
        .filter((name) => !existingIds.has(name.toLowerCase())),
    ),
  ].slice(0, 5);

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
    <section
      className={styles.section}
      aria-labelledby="mobile-friends-heading"
    >
      <div className={styles.head}>
        <div className={styles.headLeft}>
          <h2 id="mobile-friends-heading" className={styles.heading}>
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

      <div
        className={styles.rail}
        aria-label="Friends list"
        data-home-carousel="true"
      >
        {friends.map((friend) => (
          <div className={styles.friendCard} key={friend.id}>
            <div className={styles.avatarWrap}>
              <span className={styles.avatarBox} aria-hidden="true">
                <Piece color="w" type="p" />
              </span>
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
              onClick={onChallengeFriend}
            >
              Challenge
            </button>
          </div>
        ))}

        <button
          type="button"
          className={styles.actionCard}
          onClick={() => setSheetOpen(true)}
        >
          <span className={styles.actionArt}>
            <FriendActionIcon kind="add" size={56} />
          </span>
          <strong className={styles.actionLabel}>Find Friends</strong>
        </button>

        <button
          type="button"
          className={styles.actionCard}
          onClick={onChallengeFriend}
        >
          <span className={styles.actionArt}>
            <FriendActionIcon kind="challenge" size={56} />
          </span>
          <strong className={styles.actionLabel}>Challenge</strong>
        </button>

        <button
          type="button"
          className={styles.actionCard}
          onClick={() => void handleShareProfile()}
        >
          <span className={styles.actionArt}>
            <FriendActionIcon kind="share" size={56} />
          </span>
          <strong className={styles.actionLabel}>
            {shareNote || 'Share Profile'}
          </strong>
        </button>
      </div>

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
                id="home-add-friend-input"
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

            {recentOpponents.length > 0 && (
              <div className={styles.suggestions}>
                <small>Recent Lichess opponents</small>
                <div className={styles.suggestionChips}>
                  {recentOpponents.map((name) => (
                    <button
                      key={name}
                      type="button"
                      className={styles.suggestionChip}
                      onClick={() => addFriend(name)}
                    >
                      <Plus size={14} aria-hidden="true" />
                      {name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {localNames.length > 0 && (
              <div className={styles.savedList}>
                <small>Saved on this device</small>
                {localNames.map((name) => (
                  <div className={styles.savedRow} key={name}>
                    <span>@{name}</span>
                    <button
                      type="button"
                      className={styles.removeBtn}
                      aria-label={`Remove ${name}`}
                      onClick={() => removeFriend(name)}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                ))}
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
