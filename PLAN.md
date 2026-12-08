# Terminal Adventure Game Plan

Dec 8, 2026 · @Ruel Mumba

## Overview

The game is a browser text adventure in plain HTML, CSS and JavaScript, where your choices decide the ending. It runs on GitHub Pages with no server.

- **Allowed:** HTML, CSS, vanilla JavaScript
- **Not allowed:** TypeScript, React or other frameworks, npm, build tools, external libraries
- **First version:** one story, 12 scenes, 4 endings
- **Later, not now:** sound, more stories, accounts, a backend

## Gameplay and look

Each turn shows the scene text and numbered options, and the player clicks one or types it.

- **Typing:** accepts the number (`2`), the full label or a keyword (`office`), in any letter case
- **Commands:** `help`, `inventory`, `restart`
- **Unknown input:** shows a hint and keeps the player on the same scene
- **Memory:** items such as a keycard unlock new options
- **Saving:** progress is kept in the browser with `localStorage`
- **Endings:** show the ending name and a restart option

| Element | Style |
| --- | --- |
| Background | Near black, `#0a0f0a` |
| Text | Neon green, `#39ff14`, with a soft glow |
| Font | System monospace |
| Input | `>` prompt at the bottom with a blinking cursor |
| Text animation | Typewriter effect; click or press Enter to skip; off if the device asks for reduced motion |
| Phones | Large tap targets, no sideways scrolling |

## Files and code design

The story is kept apart from the engine, so you can write new scenes without touching game logic.

| File | Job |
| --- | --- |
| `index.html` | Page structure: output area, option buttons, input box |
| `style.css` | Terminal theme and phone layout |
| `story.js` | All scenes, as one JavaScript object |
| `game.js` | Shows scenes, reads input, tracks items, saves |
| `PLAN.md` | A copy of this plan for the agent to read |
| `README.md` | What the game is and how to play |

`story.js` loads before `game.js`. A script file rather than JSON means the game also works when you double-click `index.html`.

```js
const STORY = {
  corridor: {
    text: "A dim corridor. Emergency lights flicker.",
    choices: [
      { label: "Search the office", keys: ["office"], next: "office" },
      { label: "Go downstairs", keys: ["down", "stairs"], next: "basement" }
    ]
  }
};
```

A choice can also have `give` (adds an item), `requires` (shown only with that item) and `hideIf` (hidden once you have it). An ending scene has an `ending` name and no choices.

**Code rules:** short functions, clear names, comments explaining each part, and `textContent` instead of `innerHTML` for anything shown on screen.

## Starter story: The Last Server

You wake in an abandoned data centre where a rogue AI is draining the power, and you must decide its fate. The theme is a placeholder you can swap.

&#91;embedded content: story map · 12 scenes, 4 endings\]

Two-headed arrows mean the player can go back.

| Scene | Option → next scene (item rule) |
| --- | --- |
| `wake` | Read the terminal → `terminal`; open the door → `corridor` |
| `terminal` | Step out → `corridor` (arriving at `terminal` gives `code`, 4097) |
| `corridor` | Server room → `wake`; office → `office`; lobby → `lobby`; downstairs → `basement` |
| `office` | Take the keycard → `corridor` (gives `keycard`, then hidden); leave → `corridor` |
| `lobby` | Force the exit → `end_alarm`; go back → `corridor` |
| `basement` | Open the core door → `core` (requires `keycard`); go back → `corridor` |
| `core` | Enter 4097 → `talk` (requires `code`); guess a code → `end_lockdown`; go back → `basement` |
| `talk` | Shut the AI down → `end_shutdown`; trust the AI → `end_merge` |

The other four scenes are the endings: `end_alarm`, `end_lockdown`, `end_shutdown` and `end_merge`. A scene can also have its own `give`, used by `terminal`.

## Build phases with arena.ai

Build in four phases, each in a new Agent Mode chat, because [each chat currently supports only one pull request](https://help.arena.ai/articles/1655691990-how-to-use-coding-in-agent-mode).

**Setup (once)**

1. Create a public GitHub repository, for example `terminal-adventure`, with a README.
2. Export this doc as Markdown and add it to the repository as `PLAN.md`.
3. In Agent Mode, connect GitHub, give access to this repository only, and switch the GitHub toggle on.

**For every phase:** pick the repository and `main` branch, paste the prompt, ask for a preview, check the diff, then create the pull request and merge it.

**Phase 1: page and look**

```text
Read PLAN.md. Do Phase 1 only: create index.html and style.css with the terminal theme, an output area, an option button area and a ">" input box. Plain HTML and CSS only. No frameworks, TypeScript, npm or external libraries. Comment the code. Show me a preview, then open a pull request.
```

**Phase 2: game engine**

```text
Read PLAN.md. Do Phase 2 only: create game.js and a 3-scene test story.js. Support clicking and typing, the help, inventory and restart commands, and the give, requires and hideIf rules. Vanilla JavaScript, simple and well commented. Use textContent, not innerHTML. Show me a preview, then open a pull request.
```

**Phase 3: full story**

```text
Read PLAN.md. Do Phase 3 only: replace the test story with the 12 scenes and 4 endings in the Starter story section. Follow its map and item rules exactly. Keep scene text short and atmospheric. Check that every "next" points to a real scene. Show me a preview, then open a pull request.
```

**Phase 4: polish**

```text
Read PLAN.md. Do Phase 4 only: add the typewriter effect with skip and reduced-motion support, saving with localStorage (key "terminal-adventure-save", wrapped in try/catch), phone layout fixes and a README. Do not change the story. Show me a preview, then open a pull request.
```

Agent Mode [may switch models during a chat](https://help.arena.ai/articles/5432423882-how-to-use-agent-mode), so keeping the rules in `PLAN.md` helps keep the work consistent. Don't put personal details or passwords in prompts or the repository.

## Testing and publishing

The game is done when every check below passes on the live site.

- [ ] All 4 endings can be reached
- [ ] Clicking and typing give the same result
- [ ] Nonsense or empty input does not break the game
- [ ] Locked options stay hidden until you have the item
- [ ] Refreshing keeps your progress, and `restart` clears it
- [ ] It is playable on a phone
- [ ] The browser console shows no errors

**GitHub Pages:** in the repository, open Settings, then Pages. Choose "Deploy from a branch", select `main` and `/ (root)`, and save. The site appears at `https://<username>.github.io/terminal-adventure/` after a short wait.
