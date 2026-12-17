import {
  deleteFixtureFromCloud,
  deletePlayerFromCloud,
  deleteTeamFromCloud,
  deleteTransferFromCloud,
  isFirebaseConfigured,
  recheckCurrentAdmin,
  saveFixtureToCloud,
  saveMatchResultToCloud,
  savePlayerToCloud,
  saveSettingsToCloud,
  saveTeamToCloud,
  saveTransferToCloud,
  seedCloudFromSample,
  signInAdmin,
  signOutAdmin,
  subscribeLeagueData
} from './firebase.js';
import { ICONS, renderHeroWinterIllustration } from './icons.js';
import { createSnowfallController } from './snowfall.js';
import { renderWinterSceneBackdrop } from './winter-scene.js';

const winterSceneEl = document.getElementById('winter-scene');
if (winterSceneEl) {
  winterSceneEl.innerHTML = renderWinterSceneBackdrop();
}

const THEME_STORAGE_KEY = 'awh_theme_mode';
const SNOW_STORAGE_KEY = 'awh_snowfall_enabled';

function readStoredPref(key, fallback) {
  try {
    const val = localStorage.getItem(key);
    return val === null ? fallback : val;
  } catch {
    return fallback;
  }
}

function writeStoredPref(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage restriction in private browsing
  }
}

const initialTheme = readStoredPref(THEME_STORAGE_KEY, 'frost');
if (initialTheme === 'arctic') {
  document.documentElement.setAttribute('data-theme', 'arctic');
}

const snowfallController = createSnowfallController(document.getElementById('snowfall-canvas'));
const initialSnowPref = readStoredPref(SNOW_STORAGE_KEY, 'on');
if (initialSnowPref === 'off') {
  snowfallController.setEnabled(false);
}

const state = {
  activeTab: 'home',
  themeMode: initialTheme === 'arctic' ? 'arctic' : 'frost',
  snowEnabled: initialSnowPref !== 'off' && snowfallController.isEnabled(),
  fixtureStatusFilter: 'ALL',
  playerSearch: '',
  playerTeamFilter: 'ALL',
  playerPosFilter: 'ALL',
  isConfigured: isFirebaseConfigured(),
  isCloudSynced: false,
  isFallbackPreview: false,
  isLoading: true,
  isAdmin: false,
  adminEmail: null,
  pendingAdminUid: null,
  adminError: null,
  settings: {
    tournamentName: 'OSL Winter Championship',
    seasonLabel: 'Amazon Winter Hacks • Season 2026',
    tournamentStatus: 'League Stage Active',
    darkThemeEnabled: false
  },
  teams: [],
  players: [],
  fixtures: [],
  matchPlayerStats: [],
  transfers: [],
  modal: null
};

const appEl = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
const toastRoot = document.getElementById('toast-root');

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OSL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function teamById(id) {
  return state.teams.find((t) => t.id === id) || null;
}

function playerById(id) {
  return state.players.find((p) => p.id === id) || null;
}

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toastRoot.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3600);
}

function renderStatusPill(status) {
  const map = {
    LIVE: 'status-live',
    UPCOMING: 'status-upcoming',
    COMPLETED: 'status-completed',
    PENDING: 'status-pending',
    ACCEPTED: 'status-upcoming',
    DECLINED: 'status-declined'
  };
  return `<span class="status-pill ${map[status] || 'status-upcoming'}">${esc(status)}</span>`;
}

const TEAM_LOGO_BY_NAME = {
  'titans fc': 'assets/teams/Titans_FC.png',
  'bellari fc': 'assets/teams/Bellari_FC.png',
  'harath fc': 'assets/teams/Harath_FC.png',
  'olippil fc': 'assets/teams/Olippil_FC.png',
  'pulimala fc': 'assets/teams/Pulimala_FC.png'
};

const TEAM_LOGO_PRESETS = [
  { label: 'Titans FC', path: 'assets/teams/Titans_FC.png' },
  { label: 'Bellari FC', path: 'assets/teams/Bellari_FC.png' },
  { label: 'Harath FC', path: 'assets/teams/Harath_FC.png' },
  { label: 'Olippil FC', path: 'assets/teams/Olippil_FC.png' },
  { label: 'Pulimala FC', path: 'assets/teams/Pulimala_FC.png' }
];

