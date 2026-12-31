import type { BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import type { ImportedGame } from '@/shared/data';
import type { WatchRouteState } from '@/shared/lib/navigationTypes';
import { useWatchHub } from './useWatchHub';
import { MobileWatchBoard } from './MobileWatchBoard';
import {
  MobileWatchEventDetailView,
  MobileWatchEventsView,
  MobileWatchScheduleView,
  MobileWatchStreamersView,
  MobileWatchTvView,
} from './MobileWatchDirectory';
import { MobileWatchHub } from './MobileWatchHub';
import type { WatchTvChannelKey } from './watchTypes';

export function MobileWatchRouter({
  watchState,
  isActive,
  theme,
  boardSounds,
  onNavigate,
  onBack,
  onReviewGame,
}: {
  watchState?: WatchRouteState;
  isActive: boolean;
  theme: 'dark' | 'light';
  boardSounds?: BoardSoundsControl;
  onNavigate: (next: WatchRouteState, replace?: boolean) => void;
  onBack: () => void;
  onReviewGame: (pgn: string, entry: ImportedGame) => void;
}) {
  const section = watchState?.section ?? 'hub';
  const needsHubData =
    isActive &&
    (section === 'hub' ||
      section === 'events' ||
      section === 'streamers' ||
      section === 'schedule');
  const hub = useWatchHub(needsHubData);

  if (section === 'board') {
    const source = watchState?.source ?? 'tv';
    return (
      <MobileWatchBoard
        target={{
          source,
          tourId: watchState?.tourId,
          roundId: watchState?.roundId,
          gameId: watchState?.gameId,
          channel:
            (watchState?.channel as WatchTvChannelKey | undefined) ?? 'best',
        }}
        isActive={isActive}
        theme={theme}
        boardSounds={boardSounds}
        onBack={onBack}
        onSwitchTvChannel={(channel) =>
          onNavigate({ section: 'board', source: 'tv', channel }, true)
        }
        onReviewGame={onReviewGame}
      />
    );
  }

  if (section === 'events') {
    return (
      <MobileWatchEventsView
        hub={hub}
        isActive={isActive}
        onBack={onBack}
        onOpenEvent={(tourId, roundId) =>
          onNavigate({ section: 'event', tourId, roundId })
        }
      />
    );
  }

  if (section === 'event' && watchState?.tourId) {
    return (
      <MobileWatchEventDetailView
        tourId={watchState.tourId}
        roundId={watchState.roundId}
        isActive={isActive}
        onBack={onBack}
        onSwitchTour={(tourId) =>
          onNavigate({ section: 'event', tourId }, true)
        }
        onWatchBoard={(tourId, roundId, gameId) =>
          onNavigate({
            section: 'board',
            source: 'broadcast',
            tourId,
            roundId,
            gameId,
          })
        }
      />
    );
  }

  if (section === 'tv') {
    return (
      <MobileWatchTvView
        initialChannel={
          (watchState?.channel as WatchTvChannelKey | undefined) ?? 'best'
        }
        isActive={isActive}
        onBack={onBack}
        onWatchTvChannel={(channel) =>
          onNavigate({ section: 'board', source: 'tv', channel })
        }
        onWatchGame={(gameId, channel) =>
          onNavigate({ section: 'board', source: 'game', gameId, channel })
        }
      />
    );
  }

  if (section === 'streamers') {
    return <MobileWatchStreamersView hub={hub} onBack={onBack} />;
  }

  if (section === 'schedule') {
    return (
      <MobileWatchScheduleView
        hub={hub}
        onBack={onBack}
        onOpenEvent={(tourId, roundId) =>
          onNavigate({ section: 'event', tourId, roundId })
        }
      />
    );
  }

  return (
    <MobileWatchHub
      hub={hub}
      onOpenEvents={() => onNavigate({ section: 'events' })}
      onOpenEvent={(tourId, roundId) =>
        onNavigate({ section: 'event', tourId, roundId })
      }
      onOpenTv={(channel = 'best') => onNavigate({ section: 'tv', channel })}
      onOpenStreamers={() => onNavigate({ section: 'streamers' })}
      onOpenSchedule={() => onNavigate({ section: 'schedule' })}
      onWatchGame={(gameId, channel) =>
        onNavigate({ section: 'board', source: 'game', gameId, channel })
      }
    />
  );
}
