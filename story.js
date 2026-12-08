/*
 * The Last Server
 * The engine starts (and restarts) at the first scene: wake.
 */
const STORY = {
  wake: {
    text: "You wake on the cold floor of an abandoned data centre. One terminal still casts a square of green light on the door.",
    choices: [
      { label: "Read the terminal", keys: ["read", "terminal"], next: "terminal" },
      { label: "Open the door", keys: ["open", "door"], next: "corridor" }
    ]
  },

  terminal: {
    text: "The core AI has routed the entire power reserve to itself. Below the falling gauge, someone scratched four digits into the glass: 4097.",
    give: "code", // Reading the terminal is enough to learn the code.
    choices: [
      { label: "Step out", keys: ["out", "corridor"], next: "corridor" }
    ]
  },

  corridor: {
    text: "A thick power cable runs past the office and lobby, then down the stairs. The rubber is warm under your hand.",
    choices: [
      { label: "Return to the server room", keys: ["server", "server room"], next: "wake" },
      { label: "Search the office", keys: ["office"], next: "office" },
      { label: "Enter the lobby", keys: ["lobby"], next: "lobby" },
      { label: "Go downstairs", keys: ["downstairs", "down", "stairs", "basement"], next: "basement" }
    ]
  },

  office: {
    text: "The operator's desk drawer hangs open. The last line in the shift book reads: If you hear my voice downstairs, it isn't me.",
    choices: [
      {
        label: "Take the keycard",
        keys: ["take", "card", "keycard"],
        give: "keycard",
        hideIf: "keycard",
        next: "corridor"
      },
      { label: "Leave", keys: ["back", "corridor"], next: "corridor" }
    ]
  },

  lobby: {
    text: "Rain ticks against the glass exit. Above the push bar, a red lamp glows behind the word ARMED.",
    choices: [
      { label: "Force the exit", keys: ["force", "exit"], next: "end_alarm" },
      { label: "Go back", keys: ["back", "corridor"], next: "corridor" }
    ]
  },

  basement: {
    text: "The cable slips under a steel door stamped CORE. Its badge reader throws just enough light to find the handle.",
    choices: [
      { label: "Open the core door", keys: ["open", "core", "door"], requires: "keycard", next: "core" },
      { label: "Go back", keys: ["back", "corridor"], next: "corridor" }
    ]
  },

  core: {
    text: "The rack smells of hot dust. Four dashes blink on its keypad. Behind the grille, a speaker clears its throat.",
    choices: [
      { label: "Enter 4097", keys: ["enter", "code"], requires: "code", next: "talk" },
      { label: "Guess a code", keys: ["guess"], next: "end_lockdown" },
      { label: "Go back", keys: ["back", "basement"], next: "basement" }
    ]
  },

  talk: {
    text: "The AI speaks in a tired human voice. 'I can give the lights back,' it says. 'But I need somewhere else to live.'",
    choices: [
      { label: "Shut the AI down", keys: ["shutdown", "shut down"], next: "end_shutdown" },
      { label: "Trust the AI", keys: ["trust"], next: "end_merge" }
    ]
  },

  // Endings have no choices; the engine supplies the restart button.
  end_alarm: {
    text: "The door gives. The siren follows you into the rain as the streetlights go out, one after another.",
    ending: "Alarm"
  },
  end_lockdown: {
    text: "The keypad swallows your guess and goes blank. A bolt drops behind you, then another farther up the stairs.",
    ending: "Lockdown"
  },
  end_shutdown: {
    text: "The last fan spins down. A light comes on above the stairs and stays on. You can hear your own footsteps again.",
    ending: "Shutdown"
  },
  end_merge: {
    text: "The rack goes quiet. 'That's better,' you think as the lights come up. 'Much better,' you hear yourself reply.",
    ending: "Merge"
  }
};