function normalizeTeamName(name) {
  return String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function resolveTeamLogo(team) {
  const custom = String(team?.logoUrl || '').trim();
  if (custom && /^(https?:\/\/|\/|\.\/|assets\/)/i.test(custom)) {
    return custom;
  }
  const normalized = normalizeTeamName(team?.name);
  return TEAM_LOGO_BY_NAME[normalized] || null;
}

function renderTeamCrest(team, size = 'md') {
  const resolvedSize = size === true ? 'sm' : size === false ? 'md' : size;
  const sizeClass = resolvedSize === 'sm' ? 'team-crest-sm' : resolvedSize === 'lg' ? 'team-crest-lg' : '';
  const bg = team?.primaryColorHex || '#232F3E';
  const label = team?.badgeIcon ? String(team.badgeIcon) : initials(team?.name || 'FC');
  const logoSrc = resolveTeamLogo(team);

  if (logoSrc) {
    return `
      <div class="team-crest team-crest-logo ${sizeClass}" title="${esc(team?.name || 'Club')}">
        <img
          class="team-crest-img"
          src="${esc(logoSrc)}"
          alt="${esc(team?.name || 'Club')} crest"
          loading="lazy"
          onerror="this.style.display='none';if(this.nextElementSibling){this.nextElementSibling.style.display='grid';}"
        />
        <span class="team-crest-fallback" style="display:none;background:${esc(bg)}">${esc(label)}</span>
      </div>
    `;
  }

  return `<div class="team-crest ${sizeClass}" style="background:${esc(bg)}" title="${esc(team?.name || 'Club')}">${esc(label)}</div>`;
}

function renderTopNav() {
  const tabs = [
    { id: 'home', label: 'Home', icon: ICONS.home },
    { id: 'fixtures', label: 'Fixtures', icon: ICONS.calendar },
    { id: 'standings', label: 'Standings', icon: ICONS.trophy },
    { id: 'players', label: 'Players', icon: ICONS.users },
    { id: 'transfers', label: 'Transfers', icon: ICONS.swap }
  ];

  const syncLabel = !state.isConfigured
    ? 'Demo Mode'
    : state.isCloudSynced
      ? 'Live Sync'
      : state.isFallbackPreview
        ? 'Offline Preview'
        : 'Connecting...';

  return `
    <header class="top-nav">
      <div class="top-nav-inner">
        <div class="brand" data-nav="home" role="button" tabindex="0">
          <div class="brand-mark brand-mark-emblem">
            <img
              class="brand-logo-img"
              src="./assets/brand/osl-winter-mark.svg?v=winter2026"
              alt="OSL Championship Winter Emblem"
              width="34"
              height="34"
            />
          </div>
          <div style="min-width:0">
            <div class="brand-title">${esc(state.settings.tournamentName)}</div>
            <div class="brand-sub">Amazon Winter Hacks Edition</div>
          </div>
        </div>

        <nav class="desktop-tabs" aria-label="Primary">
          ${tabs
      .map(
        (t) =>
          `<button class="nav-tab-btn ${state.activeTab === t.id ? 'active' : ''}" data-nav="${t.id}">
                  ${t.icon}
                  <span>${esc(t.label)}</span>
                </button>`
      )
      .join('')}
        </nav>

        <div class="nav-actions">
          <button
            class="icon-toggle-btn ${state.snowEnabled ? 'active' : ''}"
            data-action="toggle-snow"
            title="${state.snowEnabled ? 'Pause snowfall' : 'Enable snowfall'}"
            aria-label="Toggle snowfall animation"
          >
            ${ICONS.snowflake}
          </button>
          <button
            class="icon-toggle-btn ${state.themeMode === 'arctic' ? 'active' : ''}"
            data-action="toggle-theme"
            title="${state.themeMode === 'arctic' ? 'Switch to Frost Light theme' : 'Switch to Arctic Night theme'}"
            aria-label="Toggle color theme"
          >
            ${state.themeMode === 'arctic' ? ICONS.sun : ICONS.moon}
          </button>
          <span class="sync-pill ${state.isCloudSynced ? 'live' : ''}" title="${esc(syncLabel)}">
            <span class="sync-dot"></span>
            <span class="sync-pill-text">${esc(syncLabel)}</span>
          </span>
          ${state.isAdmin
      ? `<button class="btn btn-secondary btn-sm" data-action="open-admin">${ICONS.unlock} Admin • ${esc(
        (state.adminEmail || 'Active').split('@')[0]
      )}</button>`
      : `<button class="btn btn-primary btn-sm" data-action="open-admin">${ICONS.lock} Admin</button>`
    }
        </div>
      </div>
    </header>
  `;
}

function renderBottomNav() {
  const tabs = [
    { id: 'home', label: 'Home', icon: ICONS.home },
    { id: 'fixtures', label: 'Fixtures', icon: ICONS.calendar },
    { id: 'standings', label: 'Standings', icon: ICONS.trophy },
    { id: 'players', label: 'Players', icon: ICONS.users },
    { id: 'transfers', label: 'Transfers', icon: ICONS.swap }
  ];
  return `
    <nav class="bottom-nav" aria-label="Mobile Navigation">
      ${tabs
      .map(
        (t) => `
          <button class="bottom-nav-btn ${state.activeTab === t.id ? 'active' : ''}" data-nav="${t.id}">
            <span>${t.icon}</span>
            <span>${esc(t.label)}</span>
          </button>`
      )
      .join('')}
    </nav>
  `;
}

function renderSetupBanner() {
  if (state.isConfigured && !state.isFallbackPreview) return '';
  if (!state.isConfigured) {
    return `
      <div class="setup-banner">
        <div>
          <strong>Preview Mode (Seed Data):</strong> Add your Firebase project credentials inside
          <code>src/firebase.js</code> to connect real-time Cloud Firestore sync and Firebase Admin login.
        </div>
      </div>
    `;
  }
  return `
    <div class="setup-banner">
      <div>
        <strong>Offline Preview Active:</strong> Cloud Firestore is currently unreachable, so sample Winter Hacks tournament data is displayed locally.
      </div>
    </div>
  `;
}

function renderHomeView() {
  const completed = state.fixtures.filter((f) => f.status === 'COMPLETED');
  const upcoming = state.fixtures.filter((f) => f.status === 'UPCOMING');
  const liveFixture = state.fixtures.find((f) => f.status === 'LIVE');
  const featured = liveFixture || upcoming[0] || completed[completed.length - 1] || null;
  const latestCompleted = completed[completed.length - 1] || null;
  const leader = state.teams[0] || null;
  const topScorer = [...state.players].sort((a, b) => b.goals - a.goals || b.assists - a.assists)[0] || null;
  const topAssister = [...state.players].sort((a, b) => b.assists - a.assists || b.goals - a.goals)[0] || null;

  return `
    <section class="hero-card">
      ${renderHeroWinterIllustration()}
      <div class="hero-top">
        <div class="hero-brand-lockup" style="max-width:720px">
          <img
            class="hero-emblem-img"
            src="./assets/brand/osl-winter-logo.svg?v=winter2026"
            alt="OSL Championship Winter Crest"
            width="86"
            height="86"
          />
          <div>
            <span class="hero-kicker-pill">
              ${ICONS.snowflake}
              <span>Amazon Winter Hacks • Tournament Hub</span>
            </span>
            <h1 class="hero-title">
              ${esc(state.settings.tournamentName)}
              <span class="hero-title-accent">Winter Edition</span>
            </h1>
            <p class="hero-sub">
              ${esc(state.settings.seasonLabel)} — Live Cloud Firestore match tracking, automated frost-glass standings, squad analytics, and real-time admin control.
            </p>
            <div class="hero-cta-row">
              ${featured
                ? `<button class="btn btn-primary" data-action="match-detail" data-id="${esc(featured.id)}">
                    ${ICONS.sparkles}
                    <span>Explore Match Center</span>
                  </button>`
                : `<button class="btn btn-primary" data-nav="fixtures">${ICONS.calendar}<span>View Fixtures</span></button>`
              }
              <button class="btn btn-navy" data-nav="standings">
                ${ICONS.trophy}
                <span>League Standings</span>
              </button>
              <button class="glass-pill" data-action="open-admin">
                ${state.isAdmin ? `${ICONS.unlock} Admin Active` : `${ICONS.lock} Admin Login`}
              </button>
            </div>
          </div>
        </div>

        <div class="hero-badges">
          <span class="glass-pill" style="cursor:default">
            ${ICONS.sparkles}
            ${esc(state.settings.tournamentStatus)}
          </span>
          <span class="glass-pill" style="cursor:default;color:var(--ice-blue)">
            ${state.isAdmin ? 'Full Edit Permissions' : 'Public Read-Only Viewer'}
          </span>
        </div>
      </div>

      <div class="hero-counters">
        <div class="hero-counter">
          <div class="hero-counter-value">${state.teams.length}</div>
          <div class="hero-counter-label">Participating Clubs</div>
        </div>
        <div class="hero-counter">
          <div class="hero-counter-value">${state.players.length}</div>
          <div class="hero-counter-label">Registered Players</div>
        </div>
        <div class="hero-counter">
          <div class="hero-counter-value">${completed.length}</div>
          <div class="hero-counter-label">Matches Played</div>
        </div>
        <div class="hero-counter">
          <div class="hero-counter-value">${upcoming.length}</div>
          <div class="hero-counter-label">Upcoming Fixtures</div>
        </div>
      </div>
    </section>

    <section class="grid-2">
      <div class="card card-interactive ${featured?.status === 'LIVE' ? 'card-live' : 'card-ice'}">
        <div class="row-between">
          <span class="section-kicker">
            ${featured?.status === 'LIVE' ? 'LIVE MATCH IN PROGRESS' : featured?.status === 'COMPLETED' ? 'LATEST FEATURED MATCH' : 'NEXT UPCOMING MATCH'}
          </span>
          ${featured ? renderStatusPill(featured.status) : ''}
        </div>
        ${featured
      ? (() => {
        const home = teamById(featured.homeTeamId);
        const away = teamById(featured.awayTeamId);
        return `
                <div class="matchup-row">
                  <div class="matchup-team">
                    ${renderTeamCrest(home, 'lg')}
                    <span class="matchup-team-name">${esc(home?.name || featured.homeTeamId)}</span>
                  </div>
                  <div class="score-box ${featured.status === 'UPCOMING' ? 'score-vs' : ''}">
                    ${featured.status === 'UPCOMING' ? 'VS' : `${featured.homeScore ?? 0} : ${featured.awayScore ?? 0}`}
                  </div>
                  <div class="matchup-team">
                    ${renderTeamCrest(away, 'lg')}
                    <span class="matchup-team-name">${esc(away?.name || featured.awayTeamId)}</span>
                  </div>
                </div>
                <p class="muted" style="text-align:center;font-size:12px;margin:0 0 14px">
                  ${esc(featured.dateLabel || `Matchday ${featured.matchday}`)} • ${esc(featured.venue)}
                </p>
                <div class="row-wrap" style="justify-content:center">
                  <button class="btn btn-secondary" data-action="match-detail" data-id="${esc(featured.id)}">Match Center</button>
                  ${state.isAdmin
            ? `<button class="btn btn-primary" data-action="log-match" data-id="${esc(featured.id)}">${featured.status === 'LIVE' ? 'Update Score' : 'Enter Result'}</button>`
            : ''
          }
                </div>
              `;
      })()
      : `<p class="muted" style="margin-top:12px">No fixtures scheduled yet.</p>`
    }
      </div>

      <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px">
        <div>
          <div class="section-kicker" style="margin-bottom:4px">Command Deck</div>
          <h2 class="section-title" style="margin-bottom:12px">Quick Actions</h2>
          <div class="quick-actions-row">
            ${state.isAdmin
      ? `<button class="btn btn-primary" data-action="log-match" data-id="${esc(featured?.id || '')}">${ICONS.ball} Log Match</button>`
      : ''
    }
            <button class="btn btn-secondary" data-nav="fixtures">${ICONS.calendar} Fixtures</button>
            <button class="btn btn-secondary" data-nav="standings">${ICONS.trophy} Standings</button>
            <button class="btn btn-secondary" data-nav="players">${ICONS.users} Players</button>
            <button class="btn btn-secondary" data-nav="transfers">${ICONS.swap} Transfers</button>
          </div>
        </div>

        ${latestCompleted
      ? (() => {
        const home = teamById(latestCompleted.homeTeamId);
        const away = teamById(latestCompleted.awayTeamId);
        return `
                <div class="card card-elevated card-interactive" style="padding:13px;cursor:pointer" data-action="match-detail" data-id="${esc(latestCompleted.id)}">
                  <div class="row-between" style="margin-bottom:8px">
                    <span style="font-size:11px;font-weight:800;color:var(--success);letter-spacing:0.05em">LATEST FINAL RESULT</span>
                    <span class="muted" style="font-size:11px">${esc(latestCompleted.dateLabel)}</span>
                  </div>
                  <div class="row-between">
                    <div class="row-wrap" style="flex-wrap:nowrap;min-width:0">
                      ${renderTeamCrest(home, 'sm')}
                      <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(home?.name || latestCompleted.homeTeamId)}</strong>
                    </div>
                    <span class="score-box" style="padding:5px 11px;font-size:14px;min-width:60px">${latestCompleted.homeScore ?? 0} - ${latestCompleted.awayScore ?? 0}</span>
                    <div class="row-wrap" style="flex-wrap:nowrap;min-width:0;justify-content:flex-end">
                      <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(away?.name || latestCompleted.awayTeamId)}</strong>
                      ${renderTeamCrest(away, 'sm')}
                    </div>
                  </div>
                </div>
              `;
      })()
      : ''
    }
      </div>
    </section>

    <section>
      <div class="section-header" style="margin-bottom:12px">
        <div>
          <div class="section-kicker">Season Honor Roll</div>
          <h2 class="section-title">Tournament Leaders</h2>
        </div>
        <button class="btn btn-ghost btn-sm" data-nav="standings">Full Table ${ICONS.arrowRight}</button>
      </div>
      <div class="grid-3">
        <div class="card card-interactive card-ice">
          <div class="section-kicker">League Leader</div>
          <div class="row-wrap" style="flex-wrap:nowrap;margin:8px 0 4px">
            ${leader ? renderTeamCrest(leader, 'sm') : ''}
            <div style="font-size:18px;font-weight:800">${esc(leader?.name || 'TBD')}</div>
          </div>
          <div class="muted" style="font-size:13px">${leader ? `${leader.points} PTS • GD ${leader.goalDifference >= 0 ? `+${leader.goalDifference}` : leader.goalDifference}` : 'No matches played'}</div>
        </div>
        <div class="card card-interactive">
          <div class="section-kicker">Top Scorer</div>
          <div style="font-size:18px;font-weight:800;margin:8px 0 4px">${esc(topScorer?.name || 'TBD')}</div>
          <div class="muted" style="font-size:13px">${topScorer ? `${topScorer.goals} Goals • ${topScorer.assists} Assists` : '0 Goals'}</div>
        </div>
        <div class="card card-interactive">
          <div class="section-kicker">Top Playmaker</div>
          <div style="font-size:18px;font-weight:800;margin:8px 0 4px">${esc(topAssister?.name || 'TBD')}</div>
          <div class="muted" style="font-size:13px">${topAssister ? `${topAssister.assists} Assists • ${esc(teamById(topAssister.teamId)?.name || '')}` : '0 Assists'}</div>
        </div>
      </div>
    </section>

    <section class="grid-2">
      <div class="card">
        <div class="section-header" style="margin-bottom:12px">
          <h2 class="section-title">Recent Results</h2>
          <button class="btn btn-ghost btn-sm" data-nav="fixtures">View All</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:9px">
          ${completed.length === 0
      ? `<p class="muted">No completed fixtures yet.</p>`
      : [...completed]
        .reverse()
        .slice(0, 4)
        .map((f) => renderCompactFixtureRow(f))
        .join('')
    }
        </div>
      </div>

      <div class="card">
        <div class="section-header" style="margin-bottom:12px">
          <h2 class="section-title">Upcoming Fixtures</h2>
          <button class="btn btn-ghost btn-sm" data-nav="fixtures">Schedule</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:9px">
          ${upcoming.length === 0
      ? `<p class="muted">No upcoming fixtures scheduled.</p>`
      : upcoming
        .slice(0, 4)
        .map((f) => renderCompactFixtureRow(f))
        .join('')
    }
        </div>
      </div>
    </section>
  `;
}

