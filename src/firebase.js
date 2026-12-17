import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import {
  getAuth,
  getIdTokenResult,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  initializeFirestore,
  onSnapshot,
  setDoc,
  writeBatch
} from "firebase/firestore";
import { recalculateStandings } from "./standings.js";
import { SAMPLE_SEED_DATA } from "./seed-fallback.js";

// Firebase web configuration (shared backend data model with OSL Manager)
export const firebaseConfig = {
  apiKey: "AIzaSyDUlXQZ9mACrkWRmH0cEWjkyDubuEnzLzM",
  authDomain: "osl-manager-f901c.firebaseapp.com",
  projectId: "osl-manager-f901c",
  storageBucket: "osl-manager-f901c.firebasestorage.app",
  messagingSenderId: "177413582272",
  appId: "1:177413582272:web:e0b7c5bf134d4a1feb2c25",
  measurementId: "G-DH230GCSF7"
};

export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig &&
    firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    !String(firebaseConfig.apiKey).startsWith("YOUR_")
  );
}

const configured = isFirebaseConfigured();

export const app = configured ? initializeApp(firebaseConfig) : null;
export const db = app
  ? initializeFirestore(app, { experimentalAutoDetectLongPolling: true })
  : null;
export const auth = app ? getAuth(app) : null;
export let analytics = null;

if (app && typeof window !== "undefined") {
  isSupported()
    .then((supported) => {
      if (supported) {
        try {
          analytics = getAnalytics(app);
        } catch {
          analytics = null;
        }
      }
    })
    .catch(() => {
      analytics = null;
    });
}

function generateId(prefix) {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function clampInt(value, min, max, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.trunc(n)));
}

function sanitizeHexColor(hex) {
  const str = String(hex || "").trim();
  if (/^#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$/.test(str)) {
    return str;
  }
  return "#FF9900";
}

function toSettingsDoc(settings = {}) {
  return {
    tournamentName: String(settings.tournamentName || "OSL Championship").trim().slice(0, 80) || "OSL Championship",
    seasonLabel: String(settings.seasonLabel || "Season 2026").trim().slice(0, 40) || "Season 2026",
    tournamentStatus: String(settings.tournamentStatus || "League Stage Active").trim().slice(0, 60) || "League Stage Active",
    darkThemeEnabled: settings.darkThemeEnabled !== false
  };
}

function toTeamDoc(team = {}, fallbackId = null) {
  const id = String(team.id || fallbackId || generateId("team")).trim().slice(0, 64);
  return {
    id,
    name: String(team.name || "Club").trim().slice(0, 60) || "Club",
    primaryColorHex: sanitizeHexColor(team.primaryColorHex),
    badgeIcon: String(team.badgeIcon || "").slice(0, 40),
    logoUrl: String(team.logoUrl || "").trim().slice(0, 500),
    played: clampInt(team.played, 0, 500, 0),
    won: clampInt(team.won, 0, 500, 0),
    drawn: clampInt(team.drawn, 0, 500, 0),
    lost: clampInt(team.lost, 0, 500, 0),
    goalsFor: clampInt(team.goalsFor, 0, 5000, 0),
    goalsAgainst: clampInt(team.goalsAgainst, 0, 5000, 0),
    points: clampInt(team.points, 0, 2000, 0)
  };
}

function toPlayerDoc(player = {}, fallbackId = null) {
  const id = String(player.id || fallbackId || generateId("p")).trim().slice(0, 64);
  const validPos = ["GK", "CB", "CM", "ST"].includes(player.position) ? player.position : "CM";
  return {
    id,
    name: String(player.name || "Player").trim().slice(0, 60) || "Player",
    teamId: String(player.teamId || "").trim().slice(0, 64),
    position: validPos,
    jerseyNumber: clampInt(player.jerseyNumber, 0, 99, 10),
    matchesPlayed: clampInt(player.matchesPlayed, 0, 500, 0),
    goals: clampInt(player.goals, 0, 2000, 0),
    assists: clampInt(player.assists, 0, 2000, 0),
    cleanSheets: clampInt(player.cleanSheets, 0, 500, 0),
    saves: clampInt(player.saves, 0, 5000, 0),
    yellowCards: clampInt(player.yellowCards, 0, 500, 0),
    redCards: clampInt(player.redCards, 0, 500, 0),
    motmAwards: clampInt(player.motmAwards, 0, 500, 0),
    isAvailable: player.isAvailable !== false
  };
}

