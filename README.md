# Terminal Adventure

A small browser text adventure in the look of an old green-screen terminal.
You wake in an abandoned data centre where a rogue AI is draining the power,
and your choices decide its fate. Plain HTML, CSS and JavaScript: no frameworks,
no build step, no dependencies.

**Play it:** `https://reuelrmx.github.io/terminal-adventure/`
*(live once GitHub Pages is turned on for `main` — see the bottom of [PLAN.md](PLAN.md))*

## How to play

Each scene shows some text and a numbered list of options. You can:

- **Click** an option.
- **Type** its number (`2`), its full label (`Search the office`) or a keyword
  (`office`), then press Enter. Letter case does not matter.

Commands work at any time, even on an ending screen:

| Command | What it does |
| --- | --- |
| `help` | Lists the commands and how choices work |
| `inventory` | Shows the items you are carrying |
| `restart` | Wipes your progress and starts again |

Some options stay hidden until you pick up the item they need (a keycard,
a four-digit code). There are **12 scenes and 4 endings** to find.

### Typing effect

The scene text types itself out, one character at a time.
**Click the text or press Enter** to show the rest at once.
If your device is set to reduce motion, lines appear instantly instead.

### Saving

Progress saves itself in your browser's `localStorage` under the key
`terminal-adventure-save` — the current scene and the items you carry. Close
the tab and come back and the game picks up where you left off. `restart`
deletes the save. If the browser blocks storage (for example in some private
windows), the game still plays and simply tells you it cannot save.

## Running it

It is a static site with no build step.

- **Double-click `index.html`**, or
- serve the folder and open it in a browser:

  ```sh
  python3 -m http.server 8000
  # then visit http://localhost:8000
  ```

## Files

| File | Job |
| --- | --- |
| `index.html` | Page structure: output area, option buttons, input box |
| `style.css` | Terminal theme, typewriter cursor and phone layout |
| `story.js` | All 12 scenes and 4 endings, as one `STORY` object |
| `game.js` | Shows scenes, types text, reads input, tracks items, saves |
| `PLAN.md` | The game plan and build phases |
| `README.md` | This page |

`story.js` loads before `game.js`. The story is a script file rather than JSON
so the game also works when you open `index.html` straight from disk.

## Adding to the story

Add a scene to `STORY` in `story.js`; the engine needs no changes. A choice can
use `give` (adds an item), `requires` (only shown once you have an item) and
`hideIf` (hidden once you have it). Endings have an `ending` name and no choices.

```js
const STORY = {
  corridor: {
    text: "A dim corridor. Emergency lights flicker.",
    choices: [
      { label: "Search the office", keys: ["office"], next: "office" },
      { label: "Open the core door", keys: ["core"], requires: "keycard", next: "core" }
    ]
  }
};
```

## A note on phones

The layout fills the screen with the text log scrolling in the middle and the
`>` prompt always in reach at the bottom. Options are large tap targets, the
page never scrolls sideways, and the input is sized so iOS Safari does not
zoom in when you tap it.