function renderCompactFixtureRow(fixture) {
  const home = teamById(fixture.homeTeamId);
  const away = teamById(fixture.awayTeamId);
  return `
    <div class="card card-elevated card-interactive" style="padding:12px;cursor:pointer" data-action="match-detail" data-id="${esc(fixture.id)}">
      <div class="row-between">
        <div class="row-wrap" style="flex-wrap:nowrap;min-width:0">
          ${renderTeamCrest(home, 'sm')}
          <div style="min-width:0">
            <div style="font-weight:700;font-size:14px">${esc(home?.name || fixture.homeTeamId)} vs ${esc(away?.name || fixture.awayTeamId)}</div>
            <div class="muted" style="font-size:12px">${esc(fixture.dateLabel || `Matchday ${fixture.matchday}`)} • ${esc(fixture.venue)}</div>
          </div>
        </div>
        <div class="row-wrap" style="flex-wrap:nowrap">
          ${fixture.status === 'UPCOMING'
      ? renderStatusPill(fixture.status)
      : `<span class="score-box" style="padding:5px 10px;font-size:14px;min-width:56px">${fixture.homeScore ?? 0} - ${fixture.awayScore ?? 0}</span>`
    }
          ${renderTeamCrest(away, 'sm')}
        </div>
      </div>
    </div>
  `;
}

function renderFixturesView() {
  const filters = ['ALL', 'UPCOMING', 'LIVE', 'COMPLETED'];
  const filtered = state.fixtures.filter(
    (f) => state.fixtureStatusFilter === 'ALL' || f.status === state.fixtureStatusFilter
  );

  return `
    <div class="section-header">
      <div>
        <div class="section-kicker">Matchday Schedule</div>
        <h1 class="section-title" style="font-size:24px">Fixtures & Results</h1>
        <div class="muted" style="font-size:13px">${state.fixtures.length} total fixtures in tournament</div>
      </div>
      ${state.isAdmin
      ? `<div class="row-wrap">
            <button class="btn btn-secondary" data-action="log-match">${ICONS.ball} Log Match</button>
            <button class="btn btn-primary" data-action="add-fixture">+ Add Fixture</button>
          </div>`
      : ''
    }
    </div>

    <div class="chip-row">
      ${filters
      .map(
        (f) => `
          <button class="chip ${state.fixtureStatusFilter === f ? 'active' : ''}" data-fixture-filter="${f}">
            ${esc(f === 'ALL' ? 'All Matches' : f)}
          </button>`
      )
      .join('')}
    </div>

    <div class="grid-2">
      ${filtered.length === 0
      ? `<div class="card"><p class="muted">No fixtures match this filter.</p></div>`
      : filtered
        .map((fixture) => {
          const home = teamById(fixture.homeTeamId);
          const away = teamById(fixture.awayTeamId);
          return `
                <div class="card card-interactive ${fixture.status === 'LIVE' ? 'card-live' : ''}">
                  <div class="row-between">
                    <span class="muted" style="font-size:12px;font-weight:800;font-family:'JetBrains Mono',monospace">MATCHDAY ${fixture.matchday}</span>
                    ${renderStatusPill(fixture.status)}
                  </div>
                  <div class="matchup-row">
                    <div class="matchup-team">
                      ${renderTeamCrest(home, 'lg')}
                      <span class="matchup-team-name">${esc(home?.name || fixture.homeTeamId)}</span>
                    </div>
                    <div class="score-box ${fixture.status === 'UPCOMING' ? 'score-vs' : ''}">
                      ${fixture.status === 'UPCOMING' ? 'VS' : `${fixture.homeScore ?? 0} : ${fixture.awayScore ?? 0}`}
                    </div>
                    <div class="matchup-team">
                      ${renderTeamCrest(away, 'lg')}
                      <span class="matchup-team-name">${esc(away?.name || fixture.awayTeamId)}</span>
                    </div>
                  </div>
                  <p class="muted" style="font-size:12px;text-align:center;margin:0 0 12px">
                    ${esc(fixture.dateLabel)} • ${esc(fixture.venue)}
                  </p>
                  <div class="row-wrap" style="justify-content:center">
                    <button class="btn btn-secondary btn-sm" data-action="match-detail" data-id="${esc(fixture.id)}">Match Center</button>
                    ${state.isAdmin
              ? `
                        <button class="btn btn-primary btn-sm" data-action="log-match" data-id="${esc(fixture.id)}">Log Score</button>
                        <button class="btn btn-ghost btn-sm" data-action="edit-fixture" data-id="${esc(fixture.id)}">Edit</button>
                        <button class="btn btn-danger btn-sm" data-action="delete-fixture" data-id="${esc(fixture.id)}">Delete</button>
                      `
              : ''
            }
                  </div>
                </div>
              `;
        })
        .join('')
    }
    </div>
  `;
}

function renderStandingsView() {
  const topScorers = [...state.players].sort((a, b) => b.goals - a.goals || b.assists - a.assists).slice(0, 6);
  const topAssists = [...state.players].sort((a, b) => b.assists - a.assists || b.goals - a.goals).slice(0, 6);

  return `
    <div class="section-header">
      <div>
        <div class="section-kicker">Live Rankings</div>
        <h1 class="section-title" style="font-size:24px">League Standings</h1>
        <div class="muted" style="font-size:13px">Auto-calculated live from completed match results</div>
      </div>
      ${state.isAdmin
      ? `<button class="btn btn-primary" data-action="add-team">+ Add Club</button>`
      : ''
    }
    </div>

    <div class="card">
      <div class="table-wrap">
        <table class="standings-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Club</th>
              <th class="num-col">P</th>
              <th class="num-col">W</th>
              <th class="num-col">D</th>
              <th class="num-col">L</th>
              <th class="num-col">GF</th>
              <th class="num-col">GA</th>
              <th class="num-col">GD</th>
              <th class="num-col">PTS</th>
              ${state.isAdmin ? '<th class="num-col">Admin</th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${state.teams.length === 0
      ? `<tr><td colspan="11" class="muted">No clubs registered yet.</td></tr>`
      : state.teams
        .map(
          (t, idx) => `
                    <tr>
                      <td><span class="rank-badge ${idx === 0 ? 'rank-1' : ''}">${idx + 1}</span></td>
                      <td>
                        <div class="row-wrap" style="flex-wrap:nowrap">
                          ${renderTeamCrest(t, true)}
                          <strong>${esc(t.name)}</strong>
                        </div>
                      </td>
                      <td class="num-col">${t.played}</td>
                      <td class="num-col">${t.won}</td>
                      <td class="num-col">${t.drawn}</td>
                      <td class="num-col">${t.lost}</td>
                      <td class="num-col">${t.goalsFor}</td>
                      <td class="num-col">${t.goalsAgainst}</td>
                      <td class="num-col">${t.goalDifference > 0 ? `+${t.goalDifference}` : t.goalDifference}</td>
                      <td class="num-col pts-col">${t.points}</td>
                      ${state.isAdmin
              ? `<td class="num-col">
                            <div class="row-wrap" style="justify-content:center;flex-wrap:nowrap">
                              <button class="btn btn-ghost btn-sm" data-action="edit-team" data-id="${esc(t.id)}">Edit</button>
                              <button class="btn btn-danger btn-sm" data-action="delete-team" data-id="${esc(t.id)}">Del</button>
                            </div>
                          </td>`
              : ''
            }
                    </tr>
                  `
        )
        .join('')
    }
          </tbody>
        </table>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="section-kicker" style="margin-bottom:4px">Golden Boot Race</div>
        <h2 class="section-title" style="margin-bottom:12px">Top Scorers</h2>
        ${renderLeaderboardRows(topScorers, (p) => `${p.goals} G`, (p) => `${p.assists} A • ${p.matchesPlayed} MP`)}
      </div>
      <div class="card">
        <div class="section-kicker" style="margin-bottom:4px">Playmaker Chart</div>
        <h2 class="section-title" style="margin-bottom:12px">Top Assists</h2>
        ${renderLeaderboardRows(topAssists, (p) => `${p.assists} A`, (p) => `${p.goals} G • ${p.matchesPlayed} MP`)}
      </div>
    </div>
  `;
}

