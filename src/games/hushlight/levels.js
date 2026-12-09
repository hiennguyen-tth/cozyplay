// Hushlight level data. Pure data (no three.js) so it can be validated in Node.
// Legend (1 cell = 2 m):
//  #  wall            K  bookshelf (wall)       W  moon window (beam source; dir in `src`)
//  .  floor           P  player start           g  planter (solid, low: beams pass over)
//  T  table/desk (solid, low)                    /  \  mirror on a stand (E rotates)
//  o  empty mirror stand (accepts a carried mirror)  m  loose mirror (pick up with E)
//  Y  prism (splits a beam left + right)          a b c  sigil of door group 1 2 3
//  1 2 3  door of that group (opens when all its sigils have latched)
//  J  glow jar   N  lullaby page   h  Hush den   H  Great Hush den   X  exit to next area
//  O  telescope   M  music box   L  back door (finale only)
export const LEVELS = [
  {
    id: 'greenhouse', name: 'The Moonlit Greenhouse', theme: 'greenhouse',
    intro: 'Grandma’s greenhouse. The moon is barely shining.',
    src: [{ x: 0, z: 5, dir: 'E' }],
    startCharge: 34,
    map: String.raw`
###################
#g.g...#..........#
#......#...g...g..#
#..P...#..........#
#......1....h.....X
W..../.#..........#
#.g.g..#.g....J.g.#
#....a.#.....N....#
###################`,
    hush: { tutorial: true },
    pages: ['Page 1. “The Hush are only the moon’s shadows, little star. They are shy of light and they hate a racket. Hum softly and keep your torch wound.” — Grandma Wren'],
  },
  {
    id: 'library', name: 'The Hushed Library', theme: 'library',
    intro: 'The library. Shelves to the ceiling, and something breathing between them.',
    src: [{ x: 0, z: 7, dir: 'E' }],
    map: String.raw`
#####################
#P..K.......#......N#
#....K\....a#...h...#
#....K......#.......#
#.KK..........KKK...#
#...................#
#KK.K.......KK..KK..#
W.....\.......h.....#
#KK.KK.KK.KKK.KK.KK.#
#.......J...a.......#
#KKK.K.KKKK.....KKKK#
#m.............#....#
#.....o.....\..1....#
#N...J.........#....#
##################X##`,
    pages: [
      'Page 2. “When the big lens cracked, the moon’s shadow slipped down onto our hill and could not find its way home.”',
      'Page 3. “It follows me around the dome like a cat. I hum to it, the old lullaby, and it curls up and sleeps.”',
    ],
  },
  {
    id: 'dome', name: 'The Star Dome', theme: 'dome',
    intro: 'The great dome. Wake all three sigils to open it. Something big is pacing the ring.',
    src: [{ x: 10, z: 0, dir: 'S' }],
    map: String.raw`
##########W##########
#N....T.......T....h#
#...................#
#..\......Y....../..#
#P..................#
#......#######......#
#.T....#.....#....T.#
#..o..a#..X..#......#
#......#.....#......#
#......###1###......#
#...................#
#..a.........a...\..#
#.........H........m#
#h.....T.....T.....N#
#####################`,
    pages: [
      'Page 4. “The Hush shy away from moonlight. Bend a beam across a corridor and they will not cross it.”',
      'Page 5. “If you ever meet the big one, little star, don’t be afraid. Hum it the lullaby. It only wants to go home.”',
    ],
  },
  {
    id: 'finale', name: 'The Telescope', theme: 'finale',
    intro: 'The dome is open. The Great Hush is curled around the telescope, watching you.',
    src: [],
    map: String.raw`
###########
#....O....#
#.........#
#.........#
#M........L
#.........#
#....P....#
###########`,
    pages: [],
  },
];

export const PAGE_TOTAL = LEVELS.reduce((n, l) => n + l.pages.length, 0);
