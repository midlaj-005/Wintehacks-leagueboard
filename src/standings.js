/**
 * Pure standings & leaderboard computation.
 * Win = 3 pts, Draw = 1 pt, Loss = 0 pts.
 * Sorted by: Points DESC, Goal Difference DESC, Goals For DESC, Name ASC.
 */
export function recalculateStandings(teams = [], fixtures = []) {
  const accumulators = new Map();
  for (const team of teams) {
    accumulators.set(team.id, {
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0
    });
  }

  for (const fixture of fixtures) {
    if (
      fixture.status !== 'COMPLETED' ||
      fixture.homeScore == null ||
      fixture.awayScore == null ||
      fixture.homeTeamId === fixture.awayTeamId
    ) {
      continue;
    }
    const home = accumulators.get(fixture.homeTeamId);
    const away = accumulators.get(fixture.awayTeamId);
    if (!home || !away) continue;

    const h = Number(fixture.homeScore);
    const a = Number(fixture.awayScore);

    home.played += 1;
    away.played += 1;
    home.goalsFor += h;
    home.goalsAgainst += a;
    away.goalsFor += a;
    away.goalsAgainst += h;

    if (h > a) {
      home.won += 1;
      home.points += 3;
      away.lost += 1;
    } else if (a > h) {
      away.won += 1;
      away.points += 3;
      home.lost += 1;
    } else {
      home.drawn += 1;
      away.drawn += 1;
      home.points += 1;
      away.points += 1;
    }
  }

  return teams
    .map((team) => {
      const acc = accumulators.get(team.id) || {
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0
      };
      return {
        ...team,
        ...acc,
        goalDifference: acc.goalsFor - acc.goalsAgainst
      };
    })
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
      if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
      return a.name.localeCompare(b.name);
    });
}
