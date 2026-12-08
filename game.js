/*
 * Terminal Adventure - game engine.
 *
 * Phase 2 built the engine; Phase 4 adds three things, each marked below:
 *   - the typewriter effect (with click/Enter to skip and reduced-motion support)
 *   - saving progress in localStorage
 *   - a few phone-friendly behaviours
 *
 * The engine reads the STORY object from story.js (loaded first) and:
 *   - draws the current scene text and its choice buttons
 *   - accepts a choice by click OR by typing (number, label, or keyword)
 *   - handles the commands: help, inventory, restart
 *   - applies the story rules: give, requires, hideIf
 *
 * Plain JavaScript only. Everything shown on screen is set with
 * textContent (never innerHTML) so story text can never inject markup.
 */

// ---------------------------------------------------------------
// Page regions the engine fills in (see index.html)
// ---------------------------------------------------------------
const outputEl = document.getElementById("output");       // scrolling transcript
const optionsEl = document.getElementById("options");     // choice buttons
const formEl = document.getElementById("command");        // the ">" prompt form
const inputEl = document.getElementById("command-input"); // typed input box

// ---------------------------------------------------------------
// Settings
// ---------------------------------------------------------------
const SAVE_KEY = "terminal-adventure-save"; // localStorage key, from PLAN.md
const SAVE_VERSION = 1;                     // recorded with each save
const TYPE_SPEED_MS = 14;                   // delay between typed characters

// ---------------------------------------------------------------
// Game state
// ---------------------------------------------------------------
const state = {
  sceneId: null,  // key of the current scene in STORY
  items: []       // items collected so far, e.g. ["key", "torch"]
};

// ---------------------------------------------------------------
// Typewriter state (Phase 4)
// ---------------------------------------------------------------
let activeTypewriter = null;  // the line being typed right now, or null
let renderToken = 0;          // bumped per scene, so stale callbacks stop
let suppressSave = false;     // skips the save written by the render after restart
let saveWarningShown = false; // only warn once when storage is blocked

// ---------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------

/** Append one line to the transcript and scroll it into view. */
function print(text, extraClass) {
  const line = document.createElement("p");
  line.className = extraClass ? "output__line " + extraClass : "output__line";
  line.textContent = text;
  outputEl.appendChild(line);
  scrollOutput();
}

/** Keep the newest line in view. */
function scrollOutput() {
  outputEl.scrollTop = outputEl.scrollHeight;
}

/** Normalise typed text: trim, collapse spaces, lower case. */
function normalizeText(text) {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

/** True when the player is carrying the item. */
function hasItem(item) {
  return state.items.indexOf(item) !== -1;
}

/** Add an item to the inventory. Reports it only the first time. */
function grantItem(item) {
  if (!hasItem(item)) {
    state.items.push(item);
    print("You now have: " + item, "output__line--dim");
  }
}

// ---------------------------------------------------------------
// Typewriter effect (Phase 4)
// ---------------------------------------------------------------

/**
 * True when the device asks for less animation.
 * Checked for every line, so a changed setting applies immediately.
 */
function prefersReducedMotion() {
  return typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Add a paragraph and type its text into it, one character at a time.
 * The promise resolves when the line is complete - typed out, skipped,
 * or shown at once because reduced motion is on.
 */
function typeLine(text) {
  const line = document.createElement("p");
  line.className = "output__line";
  outputEl.appendChild(line);

  // Reduced motion: show the whole line straight away, like a normal print.
  if (prefersReducedMotion()) {
    line.textContent = text;
    scrollOutput();
    return Promise.resolve();
  }

  // Screen readers wait for the finished line instead of hearing each letter.
  line.setAttribute("aria-hidden", "true");

  // Blinking block cursor that sits at the end of the growing text.
  const cursor = document.createElement("span");
  cursor.className = "type-cursor";
  cursor.setAttribute("aria-hidden", "true");
  line.appendChild(cursor);

  // Dim hint under the line; it tells the player how to skip and is
  // removed as soon as the line is done. Hidden from screen readers.
  const hint = document.createElement("p");
  hint.className = "output__line output__line--dim skip-hint";
  hint.setAttribute("aria-hidden", "true");
  hint.textContent = "Click or press Enter to skip.";
  outputEl.appendChild(hint);
  scrollOutput();

  return new Promise(function (resolve) {
    const typer = {
      done: false,
      timer: null,
      index: 0,     // how many characters are on screen

      // Finish the line now: keep the full text, drop the cursor and hint.
      finish: function () {
        if (typer.done) return;
        typer.done = true;
        clearTimeout(typer.timer);
        line.textContent = text;
        line.removeAttribute("aria-hidden");
        if (hint.parentNode) hint.parentNode.removeChild(hint);
        if (activeTypewriter === typer) activeTypewriter = null;
        scrollOutput();
        resolve();
      }
    };

    activeTypewriter = typer;

    // One character per tick; the cursor is re-attached after each update.
    function step() {
      if (typer.done) return;
      if (activeTypewriter !== typer) return; // a newer line took over
      typer.index += 1;
      line.textContent = text.slice(0, typer.index);
      line.appendChild(cursor);
      scrollOutput();

      if (typer.index < text.length) {
        typer.timer = setTimeout(step, TYPE_SPEED_MS);
      } else {
        typer.finish();
      }
    }

    typer.timer = setTimeout(step, TYPE_SPEED_MS);
  });
}

/**
 * Skip the line being typed, if any.
 * Returns true when there was something to skip.
 */
function skipTyping() {
  if (!activeTypewriter) return false;
  activeTypewriter.finish();
  return true;
}

// ---------------------------------------------------------------
// Saving progress (Phase 4)
// ---------------------------------------------------------------

/**
 * Read the saved game. Returns {sceneId, items} or null when there is no
 * usable save. Everything is guarded: a corrupt save, unreadable storage
 * or a scene that no longer exists just means a fresh start.
 */
function readSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;

    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return null;

    // The scene must still exist after any story edits.
    if (!Object.prototype.hasOwnProperty.call(STORY, data.sceneId)) return null;
    if (!Array.isArray(data.items)) return null;

    // Keep only strings, in case the stored value was tampered with.
    const items = data.items.filter(function (item) {
      return typeof item === "string";
    });

    return { sceneId: data.sceneId, items: items };
  } catch (error) {
    return null; // private mode, corrupt JSON, blocked storage: start fresh
  }
}