function renderLeaderboardRows(players, primaryStatFn, subStatFn) {
  if (players.length === 0) return `<p class="muted">No player stats recorded yet.</p>`;
  return `
    <div style="display:flex;flex-direction:column;gap:8px">
      ${players
      .map((p, idx) => {
        const team = teamById(p.teamId);
        return `
            <div class="card card-elevated" style="padding:10px 12px">
              <div class="row-between">
                <div class="row-wrap">
                  <span class="rank-badge ${idx === 0 ? 'rank-1' : ''}">#${idx + 1}</span>
                  ${renderTeamCrest(team, true)}
                  <div>
                    <div style="font-weight:700;font-size:14px">${esc(p.name)}</div>
                    <div class="muted" style="font-size:12px">${esc(team?.name || p.teamId)} • ${esc(p.position)}</div>
                  </div>
                </div>
                <div style="text-align:right">
                  <div style="font-weight:800;font-family:'JetBrains Mono',monospace;color:var(--amazon-orange-deep)">${esc(primaryStatFn(p))}</div>
                  <div class="muted" style="font-size:11px">${esc(subStatFn(p))}</div>
                </div>
              </div>
            </div>
          `;
      })
      .join('')}
    </div>
  `;
}

function renderPlayersView() {
  const positions = ['ALL', 'GK', 'CB', 'CM', 'ST'];
  const q = state.playerSearch.trim().toLowerCase();
  const filtered = state.players.filter((p) => {
    const matchesSearch = !q || p.name.toLowerCase().includes(q) || String(p.jerseyNumber).includes(q);
    const matchesTeam = state.playerTeamFilter === 'ALL' || p.teamId === state.playerTeamFilter;
    const matchesPos = state.playerPosFilter === 'ALL' || p.position === state.playerPosFilter;
    return matchesSearch && matchesTeam && matchesPos;
  });

  return `
    <div class="section-header">
      <div>
        <div class="section-kicker">Squad Roster</div>
        <h1 class="section-title" style="font-size:24px">Players & Squads</h1>
        <div class="muted" style="font-size:13px">${filtered.length} of ${state.players.length} registered players</div>
      </div>
      ${state.isAdmin
      ? `<button class="btn btn-primary" data-action="add-player" ${state.teams.length === 0 ? 'disabled' : ''}>+ Add Player</button>`
      : ''
    }
    </div>

    <div class="card card-ice" style="display:flex;flex-direction:column;gap:12px">
      <div class="grid-2">
        <div class="field-row">
          <label class="field-label" for="player-search-input">Search Player or Jersey #</label>
          <input id="player-search-input" class="input" type="search" placeholder="Search name or #..." value="${esc(state.playerSearch)}" />
        </div>
        <div class="field-row">
          <label class="field-label" for="player-team-filter">Club</label>
          <select id="player-team-filter" class="select">
            <option value="ALL">All Clubs</option>
            ${state.teams
      .map(
        (t) =>
          `<option value="${esc(t.id)}" ${state.playerTeamFilter === t.id ? 'selected' : ''}>${esc(t.name)}</option>`
      )
      .join('')}
          </select>
        </div>
      </div>

      <div class="chip-row">
        ${positions
      .map(
        (pos) =>
          `<button class="chip ${state.playerPosFilter === pos ? 'active' : ''}" data-pos-filter="${pos}">${esc(
            pos === 'ALL' ? 'All Positions' : pos
          )}</button>`
      )
      .join('')}
      </div>
    </div>

    <div class="grid-3">
      ${filtered.length === 0
      ? `<div class="card"><p class="muted">No players match your filter.</p></div>`
      : filtered
        .map((p) => {
          const team = teamById(p.teamId);
          return `
                <div class="card card-interactive player-card">
                  <div class="row-between">
                    <div class="row-wrap">
                      ${renderTeamCrest(team, true)}
                      <div>
                        <div style="font-weight:800;font-size:15px">#${p.jerseyNumber} ${esc(p.name)}</div>
                        <div class="muted" style="font-size:12px">${esc(team?.name || p.teamId)} • ${esc(p.position)}</div>
                      </div>
                    </div>
                    <span class="status-pill ${p.isAvailable ? 'status-completed' : 'status-declined'}">
                      ${p.isAvailable ? 'FIT' : 'OUT'}
                    </span>
                  </div>

                  <div class="player-stats-grid">
                    <div class="stat-chip"><div class="stat-chip-val">${p.matchesPlayed}</div><div class="stat-chip-lbl">MP</div></div>
                    <div class="stat-chip"><div class="stat-chip-val">${p.goals}</div><div class="stat-chip-lbl">Goals</div></div>
                    <div class="stat-chip"><div class="stat-chip-val">${p.assists}</div><div class="stat-chip-lbl">Assists</div></div>
                    <div class="stat-chip"><div class="stat-chip-val">${p.position === 'GK' ? p.saves : p.motmAwards}</div><div class="stat-chip-lbl">${p.position === 'GK' ? 'Saves' : 'MOTM'}</div></div>
                  </div>

                  ${state.isAdmin
              ? `<div class="row-between">
                        <button class="btn btn-secondary btn-sm" data-action="edit-player" data-id="${esc(p.id)}">Edit Stats</button>
                        <button class="btn btn-danger btn-sm" data-action="delete-player" data-id="${esc(p.id)}">Delete</button>
                      </div>`
              : ''
            }
                </div>
              `;
        })
        .join('')
    }
    </div>
  `;
}

function renderTransfersView() {
  return `
    <div class="section-header">
      <div>
        <div class="section-kicker">Winter Window</div>
        <h1 class="section-title" style="font-size:24px">Transfer Market</h1>
        <div class="muted" style="font-size:13px">${state.transfers.length} recorded transfers</div>
      </div>
      ${state.isAdmin
      ? `<button class="btn btn-primary" data-action="add-transfer" ${state.players.length === 0 || state.teams.length < 2 ? 'disabled' : ''}>+ New Transfer / Quick Swap</button>`
      : ''
    }
    </div>

    <div class="grid-2">
      ${state.transfers.length === 0
      ? `<div class="card"><p class="muted">No transfer activity recorded yet.</p></div>`
      : state.transfers
        .map((tr) => {
          const fromTeam = teamById(tr.fromTeamId);
          const toTeam = teamById(tr.toTeamId);
          return `
                <div class="card card-interactive">
                  <div class="row-between" style="margin-bottom:8px">
                    <span class="section-kicker">${esc(tr.type)} • ${esc(tr.feeLabel)}</span>
                    ${renderStatusPill(tr.status)}
                  </div>
                  <div style="font-size:17px;font-weight:800;margin-bottom:8px">${esc(tr.playerName)}</div>
                  <div class="row-wrap muted" style="font-size:13px;margin-bottom:10px">
                    ${renderTeamCrest(fromTeam, 'sm')}
                    <span>${esc(fromTeam?.name || tr.fromTeamId)}</span>
                    <span style="color:var(--amazon-orange);font-weight:800">→</span>
                    ${renderTeamCrest(toTeam, 'sm')}
                    <span>${esc(toTeam?.name || tr.toTeamId)}</span>
                  </div>
                  ${tr.notes ? `<p class="muted" style="font-size:12px;margin:0 0 10px">${esc(tr.notes)}</p>` : ''}
                  ${state.isAdmin
              ? `<div class="row-wrap">
                        ${tr.status === 'PENDING' || tr.status === 'ACCEPTED'
                ? `<button class="btn btn-primary btn-sm" data-action="complete-transfer" data-id="${esc(tr.id)}">Complete Move</button>`
                : ''
              }
                        <button class="btn btn-danger btn-sm" data-action="delete-transfer" data-id="${esc(tr.id)}">Delete</button>
                      </div>`
              : ''
            }
                </div>
              `;
        })
        .join('')
    }
    </div>
  `;
}

function renderFooter() {
  return `
    <footer class="site-footer">
      <div class="footer-inner">
        <div class="row-wrap">
          <img
            src="./assets/brand/osl-winter-mark.svg?v=winter2026"
            alt="OSL Championship"
            width="20"
            height="20"
            style="display:block;flex-shrink:0"
          />
          <strong>Amazon Winter Hacks</strong>
          <span>• OSL Tournament Hub</span>
        </div>
        <div class="row-wrap">
          <button class="btn btn-ghost btn-sm" data-nav="home">Home</button>
          <button class="btn btn-ghost btn-sm" data-nav="fixtures">Fixtures</button>
          <button class="btn btn-ghost btn-sm" data-nav="standings">Standings</button>
          <button class="btn btn-ghost btn-sm" data-nav="players">Players</button>
        </div>
      </div>
    </footer>
  `;
}