function toFixtureDoc(fixture = {}, fallbackId = null) {
  const id = String(fixture.id || fallbackId || generateId("f")).trim().slice(0, 64);
  const status = ["UPCOMING", "LIVE", "COMPLETED"].includes(fixture.status) ? fixture.status : "UPCOMING";
  const homeScore =
    fixture.homeScore === null || fixture.homeScore === undefined || status === "UPCOMING"
      ? null
      : clampInt(fixture.homeScore, 0, 99, 0);
  const awayScore =
    fixture.awayScore === null || fixture.awayScore === undefined || status === "UPCOMING"
      ? null
      : clampInt(fixture.awayScore, 0, 99, 0);

  return {
    id,
    matchday: clampInt(fixture.matchday, 1, 200, 1),
    homeTeamId: String(fixture.homeTeamId || "").trim().slice(0, 64),
    awayTeamId: String(fixture.awayTeamId || "").trim().slice(0, 64),
    homeScore,
    awayScore,
    status,
    dateLabel: String(fixture.dateLabel || "").trim().slice(0, 80),
    venue: String(fixture.venue || "OSL Arena").trim().slice(0, 80) || "OSL Arena"
  };
}

function toMatchPlayerStatDoc(stat = {}, fallbackId = null) {
  const id = String(stat.id || fallbackId || `${stat.fixtureId}_${stat.playerId}`).trim().slice(0, 128);
  return {
    id,
    fixtureId: String(stat.fixtureId || "").trim().slice(0, 64),
    playerId: String(stat.playerId || "").trim().slice(0, 64),
    teamId: String(stat.teamId || "").trim().slice(0, 64),
    matchesPlayed: clampInt(stat.matchesPlayed, 0, 10, 0),
    goals: clampInt(stat.goals, 0, 50, 0),
    assists: clampInt(stat.assists, 0, 50, 0),
    cleanSheets: clampInt(stat.cleanSheets, 0, 10, 0),
    saves: clampInt(stat.saves, 0, 100, 0),
    yellowCards: clampInt(stat.yellowCards, 0, 10, 0),
    redCards: clampInt(stat.redCards, 0, 10, 0),
    motmAwards: clampInt(stat.motmAwards, 0, 10, 0)
  };
}

function toTransferDoc(transfer = {}, fallbackId = null) {
  const id = String(transfer.id || fallbackId || generateId("tr")).trim().slice(0, 64);
  const type = ["INCOMING", "OUTGOING", "SWAP"].includes(transfer.type) ? transfer.type : "SWAP";
  const status = ["PENDING", "ACCEPTED", "DECLINED", "COMPLETED"].includes(transfer.status)
    ? transfer.status
    : "PENDING";

  return {
    id,
    playerId: String(transfer.playerId || "").trim().slice(0, 64),
    playerName: String(transfer.playerName || "Player").trim().slice(0, 60) || "Player",
    fromTeamId: String(transfer.fromTeamId || "").trim().slice(0, 64),
    toTeamId: String(transfer.toTeamId || "").trim().slice(0, 64),
    type,
    status,
    feeLabel: String(transfer.feeLabel || "Free Transfer").trim().slice(0, 60) || "Free Transfer",
    notes: String(transfer.notes || "").trim().slice(0, 300),
    timestampMillis: clampInt(transfer.timestampMillis || Date.now(), 0, 9999999999999, Date.now())
  };
}

async function commitOperations(operations) {
  if (!db) throw new Error("Firebase is not configured.");
  if (operations.length === 0) return;

  const CHUNK_SIZE = 450;
  for (let i = 0; i < operations.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    const chunk = operations.slice(i, i + CHUNK_SIZE);
    for (const op of chunk) {
      if (op.type === "set") {
        batch.set(op.ref, op.data);
      } else if (op.type === "delete") {
        batch.delete(op.ref);
      }
    }
    await batch.commit();
  }
}