/** Store the current scene and inventory. Failures never stop the game. */
function writeSave() {
  if (!state.sceneId) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      version: SAVE_VERSION,
      sceneId: state.sceneId,
      items: state.items
    }));
  } catch (error) {
    // Tell the player once, then carry on without saving.
    warnSavingUnavailable();
  }
}

/**
 * Check once that storage answers at all, so a browser that blocks it is
 * reported straight away rather than at the first scene change.
 * Uses a throwaway key, so a real save is never touched.
 */
function storageWorks() {
  try {
    localStorage.setItem(SAVE_KEY + "-probe", "1");
    localStorage.removeItem(SAVE_KEY + "-probe");
    return true;
  } catch (error) {
    return false;
  }
}

/** Warn (once) that progress will not be kept in this browser. */
function warnSavingUnavailable() {
  if (saveWarningShown) return;
  saveWarningShown = true;
  print("Note: this browser will not let the game save your progress.", "output__line--dim");
}

/** Remove the save, so a refresh starts from the beginning. */
function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (error) {
    // Blocked storage: there is nothing stored to clear.
  }
}

// ---------------------------------------------------------------
// Story rules: which choices are visible right now
// ---------------------------------------------------------------

/**
 * Filter a scene's choices down to the ones the player can see:
 *   requires - hidden until the player has the item
 *   hideIf   - hidden once the player has the item
 */
function visibleChoices(scene) {
  return (scene.choices || []).filter(function (choice) {
    if (choice.requires && !hasItem(choice.requires)) return false;
    if (choice.hideIf && hasItem(choice.hideIf)) return false;
    return true;
  });
}

// ---------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------

/**
 * Draw a scene: its text (typed out), any arrival item, and its
 * choices or ending. The buttons appear once the text has typed out,
 * so a click during typing only ever skips the text.
 */
function renderScene(sceneId) {
  const scene = STORY[sceneId];
  if (!scene) {
    print("This scene is missing from the story: " + sceneId, "output__line--dim");
    return;
  }

  state.sceneId = sceneId;
  renderToken++;
  const token = renderToken;

  skipTyping();               // complete any half-typed line from before
  optionsEl.textContent = ""; // hide old choices while the text types

  typeLine(scene.text).then(function () {
    if (token !== renderToken) return; // a newer scene has taken over

    // A scene may grant an item just by being reached (the "give" rule).
    if (scene.give) grantItem(scene.give);

    if (scene.ending) {
      renderEnding(scene);
    } else {
      renderChoices(visibleChoices(scene));
    }

    // Save once the scene is fully on screen. The render straight after
    // a restart is exempt, so `restart` truly clears the save.
    if (suppressSave) {
      suppressSave = false;
    } else {
      writeSave();
    }
  });
}

/** Replace the option buttons with the given choices. */
function renderChoices(choices) {
  optionsEl.textContent = ""; // clear old buttons and the HTML placeholders

  choices.forEach(function (choice, index) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "option";
    button.textContent = (index + 1) + ". " + choice.label;

    // Clicking a button works exactly like typing its number.
    button.addEventListener("click", function () {
      print("> " + choice.label, "output__line--dim"); // echo the pick
      choose(index);
    });

    optionsEl.appendChild(button);
  });
}

/** An ending scene: show the ending name and offer a restart. */
function renderEnding(scene) {
  print("ENDING: " + scene.ending, "output__line--dim");
  print("Type restart (or press the button below) to play again.");

  optionsEl.textContent = "";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "option";
  button.textContent = "Play again";
  button.addEventListener("click", function () {
    print("> Play again", "output__line--dim");
    restartGame();
  });
  optionsEl.appendChild(button);
}