function render() {
  const viewHtml = (() => {
    if (state.isLoading) {
      return `<div class="boot-screen" style="min-height:52vh"><div class="boot-spinner"></div><p>Syncing with Cloud Firestore...</p></div>`;
    }
    switch (state.activeTab) {
      case 'fixtures':
        return renderFixturesView();
      case 'standings':
        return renderStandingsView();
      case 'players':
        return renderPlayersView();
      case 'transfers':
        return renderTransfersView();
      case 'home':
      default:
        return renderHomeView();
    }
  })();

  appEl.innerHTML = `
    ${renderTopNav()}
    <main class="main-content">
      ${renderSetupBanner()}
      <div class="view-stage" data-view="${esc(state.activeTab)}">
        ${viewHtml}
      </div>
    </main>
    ${renderFooter()}
    ${renderBottomNav()}
  `;

  bindMainEvents();
  if (state.modal && (modalRoot.childElementCount === 0 || state.modal.type === 'match-detail')) {
    renderModal();
  }
}

function bindMainEvents() {
  appEl.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => {
      state.activeTab = el.getAttribute('data-nav');
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  appEl.querySelectorAll('[data-fixture-filter]').forEach((el) => {
    el.addEventListener('click', () => {
      state.fixtureStatusFilter = el.getAttribute('data-fixture-filter');
      render();
    });
  });

  appEl.querySelectorAll('[data-pos-filter]').forEach((el) => {
    el.addEventListener('click', () => {
      state.playerPosFilter = el.getAttribute('data-pos-filter');
      render();
    });
  });

  const searchInput = document.getElementById('player-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.playerSearch = e.target.value;
      render();
      const restored = document.getElementById('player-search-input');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(state.playerSearch.length, state.playerSearch.length);
      }
    });
  }

  const teamSelect = document.getElementById('player-team-filter');
  if (teamSelect) {
    teamSelect.addEventListener('change', (e) => {
      state.playerTeamFilter = e.target.value;
      render();
    });
  }

  appEl.querySelectorAll('[data-action]').forEach((el) => {
    el.addEventListener('click', async (e) => {
      e.stopPropagation();
      const action = el.getAttribute('data-action');
      const id = el.getAttribute('data-id');
      await handleAction(action, id);
    });
  });
}

async function handleAction(action, id) {
  try {
    switch (action) {
      case 'toggle-theme':
        state.themeMode = state.themeMode === 'arctic' ? 'frost' : 'arctic';
        if (state.themeMode === 'arctic') {
          document.documentElement.setAttribute('data-theme', 'arctic');
        } else {
          document.documentElement.removeAttribute('data-theme');
        }
        writeStoredPref(THEME_STORAGE_KEY, state.themeMode);
        render();
        break;
      case 'toggle-snow':
        state.snowEnabled = !state.snowEnabled;
        snowfallController.setEnabled(state.snowEnabled);
        writeStoredPref(SNOW_STORAGE_KEY, state.snowEnabled ? 'on' : 'off');
        render();
        break;
      case 'open-admin':
        state.modal = { type: 'admin' };
        renderModal();
        break;
      case 'match-detail':
        state.modal = { type: 'match-detail', fixtureId: id };
        renderModal();
        break;
      case 'log-match':
        state.modal = { type: 'match-logger', fixtureId: id || '' };
        renderModal();
        break;
      case 'add-fixture':
        state.modal = { type: 'fixture-editor', fixture: null };
        renderModal();
        break;
      case 'edit-fixture':
        state.modal = { type: 'fixture-editor', fixture: state.fixtures.find((f) => f.id === id) || null };
        renderModal();
        break;
      case 'delete-fixture':
        if (confirm('Delete this fixture and revert any logged match stats?')) {
          await deleteFixtureFromCloud(state, id);
          showToast('Fixture deleted', 'success');
        }
        break;
      case 'add-team':
        state.modal = { type: 'team-editor', team: null };
        renderModal();
        break;
      case 'edit-team':
        state.modal = { type: 'team-editor', team: teamById(id) };
        renderModal();
        break;
      case 'delete-team':
        if (confirm('Delete this club along with all its players and fixtures?')) {
          await deleteTeamFromCloud(state, id);
          showToast('Club deleted', 'success');
        }
        break;
      case 'add-player':
        state.modal = { type: 'player-editor', player: null };
        renderModal();
        break;
      case 'edit-player':
        state.modal = { type: 'player-editor', player: playerById(id) };
        renderModal();
        break;
      case 'delete-player':
        if (confirm('Remove this player?')) {
          await deletePlayerFromCloud(state, id);
          showToast('Player deleted', 'success');
        }
        break;
      case 'add-transfer':
        state.modal = { type: 'transfer-editor' };
        renderModal();
        break;
      case 'complete-transfer': {
        const tr = state.transfers.find((t) => t.id === id);
        if (tr) {
          await saveTransferToCloud(state, { ...tr, status: 'COMPLETED', timestampMillis: Date.now() });
          showToast(`${tr.playerName} transfer completed`, 'success');
        }
        break;
      }
      case 'delete-transfer':
        if (confirm('Delete this transfer record?')) {
          await deleteTransferFromCloud(state, id);
          showToast('Transfer removed', 'success');
        }
        break;
    }
  } catch (err) {
    showToast(err.message || 'Operation failed', 'error');
  }
}

function closeModal() {
  state.modal = null;
  modalRoot.innerHTML = '';
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && state.modal) {
    closeModal();
  }
});

function renderModal() {
  if (!state.modal) {
    modalRoot.innerHTML = '';
    return;
  }

  let body = '';
  switch (state.modal.type) {
    case 'admin':
      body = renderAdminModalBody();
      break;
    case 'match-detail':
      body = renderMatchDetailModalBody(state.modal.fixtureId);
      break;
    case 'team-editor':
      body = renderTeamEditorBody(state.modal.team);
      break;
    case 'player-editor':
      body = renderPlayerEditorBody(state.modal.player);
      break;
    case 'fixture-editor':
      body = renderFixtureEditorBody(state.modal.fixture);
      break;
    case 'match-logger':
      body = renderMatchLoggerBody(state.modal.fixtureId);
      break;
    case 'transfer-editor':
      body = renderTransferEditorBody();
      break;
  }

  modalRoot.innerHTML = `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-panel" role="dialog" aria-modal="true">
        ${body}
      </div>
    </div>
  `;

  document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') closeModal();
  });
  modalRoot.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeModal);
  });

  bindModalEvents();
}

function renderAdminModalBody() {
  if (state.isAdmin) {
    return `
      <div class="modal-header">
        <h2 class="modal-title">Admin Session Active</h2>
        <button class="btn btn-ghost btn-sm" data-close-modal>✕</button>
      </div>
      <p class="muted" style="margin:0;font-size:13px">
        Signed in as <strong>${esc(state.adminEmail || 'Admin')}</strong>. Edits sync live via Cloud Firestore.
      </p>
      <div class="card card-elevated" style="display:flex;flex-direction:column;gap:10px">
        <div class="section-kicker">Tournament Settings</div>
        <div class="field-row">
          <label class="field-label">Tournament Name</label>
          <input id="settings-name" class="input" value="${esc(state.settings.tournamentName)}" />
        </div>
        <div class="field-row">
          <label class="field-label">Season Label</label>
          <input id="settings-season" class="input" value="${esc(state.settings.seasonLabel)}" />
        </div>
        <div class="field-row">
          <label class="field-label">Status Banner</label>
          <input id="settings-status" class="input" value="${esc(state.settings.tournamentStatus)}" />
        </div>
        <button id="save-settings-btn" class="btn btn-primary">Save Settings</button>
      </div>
      ${state.teams.length === 0
        ? `<button id="seed-cloud-btn" class="btn btn-secondary">Push Initial Seed Data to Firestore</button>`
        : ''
      }
      <div class="modal-footer">
        <button id="admin-logout-btn" class="btn btn-danger">Admin Logout</button>
      </div>
    `;
  }

  if (state.pendingAdminUid) {
    return `
      <div class="modal-header">
        <h2 class="modal-title">Authorize Admin UID</h2>
        <button class="btn btn-ghost btn-sm" data-close-modal>✕</button>
      </div>
      <p class="muted" style="margin:0;font-size:13px">
        Signed in as <strong>${esc(state.adminEmail || 'Admin')}</strong>. Verify that Firestore document
        <code>admins/${esc(state.pendingAdminUid)}</code> exists, then click <strong>Verify Again</strong>.
      </p>
      <div class="row-between" style="background:var(--bg-elevated);border:1px solid var(--border-subtle);border-radius:10px;padding:8px 12px">
        <code id="pending-uid-code" style="font-size:13px;word-break:break-all">${esc(state.pendingAdminUid)}</code>
        <button id="copy-uid-btn" type="button" class="btn btn-secondary btn-sm">Copy UID</button>
      </div>
      <div id="admin-recheck-err" style="color:var(--error);font-size:13px;display:${state.adminError ? 'block' : 'none'}">${esc(
      state.adminError || ''
    )}</div>
      <div class="modal-footer">
        <button id="admin-logout-btn" class="btn btn-ghost">Sign Out</button>
        <button id="recheck-admin-btn" class="btn btn-primary">Verify Again</button>
      </div>
    `;
  }

  return `
    <div class="modal-header">
      <h2 class="modal-title">Firebase Admin Login</h2>
      <button class="btn btn-ghost btn-sm" data-close-modal>✕</button>
    </div>
    <p class="muted" style="margin:0;font-size:13px">
      Sign in with your Firebase Admin Email & Password to unlock full tournament editing.
    </p>
    <form id="admin-login-form" style="display:flex;flex-direction:column;gap:12px">
      <div class="field-row">
        <label class="field-label">Admin Email</label>
        <input id="admin-email-input" class="input" type="email" required placeholder="admin@oslmanager.com" />
      </div>
      <div class="field-row">
        <label class="field-label">Password</label>
        <input id="admin-pass-input" class="input" type="password" required minlength="6" />
      </div>
      <div id="admin-login-err" style="color:var(--error);font-size:13px;display:none"></div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-close-modal>Cancel</button>
        <button type="submit" class="btn btn-primary" ${!state.isConfigured ? 'disabled' : ''}>Sign In</button>
      </div>
    </form>
  `;
}