async function waitForAuthUser() {
  if (!auth) throw new Error("Firebase Auth is not configured.");
  if (typeof auth.authStateReady === "function") {
    await auth.authStateReady();
  }
  if (auth.currentUser) {
    return auth.currentUser;
  }
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        unsub();
        resolve(auth.currentUser || null);
      }
    }, 3000);
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        unsub();
        resolve(user || null);
      }
    });
  });
}

function getFirestoreDiagnostics() {
  const projectId = db?.app?.options?.projectId || app?.options?.projectId || firebaseConfig.projectId;
  const databaseId = db?._databaseId?.database || "(default)";
  return { projectId, databaseId };
}

function isNetworkOrOfflineError(err) {
  const code = String(err?.code || "").toLowerCase();
  const msg = String(err?.message || "").toLowerCase();
  return (
    code === "unavailable" ||
    code.endsWith("/unavailable") ||
    code === "deadline-exceeded" ||
    code.endsWith("/deadline-exceeded") ||
    msg.includes("offline") ||
    msg.includes("network") ||
    msg.includes("could not reach") ||
    msg.includes("failed to fetch") ||
    msg.includes("err_connection") ||
    msg.includes("err_name_not_resolved") ||
    msg.includes("transport")
  );
}

async function verifyAdminUser(user, forceServer = false) {
  if (!user || !db) return false;
  const uid = String(user.uid || "").trim();
  if (!uid) return false;

  const { projectId, databaseId } = getFirestoreDiagnostics();

  try {
    const tokenResult = await getIdTokenResult(user, forceServer);
    if (tokenResult?.claims?.admin === true) {
      return true;
    }
  } catch (tokenErr) {
    console.warn("[Winter Hacks Admin] Token claim check failed; checking admins/{uid}:", tokenErr);
  }

  const adminPath = `admins/${uid}`;
  const adminRef = doc(db, "admins", uid);
  let snap;

  if (forceServer) {
    try {
      snap = await getDocFromServer(adminRef);
    } catch (serverErr) {
      if (isNetworkOrOfflineError(serverErr)) {
        try {
          snap = await getDoc(adminRef);
        } catch {
          const netErr = new Error(
            "Unable to reach Firestore server to verify admin status. Check your internet/DNS connection and click Verify Again."
          );
          netErr.isNetworkError = true;
          netErr.cause = serverErr;
          throw netErr;
        }

        const cachedExists = snap.exists();
        const cachedFromCache = Boolean(snap.metadata?.fromCache);

        if (!cachedExists && cachedFromCache) {
          try {
            const restExists = await checkAdminViaRest(user, uid, projectId, databaseId, true);
            return restExists;
          } catch (restErr) {
            console.error(`[Winter Hacks Admin] REST fallback failed for ${adminPath}:`, restErr);
          }
          const netErr = new Error(
            "Unable to reach Firestore server to verify admin status. Check your internet/DNS connection and click Verify Again."
          );
          netErr.isNetworkError = true;
          netErr.cause = serverErr;
          throw netErr;
        }
        return cachedExists;
      }

      throw serverErr;
    }
  } else {
    snap = await getDoc(adminRef);
  }

  const exists = snap.exists();
  const fromCache = Boolean(snap.metadata?.fromCache);

  if (exists) {
    return true;
  }

  try {
    const restExists = await checkAdminViaRest(user, uid, projectId, databaseId, forceServer);
    if (restExists) {
      return true;
    }
  } catch (restErr) {
    if (fromCache) {
      const netErr = new Error(
        "Unable to reach Firestore server to verify admin status. Check your internet/DNS connection and click Verify Again."
      );
      netErr.isNetworkError = true;
      netErr.cause = restErr;
      throw netErr;
    }
    throw restErr;
  }

  if (fromCache) {
    const netErr = new Error(
      "Unable to reach Firestore server to verify admin status. Check your internet/DNS connection and click Verify Again."
    );
    netErr.isNetworkError = true;
    throw netErr;
  }

  return false;
}

