# Lantern games

Three creature games that run in a web browser, on a computer or a phone. The creatures, names, art and music are all original.

| Game | What you do | Where it is |
| --- | --- | --- |
| **Lantern Arena** | Pick three of seventeen creatures and battle around a 3D valley. Win the eight-match Lantern Cup, play a quick match, or share the screen with a friend. | `arena/` |
| **Lantern Wilds** | Walk a 3D lake valley, meet twelve wild creatures and befriend them with a lantern. | `wilds/` |
| **Lantern Tide** | Walk a storybook island, befriend tidelings, beat three wardens and relight the lighthouse. | `index.html` |

## Play

There is nothing to install or build. From this folder, start a small web server:

```bash
python3 -m http.server 8471
```

Then open one of these:

- Lantern Arena: <http://localhost:8471/arena/>
- Lantern Wilds: <http://localhost:8471/wilds/>
- Lantern Tide: <http://localhost:8471/>

You need an internet connection, because the 3D library and the fonts load from the web. The two 3D games need a browser with WebGL 2.

## Lantern Arena controls

| Key | What it does |
| --- | --- |
| 1 to 4 | Choose a move |
| G | Guard |
| 5 and 6 | Swap to a teammate |
| Space, click or tap | Time a strike or a block |
| A and L | The same, for players one and two on one screen |
| Esc | Pause |

If it runs slowly, set Picture quality to Faster in Settings.

## Finding your way around the code

Plain JavaScript files, loaded in order by each `index.html`. In `arena/js/`:

- `engine.js` holds the battle rules, moves, creature stats and the computer player. It draws nothing, so it also runs in Node.
- `cup.js` lists the eight rivals and their teams.
- `species.js` and `more.js` are the creature designs, and `critters.js` moves them.
- `stage.js` has the arenas and camera, `fx.js` the attack effects, and `fight.js` the flow of a match.
- `ui.js` has the menus and battle screen, and `sound.js` the music and sounds.

## Tests

With Node installed, from the `arena` folder:

```bash
node test.js 3200
node test-cup.js 160
```

The first plays thousands of battles to check that no creature is too strong. The second shows how often players of different skill win each cup match.
