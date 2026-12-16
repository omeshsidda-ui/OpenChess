import { ChevronRight, ExternalLink, FileText } from 'lucide-react';
import './about-openchess.css';

const project = 'https://github.com/omeshsidda-ui/OpenChess';
const projectFile = (file: string) =>
  import.meta.env.DEV
    ? project + '/blob/main/' + file
    : import.meta.env.BASE_URL + file;
const links = {
  profile: {
    label: 'GitHub profile',
    href: 'https://github.com/omeshsidda-ui',
    external: true,
  },
  source: { label: 'Source Code', href: project, external: true },
  issues: {
    label: 'Report an Issue',
    href: project + '/issues',
    external: true,
  },
  notices: {
    label: 'Third-Party Licenses',
    href: projectFile('THIRD_PARTY_NOTICES.md'),
    external: import.meta.env.DEV,
  },
  license: {
    label: 'GPLv3 License',
    href: projectFile('LICENSE'),
    external: import.meta.env.DEV,
  },
  archive: {
    label: 'Build Source Archive',
    href: import.meta.env.BASE_URL + 'source.html',
    external: false,
  },
};

export function AboutLink({
  link,
  shortcut = false,
}: {
  link: keyof typeof links;
  shortcut?: boolean;
}) {
  const { href, label, external } = links[link];
  const Icon = external ? ExternalLink : FileText;
  return (
    <a
      className={shortcut ? 'pref' : 'about-openchess-link'}
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
    >
      {shortcut && <Icon aria-hidden="true" />}
      {label}
      {shortcut ? (
        <ChevronRight aria-hidden="true" />
      ) : (
        <Icon size={16} aria-hidden="true" />
      )}
    </a>
  );
}

export function AboutOpenChess() {
  return (
    <div className="about-openchess">
      <p className="about-openchess-summary">
        OpenChess is free and open source. Game Review runs in your browser and
        saves games on this device. Username imports contact the selected
        provider, and Lichess games may use cloud evaluations.
      </p>
      <section>
        <h3>Creator &amp; Maintainer</h3>
        <div className="about-openchess-card">
          <div className="about-openchess-creator">
            <strong>Omesh Sidda</strong>
            <p>
              18-year-old Computer Science &amp; Engineering (CSE) student
              creating and maintaining OpenChess.
            </p>
          </div>
          <AboutLink link="profile" />
        </div>
      </section>
      <section>
        <h3>Project &amp; Licenses</h3>
        <div className="about-openchess-card about-openchess-project">
          <AboutLink link="source" />
          <AboutLink link="issues" />
          <AboutLink link="notices" />
          <AboutLink link="license" />
          {!import.meta.env.DEV && <AboutLink link="archive" />}
        </div>
      </section>
      <p className="about-openchess-note">
        OpenChess is independent and unaffiliated with Chess.com or Lichess.
      </p>
    </div>
  );
}
