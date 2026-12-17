import test from 'node:test';
import assert from 'node:assert/strict';
import { recalculateStandings } from '../src/standings.js';
import { SAMPLE_SEED_DATA } from '../src/seed-fallback.js';

test('recalculateStandings computes points, GD, and ranking order accurately', () => {
  const standings = recalculateStandings(SAMPLE_SEED_DATA.teams, SAMPLE_SEED_DATA.fixtures);
  assert.equal(standings.length, 5);

  const first = standings[0];
  assert.equal(first.id, 'team_ballari');
  assert.equal(first.played, 2);
  assert.equal(first.won, 2);
  assert.equal(first.points, 6);
  assert.equal(first.goalsFor, 5);
  assert.equal(first.goalsAgainst, 1);
  assert.equal(first.goalDifference, 4);

  const arakkal = standings.find((t) => t.id === 'team_arakkal');
  const mundakkal = standings.find((t) => t.id === 'team_mundakkal');
  assert.equal(arakkal.points, 1);
  assert.equal(mundakkal.points, 1);
  assert.equal(arakkal.drawn, 1);
  assert.equal(mundakkal.drawn, 1);
});

test('recalculateStandings ignores UPCOMING and LIVE fixtures', () => {
  const fixtures = [
    { id: 'f1', homeTeamId: 'team_ballari', awayTeamId: 'team_harath', homeScore: 4, awayScore: 0, status: 'LIVE' },
    { id: 'f2', homeTeamId: 'team_ballari', awayTeamId: 'team_harath', homeScore: null, awayScore: null, status: 'UPCOMING' }
  ];
  const standings = recalculateStandings(SAMPLE_SEED_DATA.teams, fixtures);
  for (const team of standings) {
    assert.equal(team.played, 0);
    assert.equal(team.points, 0);
  }
});
