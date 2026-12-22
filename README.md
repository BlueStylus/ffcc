# Muskmallow Dairy (working title)

A clicker game prototype by Muskmallow Games. Plain HTML, CSS and JavaScript, with nothing to install or build.

**To play:** open `index.html` in a browser.

## Where things are

| File | What it's for |
| --- | --- |
| `js/data.js` | Names, prices, dialogue, scenes and picture paths. Edit this one. |
| `js/game.js` | The rules and the saving. |
| `style.css` | Colours and layout. The colours are at the top. |
| `assets/` | Pictures. Everything here is placeholder art. |

## Swapping in your art

- **Helpers and Tip:** put your picture in `assets/`, then change that character's `img` in `js/data.js`. Square pictures with a transparent background work best.
- **The bottle and lucky flower:** replace `assets/bottle.svg` (7:10 shape) and `assets/flower.svg` (square). If you use another file type, update the name in `index.html` and `js/game.js`.
- **Scenes:** put the picture or video in `assets/scenes/`, then change that scene's `art` from `null` to its path, like `"assets/scenes/opening-day.png"`. Gallery thumbnails are cropped to 16:10; the full picture shows when opened.

## Adding a scene or helper

Copy a line in `js/data.js`, give it a new `id`, and change the rest. Keep scenes and helpers in order from cheapest to most expensive. Don't change an `id` after release, because saves use it.

## Credits

Font: Grandstander, under the SIL Open Font License (`assets/fonts/OFL.txt`).