async function checkAdminViaRest(user, uid, projectId, databaseId, forceRefreshToken = true) {
  const idToken = await user.getIdToken(forceRefreshToken);
  const dbName = databaseId || "(default)";
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(dbName)}/documents/admins/${encodeURIComponent(
    uid
  )}?key=${encodeURIComponent(firebaseConfig.apiKey)}`;

  const res = await fetch(url, {
    method: "GET",
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${idToken}`
    }
  });

  const bodyText = await res.text();
  let parsedBody = null;
  try {
    parsedBody = JSON.parse(bodyText);
  } catch {
    parsedBody = bodyText;
  }

  if (res.status === 200) return true;
  if (res.status === 404) return false;
  const msg = parsedBody?.error?.message || `Firestore REST returned HTTP ${res.status}`;
  throw new Error(msg);
}

export async function signInAdmin(email, password) {
  if (!auth) throw new Error("Firebase Auth is not configured.");
  const credential = await signInWithEmailAndPassword(auth, String(email || "").trim(), password);
  const uid = String(credential.user.uid || "").trim();
  try {
    const ok = await verifyAdminUser(credential.user, true);
    if (!ok) {
      const err = new Error(`Signed in, but admins/${uid} does not exist on Firestore.`);
      err.uid = uid;
      throw err;
    }
    return credential.user;
  } catch (err) {
    if (err?.isNetworkError && !err.uid) {
      err.uid = uid;
    }
    throw err;
  }
}

export async function signOutAdmin() {
  if (!auth) return;
  await signOut(auth);
}

export async function recheckCurrentAdmin(forceServer = true) {
  const currentUser = await waitForAuthUser();
  const uid = currentUser?.uid ? String(currentUser.uid).trim() : null;
  if (!currentUser || !uid) {
    throw new Error("No signed-in Firebase user session found. Please sign in again.");
  }
  return verifyAdminUser(currentUser, forceServer);
}

export async function saveSettingsToCloud(_state, settingsInput = {}) {
  if (!db) throw new Error("Firebase is not configured.");
  await setDoc(doc(db, "tournament", "settings"), toSettingsDoc(settingsInput));
}

export async function saveTeamToCloud(_state, teamInput = {}) {
  if (!db) throw new Error("Firebase is not configured.");
  const teamDoc = toTeamDoc(teamInput);
  await setDoc(doc(db, "teams", teamDoc.id), teamDoc);
}

export async function deleteTeamFromCloud(state, teamId) {
  if (!db || !teamId) return;
  const ops = [{ type: "delete", ref: doc(db, "teams", String(teamId)) }];

  const deletedPlayerIds = new Set();
  for (const p of state?.players || []) {
    if (p.teamId === teamId) {
      deletedPlayerIds.add(p.id);
      ops.push({ type: "delete", ref: doc(db, "players", String(p.id)) });
    }
  }

  const deletedFixtureIds = new Set();
  const remainingFixtures = [];
  for (const f of state?.fixtures || []) {
    if (f.homeTeamId === teamId || f.awayTeamId === teamId) {
      deletedFixtureIds.add(f.id);
      ops.push({ type: "delete", ref: doc(db, "fixtures", String(f.id)) });
    } else {
      remainingFixtures.push(f);
    }
  }

  for (const s of state?.matchPlayerStats || []) {
    if (s.teamId === teamId || deletedPlayerIds.has(s.playerId) || deletedFixtureIds.has(s.fixtureId)) {
      ops.push({ type: "delete", ref: doc(db, "match_player_stats", String(s.id)) });
    }
  }

  for (const tr of state?.transfers || []) {
    if (tr.fromTeamId === teamId || tr.toTeamId === teamId || deletedPlayerIds.has(tr.playerId)) {
      ops.push({ type: "delete", ref: doc(db, "transfers", String(tr.id)) });
    }
  }

  const remainingTeams = (state?.teams || []).filter((t) => t.id !== teamId);
  const recalculated = recalculateStandings(remainingTeams, remainingFixtures);
  for (const t of recalculated) {
    ops.push({ type: "set", ref: doc(db, "teams", String(t.id)), data: toTeamDoc(t) });
  }

  await commitOperations(ops);
}

export async function savePlayerToCloud(_state, playerInput = {}) {
  if (!db) throw new Error("Firebase is not configured.");
  const playerDoc = toPlayerDoc(playerInput);
  await setDoc(doc(db, "players", playerDoc.id), playerDoc);
}

