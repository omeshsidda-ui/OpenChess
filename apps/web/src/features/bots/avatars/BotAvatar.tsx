import pip from '@/shared/coach/pip.svg';
import sunny from './sunny.svg';
import milo from './milo.svg';
import clara from './clara.svg';
import soren from './soren.svg';
import viktor from './viktor.svg';
import nadia from './nadia.svg';
import elena from './elena.svg';
import kael from './kael.svg';
import atlas from './atlas.svg';

const BOT_AVATARS: Record<string, string> = {
  sunny,
  pip,
  milo,
  clara,
  soren,
  viktor,
  nadia,
  elena,
  kael,
  atlas,
};

export function BotAvatar({
  botId,
  name,
  className,
}: {
  botId: string;
  name?: string;
  className?: string;
}) {
  const src = BOT_AVATARS[botId] ?? pip;
  return (
    <img
      src={src}
      alt={name ?? ''}
      aria-hidden={name ? undefined : true}
      className={className}
      width={96}
      height={110}
      decoding="async"
    />
  );
}