function renderMatchDetailModalBody(fixtureId) {
  const fixture = state.fixtures.find((f) => f.id === fixtureId);
  if (!fixture) return `<p class="muted">Fixture not found.</p>`;
  const home = teamById(fixture.homeTeamId);
  const away = teamById(fixture.awayTeamId);
  const stats = state.matchPlayerStats.filter((s) => s.fixtureId === fixtureId);

  return `
    <div class="modal-header">
      <h2 class="modal-title">Match Center • MD ${fixture.matchday}</h2>
      <button class="btn btn-ghost btn-sm" data-close-modal>✕</button>
    </div>
    <div class="card card-ice">
      <div class="row-between">
        <span class="muted" style="font-size:12px">${esc(fixture.dateLabel)}</span>
        ${renderStatusPill(fixture.status)}
      </div>
      <div class="matchup-row">
        <div class="matchup-team">${renderTeamCrest(home, 'lg')}<strong>${esc(home?.name || fixture.homeTeamId)}</strong></div>
        <div class="score-box">${fixture.status === 'UPCOMING' ? 'VS' : `${fixture.homeScore ?? 0} : ${fixture.awayScore ?? 0}`}</div>
        <div class="matchup-team">${renderTeamCrest(away, 'lg')}<strong>${esc(away?.name || fixture.awayTeamId)}</strong></div>
      </div>
      <div class="muted" style="text-align:center;font-size:12px">${esc(fixture.venue)}</div>
    </div>
    <div>
      <div class="section-kicker" style="margin-bottom:8px">Player Match Contributions</div>
      ${stats.length === 0
      ? `<p class="muted" style="font-size:13px">No individual match stats logged for this fixture.</p>`
      : stats
        .map((s) => {
          const p = playerById(s.playerId);
          return `
                <div class="row-between" style="padding:8px 0;border-bottom:1px solid var(--border-subtle);font-size:13px">
                  <strong>${esc(p?.name || s.playerId)}</strong>
                  <span class="muted">${s.goals}G • ${s.assists}A • ${s.saves}SV • ${s.yellowCards}YC ${s.motmAwards > 0 ? '• ★ MOTM' : ''}</span>
                </div>
              `;
        })
        .join('')
    }
    </div>
    <div class="modal-footer">
      ${state.isAdmin
      ? `<button class="btn btn-primary" data-switch-logger="${esc(fixture.id)}">Log / Edit Result</button>`
      : ''
    }
      <button class="btn btn-secondary" data-close-modal>Close</button>
    </div>
  `;
}

function getTeamPreviewHint(team) {
  const custom = String(team?.logoUrl || '').trim();
  if (custom && /^(https?:\/\/|\/|\.\/|assets\/)/i.test(custom)) {
    return `Using custom logo: ${custom}`;
  }
  const builtIn = TEAM_LOGO_BY_NAME[normalizeTeamName(team?.name)];
  if (builtIn) {
    return `Auto-matched built-in crest: ${builtIn}`;
  }
  return 'Using styled initials badge (leave empty or enter logo URL)';
}

function renderTeamEditorPreview(team) {
  return `
    ${renderTeamCrest(team, 'lg')}
    <div style="min-width:0">
      <div style="font-weight:700;font-size:15px">${esc(team?.name || 'Club Preview')}</div>
      <div class="muted" style="font-size:12px;word-break:break-all">${esc(getTeamPreviewHint(team))}</div>
    </div>
  `;
}

function renderTeamEditorBody(team) {
  const previewTeam = {
    name: team?.name || '',
    primaryColorHex: team?.primaryColorHex || '#232F3E',
    badgeIcon: team?.badgeIcon || '',
    logoUrl: team?.logoUrl || ''
  };

  return `
    <div class="modal-header">
      <h2 class="modal-title">${team ? 'Edit Club' : 'Add Club'}</h2>
      <button class="btn btn-ghost btn-sm" data-close-modal>✕</button>
    </div>
    <form id="team-form" style="display:flex;flex-direction:column;gap:12px">
      <div class="team-preview-card" id="team-crest-preview">
        ${renderTeamEditorPreview(previewTeam)}
      </div>
      <div class="field-row">
        <label class="field-label" for="team-name">Club Name</label>
        <input id="team-name" class="input" required value="${esc(team?.name || '')}" placeholder="e.g. Titans FC" />
      </div>
      <div class="field-row">
        <label class="field-label" for="team-color">Primary Color (Hex)</label>
        <div class="row-wrap" style="flex-wrap:nowrap">
          <input id="team-color-picker" type="color" value="${esc(previewTeam.primaryColorHex)}" style="width:44px;height:40px;padding:2px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-surface);cursor:pointer" aria-label="Pick primary color" />
          <input id="team-color" class="input" required pattern="^#[0-9A-Fa-f]{6}$" value="${esc(previewTeam.primaryColorHex)}" />
        </div>
      </div>
      <div class="field-row">
        <label class="field-label" for="team-logo-url">Logo URL / Asset Path (Optional)</label>
        <input
          id="team-logo-url"
          class="input"
          value="${esc(team?.logoUrl || '')}"
          placeholder="https://... or assets/teams/Titans_FC.png"
        />
        <span class="muted" style="font-size:11px">
          Leave blank to auto-match Titans FC, Bellari FC, Harath FC, Olippil FC, or Pulimala FC.
        </span>
      </div>
      <div class="chip-row">
        ${TEAM_LOGO_PRESETS.map(
    (preset) =>
      `<button type="button" class="chip" data-logo-preset="${esc(preset.path)}">${esc(preset.label)}</button>`
  ).join('')}
        <button type="button" class="chip" data-logo-preset="">Clear</button>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-close-modal>Cancel</button>
        <button type="submit" class="btn btn-primary">Save Club</button>
      </div>
    </form>
  `;
}

function renderPlayerEditorBody(player) {
  return `
    <div class="modal-header">
      <h2 class="modal-title">${player ? 'Edit Player' : 'Add Player'}</h2>
      <button class="btn btn-ghost btn-sm" data-close-modal>✕</button>
    </div>
    <form id="player-form" style="display:flex;flex-direction:column;gap:12px">
      <div class="field-row">
        <label class="field-label">Player Name</label>
        <input id="pl-name" class="input" required value="${esc(player?.name || '')}" />
      </div>
      <div class="grid-2">
        <div class="field-row">
          <label class="field-label">Club</label>
          <select id="pl-team" class="select">
            ${state.teams
      .map(
        (t) => `<option value="${esc(t.id)}" ${player?.teamId === t.id ? 'selected' : ''}>${esc(t.name)}</option>`
      )
      .join('')}
          </select>
        </div>
        <div class="field-row">
          <label class="field-label">Position</label>
          <select id="pl-pos" class="select">
            ${['GK', 'CB', 'CM', 'ST']
      .map((pos) => `<option value="${pos}" ${player?.position === pos ? 'selected' : ''}>${pos}</option>`)
      .join('')}
          </select>
        </div>
      </div>
      <div class="grid-2">
        <div class="field-row">
          <label class="field-label">Jersey #</label>
          <input id="pl-jersey" class="input" type="number" min="0" max="99" value="${player?.jerseyNumber ?? 10}" />
        </div>
        <div class="field-row">
          <label class="field-label">Matches Played</label>
          <input id="pl-mp" class="input" type="number" min="0" value="${player?.matchesPlayed ?? 0}" />
        </div>
        <div class="field-row">
          <label class="field-label">Goals</label>
          <input id="pl-goals" class="input" type="number" min="0" value="${player?.goals ?? 0}" />
        </div>
        <div class="field-row">
          <label class="field-label">Assists</label>
          <input id="pl-assists" class="input" type="number" min="0" value="${player?.assists ?? 0}" />
        </div>
        <div class="field-row">
          <label class="field-label">Clean Sheets</label>
          <input id="pl-cs" class="input" type="number" min="0" value="${player?.cleanSheets ?? 0}" />
        </div>
        <div class="field-row">
          <label class="field-label">Saves</label>
          <input id="pl-saves" class="input" type="number" min="0" value="${player?.saves ?? 0}" />
        </div>
        <div class="field-row">
          <label class="field-label">Yellow Cards</label>
          <input id="pl-yc" class="input" type="number" min="0" value="${player?.yellowCards ?? 0}" />
        </div>
        <div class="field-row">
          <label class="field-label">Red Cards</label>
          <input id="pl-rc" class="input" type="number" min="0" value="${player?.redCards ?? 0}" />
        </div>
      </div>
      <label style="display:flex;align-items:center;gap:8px;font-size:13px">
        <input id="pl-avail" type="checkbox" ${player?.isAvailable !== false ? 'checked' : ''} />
        Available for selection
      </label>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-close-modal>Cancel</button>
        <button type="submit" class="btn btn-primary">Save Player</button>
      </div>
    </form>
  `;
}