export async function deletePlayerFromCloud(state, playerId) {
  if (!db || !playerId) return;
  const ops = [{ type: "delete", ref: doc(db, "players", String(playerId)) }];
  for (const s of state?.matchPlayerStats || []) {
    if (s.playerId === playerId) {
      ops.push({ type: "delete", ref: doc(db, "match_player_stats", String(s.id)) });
    }
  }
  await commitOperations(ops);
}

export async function saveFixtureToCloud(state, fixtureInput = {}) {
  if (!db) throw new Error("Firebase is not configured.");
  const fixtureDoc = toFixtureDoc(fixtureInput);
  const ops = [{ type: "set", ref: doc(db, "fixtures", fixtureDoc.id), data: fixtureDoc }];

  const existingFixtures = state?.fixtures || [];
  const hasExisting = existingFixtures.some((f) => f.id === fixtureDoc.id);
  const nextFixtures = hasExisting
    ? existingFixtures.map((f) => (f.id === fixtureDoc.id ? fixtureDoc : f))
    : [...existingFixtures, fixtureDoc];

  const recalculated = recalculateStandings(state?.teams || [], nextFixtures);
  for (const t of recalculated) {
    ops.push({ type: "set", ref: doc(db, "teams", String(t.id)), data: toTeamDoc(t) });
  }

  await commitOperations(ops);
}

export async function deleteFixtureFromCloud(state, fixtureId) {
  if (!db || !fixtureId) return;
  const ops = [{ type: "delete", ref: doc(db, "fixtures", String(fixtureId)) }];

  const statsToRevert = (state?.matchPlayerStats || []).filter((s) => s.fixtureId === fixtureId);
  const playerMap = new Map((state?.players || []).map((p) => [p.id, p]));

  for (const s of statsToRevert) {
    ops.push({ type: "delete", ref: doc(db, "match_player_stats", String(s.id)) });
    const player = playerMap.get(s.playerId);
    if (player) {
      const reverted = toPlayerDoc({
        ...player,
        matchesPlayed: Math.max(0, (player.matchesPlayed || 0) - (s.matchesPlayed || 0)),
        goals: Math.max(0, (player.goals || 0) - (s.goals || 0)),
        assists: Math.max(0, (player.assists || 0) - (s.assists || 0)),
        cleanSheets: Math.max(0, (player.cleanSheets || 0) - (s.cleanSheets || 0)),
        saves: Math.max(0, (player.saves || 0) - (s.saves || 0)),
        yellowCards: Math.max(0, (player.yellowCards || 0) - (s.yellowCards || 0)),
        redCards: Math.max(0, (player.redCards || 0) - (s.redCards || 0)),
        motmAwards: Math.max(0, (player.motmAwards || 0) - (s.motmAwards || 0))
      });
      ops.push({ type: "set", ref: doc(db, "players", String(reverted.id)), data: reverted });
    }
  }

  const remainingFixtures = (state?.fixtures || []).filter((f) => f.id !== fixtureId);
  const recalculated = recalculateStandings(state?.teams || [], remainingFixtures);
  for (const t of recalculated) {
    ops.push({ type: "set", ref: doc(db, "teams", String(t.id)), data: toTeamDoc(t) });
  }

  await commitOperations(ops);
}

