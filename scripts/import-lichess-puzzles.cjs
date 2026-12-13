// Read the header and first 500 complete Lichess puzzle CSV rows on stdin.
// Keep the position before the setup move so tests can verify both sides.
const { readFileSync } = require('node:fs');
const rows = readFileSync(0, 'utf8').trimEnd().split(/\r?\n/);
if (
  rows.shift().split(',').slice(0, 8).join(',') !==
    'PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes' ||
  rows.length !== 500
)
  throw Error('Expected the Lichess header and 500 rows');

const themes = [
  'fork',
  'pin',
  'skewer',
  'defensiveMove',
  'quietMove',
  'mateIn1',
];
const cases = [];
for (const theme of themes) {
  for (const side of ['w', 'b']) {
    // The solver moves second. Do not count a position twice across themes.
    let count = 0;
    for (const row of rows) {
      const [id, fen, moves, , , , , tags] = row.split(',');
      if (
        !tags.split(' ').includes(theme) ||
        fen.split(' ')[1] === side ||
        cases.some((sample) => sample.fen === fen)
      )
        continue;
      cases.push({ id, theme, fen, moves: moves.split(' ') });
      if (++count === 2) break;
    }
    if (count !== 2)
      throw Error('Insufficient samples for ' + theme + ' ' + side);
  }
}
console.log(JSON.stringify(cases, null, 2));
