/*
 * Terminal Adventure - Phase 2: game engine.
 *
 * Reads the STORY object from story.js (which must be loaded first) and:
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
const outputEl = document.getElementById("output");     // scrolling transcript
const optionsEl = document.getElementById("options");   // choice buttons
const formEl = document.getElementById("command");      // the ">" prompt form
const inputEl = document.getElementById("command-input"); // typed input box

// ---------------------------------------------------------------
// Game state
// ---------------------------------------------------------------
const state = {
  sceneId: null,  // key of the current scene in STORY
  items: []       // items collected so far, e.g. ["key", "torch"]
};

// ---------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------

/** Append one line to the transcript and scroll it into view. */
function print(text, extraClass) {
  const line = document.createElement("p");
  line.className = extraClass ? "output__line " + extraClass : "output__line";
  line.textContent = text;
  outputEl.appendChild(line);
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

/** Draw a scene: its text, any arrival item, and its choices or ending. */
function renderScene(sceneId) {
  const scene = STORY[sceneId];
  state.sceneId = sceneId;

  print(scene.text);

  // A scene may grant an item just by being reached (the "give" rule).
  if (scene.give) grantItem(scene.give);

  if (scene.ending) {
    renderEnding(scene);
  } else {
    renderChoices(visibleChoices(scene));
  }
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
}

/** inventory: list the items collected so far. */
function showInventory() {
  if (state.items.length === 0) {
    print("You are carrying nothing.");
  } else {
    print("You are carrying: " + state.items.join(", "));
  }
}

/** restart: wipe the inventory and return to the first scene. */
function restartGame() {
  state.items = [];
  outputEl.textContent = ""; // fresh transcript
  renderScene(Object.keys(STORY)[0]);
}

// ---------------------------------------------------------------
// Wiring and start-up
// ---------------------------------------------------------------

// The prompt form submits when the player presses Enter.
formEl.addEventListener("submit", function (event) {
  event.preventDefault(); // never reload the page
  const raw = inputEl.value;
  inputEl.value = "";
  handleInput(raw);
  inputEl.focus(); // keep the cursor ready for the next line
});

// Clear the HTML placeholder content and open the first scene.
restartGame();