export async function saveMatchResultToCloud(state, matchInput = {}) {
  if (!db) throw new Error("Firebase is not configured.");
  const existingFixture = matchInput.fixtureId
    ? (state?.fixtures || []).find((f) => f.id === matchInput.fixtureId) || null
    : null;
  const fixtureId = String(matchInput.fixtureId || generateId("f"));

  const fixtureDoc = toFixtureDoc(
    {
      ...(existingFixture || {}),
      ...matchInput,
      id: fixtureId,
      venue: existingFixture?.venue || matchInput.venue || "OSL Arena"
    },
    fixtureId
  );

  const ops = [{ type: "set", ref: doc(db, "fixtures", fixtureDoc.id), data: fixtureDoc }];

  const prevStatsForFixture = (state?.matchPlayerStats || []).filter((s) => s.fixtureId === fixtureId);
  const prevByPlayerId = new Map(prevStatsForFixture.map((s) => [s.playerId, s]));
  const handledPlayerIds = new Set();

  for (const contrib of matchInput.playerContributions || []) {
    const player = contrib?.player;
    if (!player?.id) continue;
    handledPlayerIds.add(player.id);

    const prev = prevByPlayerId.get(player.id) || {
      matchesPlayed: 0,
      goals: 0,
      assists: 0,
      cleanSheets: 0,
      saves: 0,
      yellowCards: 0,
      redCards: 0,
      motmAwards: 0
    };

    const nextStat = toMatchPlayerStatDoc({
      id: `${fixtureId}_${player.id}`,
      fixtureId,
      playerId: player.id,
      teamId: player.teamId,
      matchesPlayed: contrib.matchesPlayed || 0,
      goals: contrib.goals || 0,
      assists: contrib.assists || 0,
      cleanSheets: contrib.cleanSheets || 0,
      saves: contrib.saves || 0,
      yellowCards: contrib.yellowCards || 0,
      redCards: contrib.redCards || 0,
      motmAwards: contrib.motmAwards || 0
    });

    const hasAnyValue =
      nextStat.matchesPlayed > 0 ||
      nextStat.goals > 0 ||
      nextStat.assists > 0 ||
      nextStat.cleanSheets > 0 ||
      nextStat.saves > 0 ||
      nextStat.yellowCards > 0 ||
      nextStat.redCards > 0 ||
      nextStat.motmAwards > 0;

    if (hasAnyValue) {
      ops.push({ type: "set", ref: doc(db, "match_player_stats", nextStat.id), data: nextStat });
    } else if (prevByPlayerId.has(player.id)) {
      ops.push({ type: "delete", ref: doc(db, "match_player_stats", prev.id || nextStat.id) });
    }

    const updatedPlayer = toPlayerDoc({
      ...player,
      matchesPlayed: Math.max(0, (player.matchesPlayed || 0) + (nextStat.matchesPlayed - (prev.matchesPlayed || 0))),
      goals: Math.max(0, (player.goals || 0) + (nextStat.goals - (prev.goals || 0))),
      assists: Math.max(0, (player.assists || 0) + (nextStat.assists - (prev.assists || 0))),
      cleanSheets: Math.max(0, (player.cleanSheets || 0) + (nextStat.cleanSheets - (prev.cleanSheets || 0))),
      saves: Math.max(0, (player.saves || 0) + (nextStat.saves - (prev.saves || 0))),
      yellowCards: Math.max(0, (player.yellowCards || 0) + (nextStat.yellowCards - (prev.yellowCards || 0))),
      redCards: Math.max(0, (player.redCards || 0) + (nextStat.redCards - (prev.redCards || 0))),
      motmAwards: Math.max(0, (player.motmAwards || 0) + (nextStat.motmAwards - (prev.motmAwards || 0)))
    });
    ops.push({ type: "set", ref: doc(db, "players", updatedPlayer.id), data: updatedPlayer });
  }

  const playerMap = new Map((state?.players || []).map((p) => [p.id, p]));
  for (const prev of prevStatsForFixture) {
    if (handledPlayerIds.has(prev.playerId)) continue;
    ops.push({ type: "delete", ref: doc(db, "match_player_stats", String(prev.id)) });
    const player = playerMap.get(prev.playerId);
    if (player) {
      const reverted = toPlayerDoc({
        ...player,
        matchesPlayed: Math.max(0, (player.matchesPlayed || 0) - (prev.matchesPlayed || 0)),
        goals: Math.max(0, (player.goals || 0) - (prev.goals || 0)),
        assists: Math.max(0, (player.assists || 0) - (prev.assists || 0)),
        cleanSheets: Math.max(0, (player.cleanSheets || 0) - (prev.cleanSheets || 0)),
        saves: Math.max(0, (player.saves || 0) - (prev.saves || 0)),
        yellowCards: Math.max(0, (player.yellowCards || 0) - (prev.yellowCards || 0)),
        redCards: Math.max(0, (player.redCards || 0) - (prev.redCards || 0)),
        motmAwards: Math.max(0, (player.motmAwards || 0) - (prev.motmAwards || 0))
      });
      ops.push({ type: "set", ref: doc(db, "players", reverted.id), data: reverted });
    }
  }

  const existingFixtures = state?.fixtures || [];
  const hasExisting = existingFixtures.some((f) => f.id === fixtureDoc.id);
  const nextFixtures = hasExisting
    ? existingFixtures.map((f) => (f.id === fixtureDoc.id ? fixtureDoc : f))
    : [...existingFixtures, fixtureDoc];

  const recalculated = recalculateStandings(state?.teams || [], nextFixtures);
  for (const t of recalculated) {
    ops.push({ type: "set", ref: doc(db, "teams", String(t.id)), data: toTeamDoc(t) });
  }

  await commitOperations(ops);
}