// ---------------------------------------------------------------
// Taking a turn
// ---------------------------------------------------------------

/** Carry out choice number `index` of the visible choices. */
function choose(index) {
  const choice = visibleChoices(STORY[state.sceneId])[index];
  if (!choice) return; // safety: the option may have vanished

  // The "give" rule: picking a choice can add an item.
  if (choice.give) grantItem(choice.give);

  renderScene(choice.next);
}

/**
 * Match typed text to a visible choice.
 * Accepts the number ("2"), the full label ("unlock the door"),
 * or any keyword from `keys` ("door"), in any letter case.
 * Returns the choice index, or -1 for no match.
 */
function findChoice(normalized) {
  const choices = visibleChoices(STORY[state.sceneId]);

  // A plain number picks by position.
  if (/^\d+$/.test(normalized)) {
    const number = parseInt(normalized, 10);
    if (number >= 1 && number <= choices.length) return number - 1;
    return -1;
  }

  // Otherwise try the full label, then each keyword.
  for (let i = 0; i < choices.length; i++) {
    const choice = choices[i];
    if (normalizeText(choice.label) === normalized) return i;

    const keys = choice.keys || [];
    for (let k = 0; k < keys.length; k++) {
      if (normalizeText(keys[k]) === normalized) return i;
    }
  }
  return -1;
}

/** Handle one line of typed input: commands first, then choices. */
function handleInput(raw) {
  const text = raw.trim();
  if (text === "") return; // empty input is ignored, never an error
  print("> " + text, "output__line--dim"); // echo what was typed

  const normalized = normalizeText(text);

  // Commands work anywhere, even on an ending screen.
  if (normalized === "help") return showHelp();
  if (normalized === "inventory") return showInventory();
  if (normalized === "restart") return restartGame();

  // A matching choice takes the turn.
  const index = findChoice(normalized);
  if (index !== -1) return choose(index);

  // Unknown input: give a hint and stay on the same scene.
  print("Unknown input. Type help for commands, or enter the number, label, or keyword of an option above.", "output__line--dim");
}

// ---------------------------------------------------------------
// Commands
// ---------------------------------------------------------------

/** help: explain commands and how to pick a choice. */
function showHelp() {
  print("COMMANDS");
  print("  help       show this help");
  print("  inventory  list the items you are carrying");
  print("  restart    start the game over");
  print("CHOICES");
  print("  Click an option, or type its number (2), its full label, or one of its keywords. Letter case does not matter.");
  print("  Click the scene text or press Enter while it is typing to show it all at once.");
}

/** inventory: list the items collected so far. */
function showInventory() {
  if (state.items.length === 0) {
    print("You are carrying nothing.");
  } else {
    print("You are carrying: " + state.items.join(", "));
  }
}

/**
 * restart: wipe the inventory and the save, then return to the first scene.
 * The keep-save flag stops that first scene from writing the save back.
 */
function restartGame() {
  state.items = [];
  skipTyping();
  outputEl.textContent = ""; // fresh transcript
  clearSave();               // a refresh starts over, as expected
  suppressSave = true;
  renderScene(Object.keys(STORY)[0]);
}

// ---------------------------------------------------------------
// Wiring and start-up
// ---------------------------------------------------------------

// The prompt form submits when the player presses Enter.
formEl.addEventListener("submit", function (event) {
  event.preventDefault(); // never reload the page

  // While text is typing, Enter skips it. The typed line stays in the
  // box, so nothing the player wrote is lost.
  if (skipTyping()) return;

  const raw = inputEl.value;
  inputEl.value = "";
  handleInput(raw);
  inputEl.focus(); // keep the cursor ready for the next line
});

// Clicking the scene text (anywhere that is not a control) also skips.
document.addEventListener("click", function (event) {
  const target = event.target;
  if (!target || typeof target.closest !== "function") return;
  if (target.closest("button, input, label, form, a")) return;
  skipTyping();
});

// Enter outside the input box skips too (the input is handled above).
document.addEventListener("keydown", function (event) {
  if (event.key !== "Enter" || event.target === inputEl) return;
  if (skipTyping()) event.preventDefault();
});

/**
 * Start the game: restore a saved run when there is one, otherwise
 * open the first scene.
 */
function startGame() {
  const saved = readSave();
  const storageOk = storageWorks();
  if (!storageOk) saveWarningShown = true; // reported below, after the scene is drawn

  if (saved) {
    state.items = saved.items; // carried items come back with the scene
    print("Save loaded. Picking up where you left off...", "output__line--dim");
    renderScene(saved.sceneId);
  } else {
    restartGame();
  }

  // Said after the first scene is drawn, so clearing the transcript
  // (a restart) cannot wipe the message.
  if (!storageOk) {
    saveWarningShown = false;
    warnSavingUnavailable();
  }
}

startGame();
