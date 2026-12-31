import type { BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import type { ImportedGame } from '@/shared/data';
import type { WatchRouteState } from '@/shared/lib/navigationTypes';
import { useWatchHub } from './useWatchHub';
import { DesktopWatchHub } from './DesktopWatchHub';
import { DesktopWatchWorkspace } from './DesktopWatchWorkspace';
import type { WatchTvChannelKey } from './watchTypes';

export function DesktopWatchRouter({
  watchState,
  boardSounds,
  onNavigate,
  onBack,
  onRegisterFlip,
  onReviewGame,
}: {
  watchState?: WatchRouteState;
  boardSounds?: BoardSoundsControl;
  onNavigate: (next: WatchRouteState, replace?: boolean) => void;
  onBack: () => void;
  onRegisterFlip?: (fn: (() => void) | null) => void;
  onReviewGame: (pgn: string, entry: ImportedGame) => void;
}) {
  const section = watchState?.section ?? 'hub';
  const isWorkspace =
    section === 'board' || section === 'event' || section === 'tv';
  const hub = useWatchHub(!isWorkspace);

  if (isWorkspace) {
    const source =
      watchState?.source ?? (section === 'event' ? 'broadcast' : 'tv');
    return (
      <DesktopWatchWorkspace
        target={{
          source,
          tourId: watchState?.tourId,
          roundId: watchState?.roundId,
          gameId: watchState?.gameId,
          channel:
            (watchState?.channel as WatchTvChannelKey | undefined) ?? 'best',
        }}
        boardSounds={boardSounds}
        onBack={onBack}
        onSwitchTarget={(next) =>
          onNavigate(
            {
              section: 'board',
              source: next.source,
              tourId: next.tourId,
              roundId: next.roundId,
              gameId: next.gameId,
              channel: next.channel,
            },
            true,
          )
        }
        onRegisterFlip={onRegisterFlip}
        onReviewGame={onReviewGame}
      />
    );
  }

  return (
    <DesktopWatchHub
      hub={hub}
      section={section}
      onSelectSection={(next) => onNavigate({ section: next })}
      onOpenEvent={(tourId, roundId) =>
        onNavigate({
          section: 'event',
          source: 'broadcast',
          tourId,
          roundId,
        })
      }
      onOpenTv={(channel = 'best') =>
        onNavigate({ section: 'tv', source: 'tv', channel })
      }
      onWatchGame={(gameId, channel) =>
        onNavigate({
          section: 'board',
          source: 'game',
          gameId,
          channel,
        })
      }
    />
  );
}