export async function saveTransferToCloud(state, transferInput = {}) {
  if (!db) throw new Error("Firebase is not configured.");
  const transferDoc = toTransferDoc(transferInput);
  const ops = [{ type: "set", ref: doc(db, "transfers", transferDoc.id), data: transferDoc }];

  if (transferDoc.status === "COMPLETED" && transferDoc.playerId && transferDoc.toTeamId) {
    const player = (state?.players || []).find((p) => p.id === transferDoc.playerId);
    if (player && player.teamId !== transferDoc.toTeamId) {
      const movedPlayer = toPlayerDoc({ ...player, teamId: transferDoc.toTeamId });
      ops.push({ type: "set", ref: doc(db, "players", movedPlayer.id), data: movedPlayer });
    }
  }

  await commitOperations(ops);
}

export async function deleteTransferFromCloud(_state, transferId) {
  if (!db || !transferId) return;
  await commitOperations([{ type: "delete", ref: doc(db, "transfers", String(transferId)) }]);
}

export async function seedCloudFromSample(_state) {
  if (!db) throw new Error("Firebase is not configured.");
  const ops = [];

  ops.push({
    type: "set",
    ref: doc(db, "tournament", "settings"),
    data: toSettingsDoc(SAMPLE_SEED_DATA.settings)
  });

  const calculatedTeams = recalculateStandings(SAMPLE_SEED_DATA.teams, SAMPLE_SEED_DATA.fixtures);
  for (const t of calculatedTeams) {
    ops.push({ type: "set", ref: doc(db, "teams", String(t.id)), data: toTeamDoc(t) });
  }

  for (const p of SAMPLE_SEED_DATA.players) {
    ops.push({ type: "set", ref: doc(db, "players", String(p.id)), data: toPlayerDoc(p) });
  }

  for (const f of SAMPLE_SEED_DATA.fixtures) {
    ops.push({ type: "set", ref: doc(db, "fixtures", String(f.id)), data: toFixtureDoc(f) });
  }

  for (const tr of SAMPLE_SEED_DATA.transfers) {
    ops.push({ type: "set", ref: doc(db, "transfers", String(tr.id)), data: toTransferDoc(tr) });
  }

  await commitOperations(ops);
}

