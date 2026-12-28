import type { LichessColorPreference, LichessSeekPoolPreset } from './lichess';
import type { LichessAccountControl } from './LichessAccountUI';
import {
  OnlineFriendSetup,
  OnlineIncomingBanners,
  OnlineSignedOutCard,
  type LichessGameControl,
} from './playOnlineShared';
import '@/shared/styles/mobile-guided.css';
import '@/shared/styles/play-workspace.css';
import './lichess-online.css';

export interface OnlineSeekConfig {
  pool: LichessSeekPoolPreset;
  rated: boolean;
  colorPref: LichessColorPreference;
  subView: 'seek' | 'friend';
  friendUsername?: string;
}

export function MobilePlayOnlineSetup({
  account,
  game,
  config,
  onEnterLive,
  onPlayBots,
}: {
  account: LichessAccountControl;
  game: LichessGameControl;
  config: OnlineSeekConfig;
  onConfigChange?: (next: OnlineSeekConfig) => void;
  theme?: 'dark' | 'light';
  onEnterLive: () => void;
  onPlayBots: () => void;
}) {
  if (account.status !== 'signed_in' || !account.profile) {
    return (
      <div className="mobile-play-online-setup">
        <OnlineSignedOutCard
          account={account}
          cardClass="mobile-online-card"
          ctaClass="review-game mobile-online-cta"
          onPlayBots={onPlayBots}
        />
      </div>
    );
  }

  return (
    <div className="mobile-play-online-setup">
      {game.error && (
        <p className="lichess-inline-error" role="alert">
          {game.error}
        </p>
      )}

      <OnlineIncomingBanners
        account={account}
        game={game}
        onEnterLive={onEnterLive}
      />

      <OnlineFriendSetup
        key={config.friendUsername ?? ''}
        variant="mobile"
        game={game}
        initialUsername={config.friendUsername}
        onEnterLive={onEnterLive}
      />
    </div>
  );
}