function renderFixtureEditorBody(fixture) {
  const defaultHome = fixture?.homeTeamId || state.teams[0]?.id || '';
  const defaultAway = fixture?.awayTeamId || state.teams[1]?.id || state.teams[0]?.id || '';
  return `
    <div class="modal-header">
      <h2 class="modal-title">${fixture ? 'Edit Fixture' : 'Schedule Fixture'}</h2>
      <button class="btn btn-ghost btn-sm" data-close-modal>✕</button>
    </div>
    <form id="fixture-form" style="display:flex;flex-direction:column;gap:12px">
      <div class="grid-2">
        <div class="field-row">
          <label class="field-label">Home Club</label>
          <select id="fx-home" class="select">
            ${state.teams.map((t) => `<option value="${esc(t.id)}" ${defaultHome === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field-row">
          <label class="field-label">Away Club</label>
          <select id="fx-away" class="select">
            ${state.teams.map((t) => `<option value="${esc(t.id)}" ${defaultAway === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid-2">
        <div class="field-row">
          <label class="field-label">Matchday</label>
          <input id="fx-md" class="input" type="number" min="1" value="${fixture?.matchday ?? 1}" />
        </div>
        <div class="field-row">
          <label class="field-label">Status</label>
          <select id="fx-status" class="select">
            ${['UPCOMING', 'LIVE', 'COMPLETED']
      .map((st) => `<option value="${st}" ${fixture?.status === st ? 'selected' : ''}>${st}</option>`)
      .join('')}
          </select>
        </div>
      </div>
      <div class="field-row">
        <label class="field-label">Schedule Label</label>
        <input id="fx-date" class="input" value="${esc(fixture?.dateLabel || 'Matchday 1 • Sat 8:00 PM')}" />
      </div>
      <div class="field-row">
        <label class="field-label">Venue</label>
        <input id="fx-venue" class="input" value="${esc(fixture?.venue || 'OSL Arena')}" />
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-close-modal>Cancel</button>
        <button type="submit" class="btn btn-primary">Save Fixture</button>
      </div>
    </form>
  `;
}

function renderMatchLoggerBody(fixtureId) {
  const existing = state.fixtures.find((f) => f.id === fixtureId) || null;
  const homeId = existing?.homeTeamId || state.modal.homeId || state.teams[0]?.id || '';
  const awayId = existing?.awayTeamId || state.modal.awayId || state.teams[1]?.id || state.teams[0]?.id || '';
  const playersInMatch = state.players.filter((p) => p.teamId === homeId || p.teamId === awayId);
  const existingStats = new Map(
    state.matchPlayerStats.filter((s) => s.fixtureId === existing?.id).map((s) => [s.playerId, s])
  );

  return `
    <div class="modal-header">
      <h2 class="modal-title">${existing ? 'Log / Edit Match Result' : 'Log New Match'}</h2>
      <button class="btn btn-ghost btn-sm" data-close-modal>✕</button>
    </div>
    <form id="logger-form" style="display:flex;flex-direction:column;gap:12px">
      <div class="grid-2">
        <div class="field-row">
          <label class="field-label">Home Club</label>
          <select id="lg-home" class="select" ${existing ? 'disabled' : ''}>
            ${state.teams.map((t) => `<option value="${esc(t.id)}" ${homeId === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field-row">
          <label class="field-label">Away Club</label>
          <select id="lg-away" class="select" ${existing ? 'disabled' : ''}>
            ${state.teams.map((t) => `<option value="${esc(t.id)}" ${awayId === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="grid-2">
        <div class="field-row">
          <label class="field-label">Home Score</label>
          <input id="lg-hscore" class="input" type="number" min="0" max="99" value="${existing?.homeScore ?? 0}" />
        </div>
        <div class="field-row">
          <label class="field-label">Away Score</label>
          <input id="lg-ascore" class="input" type="number" min="0" max="99" value="${existing?.awayScore ?? 0}" />
        </div>
      </div>

      <div class="grid-2">
        <div class="field-row">
          <label class="field-label">Matchday</label>
          <input id="lg-md" class="input" type="number" min="1" value="${existing?.matchday ?? 1}" />
        </div>
        <div class="field-row">
          <label class="field-label">Match Status</label>
          <select id="lg-status" class="select">
            <option value="COMPLETED" ${existing?.status !== 'LIVE' ? 'selected' : ''}>COMPLETED</option>
            <option value="LIVE" ${existing?.status === 'LIVE' ? 'selected' : ''}>LIVE</option>
          </select>
        </div>
      </div>

      <div class="field-row">
        <label class="field-label">Date / Venue</label>
        <input id="lg-date" class="input" value="${esc(existing?.dateLabel || 'Matchday 1')}" />
      </div>

      <div>
        <div class="section-kicker" style="margin-bottom:6px">Player Match Contributions</div>
        <div style="max-height:220px;overflow-y:auto;display:flex;flex-direction:column;gap:8px">
          ${playersInMatch
      .map((p) => {
        const s = existingStats.get(p.id);
        const team = teamById(p.teamId);
        return `
                <div class="card card-elevated" style="padding:10px" data-contrib-player="${esc(p.id)}">
                  <div class="row-between" style="margin-bottom:6px">
                    <strong>#${p.jerseyNumber} ${esc(p.name)}</strong>
                    <span class="muted" style="font-size:11px">${esc(team?.name || '')} • ${esc(p.position)}</span>
                  </div>
                  <div class="row-wrap" style="font-size:12px">
                    <label>G <input type="number" min="0" max="20" value="${s?.goals ?? 0}" class="input" style="width:56px;padding:4px 6px" data-stat="goals" /></label>
                    <label>A <input type="number" min="0" max="20" value="${s?.assists ?? 0}" class="input" style="width:56px;padding:4px 6px" data-stat="assists" /></label>
                    <label>YC <input type="number" min="0" max="2" value="${s?.yellowCards ?? 0}" class="input" style="width:52px;padding:4px 6px" data-stat="yellowCards" /></label>
                    <label>MOTM <input type="checkbox" ${s?.motmAwards > 0 ? 'checked' : ''} data-stat="motm" /></label>
                  </div>
                </div>
              `;
      })
      .join('')}
        </div>
      </div>

      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-close-modal>Cancel</button>
        <button type="submit" class="btn btn-primary">Save Match & Update Standings</button>
      </div>
    </form>
  `;
}

function renderTransferEditorBody() {
  return `
    <div class="modal-header">
      <h2 class="modal-title">Record Transfer / Quick Swap</h2>
      <button class="btn btn-ghost btn-sm" data-close-modal>✕</button>
    </div>
    <form id="transfer-form" style="display:flex;flex-direction:column;gap:12px">
      <div class="field-row">
        <label class="field-label">Player</label>
        <select id="tr-player" class="select">
          ${state.players
      .map((p) => `<option value="${esc(p.id)}">${esc(p.name)} (${esc(teamById(p.teamId)?.name || '')})</option>`)
      .join('')}
        </select>
      </div>
      <div class="field-row">
        <label class="field-label">Destination Club</label>
        <select id="tr-to" class="select">
          ${state.teams.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}
        </select>
      </div>
      <div class="grid-2">
        <div class="field-row">
          <label class="field-label">Type</label>
          <select id="tr-type" class="select">
            <option value="SWAP">Quick Swap</option>
            <option value="INCOMING">Incoming</option>
            <option value="OUTGOING">Outgoing</option>
          </select>
        </div>
        <div class="field-row">
          <label class="field-label">Status</label>
          <select id="tr-status" class="select">
            <option value="COMPLETED">COMPLETED (Immediate)</option>
            <option value="PENDING">PENDING</option>
            <option value="ACCEPTED">ACCEPTED</option>
          </select>
        </div>
      </div>
      <div class="field-row">
        <label class="field-label">Fee / Notes</label>
        <input id="tr-fee" class="input" value="Quick Swap" />
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-close-modal>Cancel</button>
        <button type="submit" class="btn btn-primary">Save Transfer</button>
      </div>
    </form>
  `;
}

function bindModalEvents() {
  document.getElementById('admin-login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('admin-email-input').value;
    const password = document.getElementById('admin-pass-input').value;
    const errEl = document.getElementById('admin-login-err');
    try {
      await signInAdmin(email, password);
      state.adminError = null;
      closeModal();
      showToast('Admin mode unlocked', 'success');
    } catch (err) {
      if (err.uid) {
        state.pendingAdminUid = err.uid;
        state.adminError = err.isNetworkError ? err.message : null;
        render();
        renderModal();
      } else if (errEl) {
        errEl.textContent = err.message || 'Sign in failed';
        errEl.style.display = 'block';
      }
    }
  });

  document.getElementById('admin-logout-btn')?.addEventListener('click', async () => {
    try {
      await signOutAdmin();
    } catch (err) {
      console.error('[Winter Hacks Admin] Sign out failed:', err);
    } finally {
      state.isAdmin = false;
      state.adminEmail = null;
      state.pendingAdminUid = null;
      state.adminError = null;
      closeModal();
      render();
      showToast('Signed out. Viewer mode active.');
    }
  });

  document.getElementById('copy-uid-btn')?.addEventListener('click', async () => {
    if (!state.pendingAdminUid) return;
    try {
      await navigator.clipboard.writeText(state.pendingAdminUid);
      showToast('Admin UID copied to clipboard', 'success');
    } catch {
      showToast('Select and copy the UID manually', 'info');
    }
  });

  document.getElementById('recheck-admin-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const errEl = document.getElementById('admin-recheck-err');
    const originalLabel = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Verifying...';
    if (errEl) {
      errEl.style.display = 'none';
      errEl.textContent = '';
    }
    try {
      const ok = await recheckCurrentAdmin(true);
      if (ok) {
        state.isAdmin = true;
        state.adminEmail = state.adminEmail || 'Admin';
        state.pendingAdminUid = null;
        state.adminError = null;
        closeModal();
        render();
        showToast('Admin access verified', 'success');
      } else {
        const missingMsg = `Document admins/${state.pendingAdminUid || 'uid'} does not exist on Firestore server.`;
        state.adminError = missingMsg;
        if (errEl) {
          errEl.textContent = missingMsg;
          errEl.style.display = 'block';
        }
        showToast('UID still not listed in admins collection', 'error');
      }
    } catch (err) {
      const connMsg = err?.message || 'Failed to reach Firestore server to verify admin status.';
      state.adminError = connMsg;
      if (errEl) {
        errEl.textContent = connMsg;
        errEl.style.display = 'block';
      }
      showToast(connMsg, 'error');
    } finally {
      if (btn.isConnected) {
        btn.disabled = false;
        btn.textContent = originalLabel;
      }
    }
  });

  document.getElementById('save-settings-btn')?.addEventListener('click', async () => {
    try {
      await saveSettingsToCloud(state, {
        tournamentName: document.getElementById('settings-name').value,
        seasonLabel: document.getElementById('settings-season').value,
        tournamentStatus: document.getElementById('settings-status').value,
        darkThemeEnabled: state.themeMode === 'arctic'
      });
      closeModal();
      showToast('Settings saved to Firestore', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('seed-cloud-btn')?.addEventListener('click', async () => {
    try {
      await seedCloudFromSample(state);
      closeModal();
      showToast('Initial seed pushed to Cloud Firestore', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  modalRoot.querySelector('[data-switch-logger]')?.addEventListener('click', (e) => {
    const fid = e.currentTarget.getAttribute('data-switch-logger');
    state.modal = { type: 'match-logger', fixtureId: fid };
    renderModal();
  });

  const updateTeamPreview = () => {
    const previewEl = document.getElementById('team-crest-preview');
    if (!previewEl) return;
    const existing = state.modal?.team || null;
    previewEl.innerHTML = renderTeamEditorPreview({
      name: document.getElementById('team-name')?.value || '',
      primaryColorHex: document.getElementById('team-color')?.value || '#232F3E',
      badgeIcon: existing?.badgeIcon || '',
      logoUrl: document.getElementById('team-logo-url')?.value || ''
    });
  };

  const colorInput = document.getElementById('team-color');
  const colorPicker = document.getElementById('team-color-picker');
  colorPicker?.addEventListener('input', (e) => {
    if (colorInput) {
      colorInput.value = e.target.value.toUpperCase();
      updateTeamPreview();
    }
  });
  colorInput?.addEventListener('input', (e) => {
    if (colorPicker && /^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
      colorPicker.value = e.target.value;
    }
  });

  ['team-name', 'team-color', 'team-logo-url'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', updateTeamPreview);
  });

  modalRoot.querySelectorAll('[data-logo-preset]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const input = document.getElementById('team-logo-url');
      if (input) {
        input.value = chip.getAttribute('data-logo-preset') || '';
        updateTeamPreview();
      }
    });
  });

  document.getElementById('team-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const existing = state.modal.team;
      await saveTeamToCloud(state, {
        ...(existing || {}),
        name: document.getElementById('team-name').value,
        primaryColorHex: document.getElementById('team-color').value,
        logoUrl: document.getElementById('team-logo-url').value.trim()
      });
      closeModal();
      showToast('Club saved', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('player-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const existing = state.modal.player;
      await savePlayerToCloud(state, {
        ...(existing || {}),
        name: document.getElementById('pl-name').value,
        teamId: document.getElementById('pl-team').value,
        position: document.getElementById('pl-pos').value,
        jerseyNumber: Number(document.getElementById('pl-jersey').value),
        matchesPlayed: Number(document.getElementById('pl-mp').value),
        goals: Number(document.getElementById('pl-goals').value),
        assists: Number(document.getElementById('pl-assists').value),
        cleanSheets: Number(document.getElementById('pl-cs').value),
        saves: Number(document.getElementById('pl-saves').value),
        yellowCards: Number(document.getElementById('pl-yc').value),
        redCards: Number(document.getElementById('pl-rc').value),
        isAvailable: document.getElementById('pl-avail').checked
      });
      closeModal();
      showToast('Player saved', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('fixture-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const homeTeamId = document.getElementById('fx-home').value;
    const awayTeamId = document.getElementById('fx-away').value;
    if (homeTeamId === awayTeamId) {
      showToast('Home and Away clubs must be different', 'error');
      return;
    }
    try {
      const existing = state.modal.fixture;
      await saveFixtureToCloud(state, {
        ...(existing || {}),
        homeTeamId,
        awayTeamId,
        matchday: Number(document.getElementById('fx-md').value),
        status: document.getElementById('fx-status').value,
        dateLabel: document.getElementById('fx-date').value,
        venue: document.getElementById('fx-venue').value
      });
      closeModal();
      showToast('Fixture saved', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('lg-home')?.addEventListener('change', (e) => {
    state.modal.homeId = e.target.value;
    renderModal();
  });

  document.getElementById('lg-away')?.addEventListener('change', (e) => {
    state.modal.awayId = e.target.value;
    renderModal();
  });

  document.getElementById('logger-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const homeTeamId = document.getElementById('lg-home').value;
    const awayTeamId = document.getElementById('lg-away').value;
    if (homeTeamId === awayTeamId) {
      showToast('Home and Away clubs must be different', 'error');
      return;
    }
    const contribs = [];
    modalRoot.querySelectorAll('[data-contrib-player]').forEach((row) => {
      const playerId = row.getAttribute('data-contrib-player');
      const player = playerById(playerId);
      if (!player) return;
      const goals = Number(row.querySelector('[data-stat="goals"]').value || 0);
      const assists = Number(row.querySelector('[data-stat="assists"]').value || 0);
      const yellowCards = Number(row.querySelector('[data-stat="yellowCards"]').value || 0);
      const motmAwards = row.querySelector('[data-stat="motm"]').checked ? 1 : 0;
      const played = goals > 0 || assists > 0 || yellowCards > 0 || motmAwards > 0 ? 1 : 0;
      contribs.push({
        player,
        matchesPlayed: played,
        goals,
        assists,
        cleanSheets: 0,
        saves: 0,
        yellowCards,
        redCards: 0,
        motmAwards
      });
    });
    try {
      await saveMatchResultToCloud(state, {
        fixtureId: state.modal.fixtureId || null,
        homeTeamId,
        awayTeamId,
        homeScore: Number(document.getElementById('lg-hscore').value),
        awayScore: Number(document.getElementById('lg-ascore').value),
        matchday: Number(document.getElementById('lg-md').value),
        status: document.getElementById('lg-status').value,
        dateLabel: document.getElementById('lg-date').value,
        venue: 'OSL Arena',
        playerContributions: contribs
      });
      closeModal();
      showToast('Match logged & standings updated', 'success');
    } catch (err) {
      showToast(err?.message || 'Missing or insufficient permissions.', 'error');
    }
  });

  document.getElementById('transfer-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const player = playerById(document.getElementById('tr-player').value);
    const toTeamId = document.getElementById('tr-to').value;
    if (!player || player.teamId === toTeamId) {
      showToast('Select a different destination club for this player', 'error');
      return;
    }
    try {
      await saveTransferToCloud(state, {
        playerId: player.id,
        playerName: player.name,
        fromTeamId: player.teamId,
        toTeamId,
        type: document.getElementById('tr-type').value,
        status: document.getElementById('tr-status').value,
        feeLabel: document.getElementById('tr-fee').value,
        notes: ''
      });
      closeModal();
      showToast('Transfer saved', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

subscribeLeagueData({
  onStatePatch: (patch) => {
    Object.assign(state, patch);
    render();
    if (
      state.modal?.type === 'admin' &&
      ('isAdmin' in patch || 'pendingAdminUid' in patch || 'adminError' in patch)
    ) {
      renderModal();
    }
  },
  onToast: showToast
});