export function subscribeLeagueData({ onStatePatch, onToast } = {}) {
  function emitSeedPreview(synced = false, isFallback = true) {
    onStatePatch?.({
      isConfigured: configured,
      isCloudSynced: synced,
      isFallbackPreview: isFallback,
      isLoading: false,
      settings: { ...SAMPLE_SEED_DATA.settings },
      teams: recalculateStandings(SAMPLE_SEED_DATA.teams, SAMPLE_SEED_DATA.fixtures),
      players: [...SAMPLE_SEED_DATA.players],
      fixtures: [...SAMPLE_SEED_DATA.fixtures],
      matchPlayerStats: [...SAMPLE_SEED_DATA.matchPlayerStats],
      transfers: [...SAMPLE_SEED_DATA.transfers]
    });
  }

  if (!configured || !db || !auth) {
    emitSeedPreview(false, true);
    return () => {};
  }

  let currentSettings = { ...SAMPLE_SEED_DATA.settings };
  let rawTeams = [];
  let rawPlayers = [];
  let rawFixtures = [];
  let rawMatchStats = [];
  let rawTransfers = [];
  let hasNotifiedOfflineError = false;

  const ready = {
    teams: false,
    fixtures: false
  };

  function emit(synced = true) {
    const isLoading = !(ready.teams && ready.fixtures);
    const teams = recalculateStandings(rawTeams, rawFixtures);
    const players = [...rawPlayers].sort(
      (a, b) =>
        String(a.teamId || "").localeCompare(String(b.teamId || "")) ||
        (a.jerseyNumber || 0) - (b.jerseyNumber || 0) ||
        String(a.name || "").localeCompare(String(b.name || ""))
    );
    const fixtures = [...rawFixtures].sort(
      (a, b) => (a.matchday || 0) - (b.matchday || 0) || String(a.id || "").localeCompare(String(b.id || ""))
    );
    const transfers = [...rawTransfers].sort((a, b) => (b.timestampMillis || 0) - (a.timestampMillis || 0));

    onStatePatch?.({
      isConfigured: true,
      isCloudSynced: synced,
      isFallbackPreview: false,
      isLoading,
      settings: currentSettings,
      teams,
      players,
      fixtures,
      matchPlayerStats: rawMatchStats,
      transfers
    });
  }

  // Safety timeout: if Firestore snapshots haven't resolved within 5s (e.g. offline),
  // gracefully render seed preview data until live snapshots arrive.
  const offlineFallbackTimer = setTimeout(() => {
    if (!(ready.teams && ready.fixtures)) {
      emitSeedPreview(false, true);
    }
  }, 5000);

  function handleSyncError(err) {
    ready.teams = true;
    ready.fixtures = true;
    clearTimeout(offlineFallbackTimer);
    if (rawTeams.length === 0 && rawFixtures.length === 0) {
      emitSeedPreview(false, true);
    } else {
      emit(false);
    }
    if (!hasNotifiedOfflineError) {
      hasNotifiedOfflineError = true;
      onToast?.(err?.message || "Offline preview active — unable to reach Cloud Firestore", "error");
    }
  }

  const unsubs = [
    onSnapshot(
      doc(db, "tournament", "settings"),
      (snap) => {
        if (snap.exists()) {
          currentSettings = toSettingsDoc(snap.data());
        }
        emit(true);
      },
      handleSyncError
    ),
    onSnapshot(
      collection(db, "teams"),
      (snap) => {
        rawTeams = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        ready.teams = true;
        clearTimeout(offlineFallbackTimer);
        emit(true);
      },
      handleSyncError
    ),
    onSnapshot(
      collection(db, "players"),
      (snap) => {
        rawPlayers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        emit(true);
      },
      handleSyncError
    ),
    onSnapshot(
      collection(db, "fixtures"),
      (snap) => {
        rawFixtures = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        ready.fixtures = true;
        clearTimeout(offlineFallbackTimer);
        emit(true);
      },
      handleSyncError
    ),
    onSnapshot(
      collection(db, "match_player_stats"),
      (snap) => {
        rawMatchStats = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        emit(true);
      },
      handleSyncError
    ),
    onSnapshot(
      collection(db, "transfers"),
      (snap) => {
        rawTransfers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        emit(true);
      },
      handleSyncError
    ),
    onAuthStateChanged(auth, async (user) => {
      if (!user) {
        onStatePatch?.({
          isAdmin: false,
          adminEmail: null,
          pendingAdminUid: null,
          adminError: null
        });
        return;
      }
      const uid = String(user.uid || "").trim();
      try {
        const isVerified = await verifyAdminUser(user, true);
        if (isVerified) {
          onStatePatch?.({
            isAdmin: true,
            adminEmail: user.email || "Admin",
            pendingAdminUid: null,
            adminError: null
          });
        } else {
          onStatePatch?.({
            isAdmin: false,
            adminEmail: user.email || null,
            pendingAdminUid: uid,
            adminError: null
          });
        }
      } catch (err) {
        onStatePatch?.({
          isAdmin: false,
          adminEmail: user.email || null,
          pendingAdminUid: uid,
          adminError: err?.message || "Failed to verify admin permissions"
        });
        onToast?.(err?.message || "Failed to verify admin permissions", "error");
      }
    })
  ];

  return () => {
    clearTimeout(offlineFallbackTimer);
    unsubs.forEach((unsub) => {
      try {
        unsub();
      } catch {
        // Ignore unsubscribe cleanup errors
      }
    });
  };
}
