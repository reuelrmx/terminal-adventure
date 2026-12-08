/*
 * Terminal Adventure - Phase 2: test story.
 *
 * A tiny 3-scene story whose only job is to exercise the engine rules:
 *
 *   give     - an item is added to the inventory
 *              (on a choice when you pick it, or on a scene when you arrive)
 *   requires - a choice is shown only while the player has that item
 *   hideIf   - a choice disappears once the player has that item
 *
 * Scene shape:
 *   text     - the paragraph shown when the scene opens
 *   choices  - list of options (omit for an ending scene)
 *   give     - optional item granted just by arriving (optional)
 *   ending   - ending name; an ending scene has this and no choices (optional)
 *
 * Choice shape:
 *   label    - the text on the button and the full phrase typing accepts
 *   keys     - extra words typing accepts, in any letter case
 *   next     - the scene key to go to
 *   give     - optional item granted when the choice is picked
 *   requires - optional item needed before the choice appears
 *   hideIf   - optional item that hides the choice once collected
 *
 * Phase 3 replaces this file with the full "The Last Server" story.
 */

const STORY = {
  // Scene 1: the cell. Picking up the key shows how "give" and "hideIf"
  // work together: the choice gives the key, then hides itself.
  cell: {
    text: "A cold prison cell. Moonlight leaks through a high window. The heavy door is your only way out.",
    choices: [
      {
        label: "Take the rusty key",
        keys: ["key", "take", "rusty"],
        give: "key",        // picking this adds "key" to the inventory
        hideIf: "key",      // ...and then hides this choice forever
        next: "cell"        // staying put redraws the scene without it
      },
      {
        label: "Unlock the door",
        keys: ["door", "unlock", "open"],
        requires: "key",    // shown only once the player holds the key
        next: "hall"
      },
      {
        label: "Look out the window",
        keys: ["window", "look", "out"],
        next: "cell"        // a dead end, useful for testing typed keywords
      }
    ]
  },

  // Scene 2: the hall. Arriving here shows the scene-level "give":
  // the player picks up a torch just by walking in.
  hall: {
    text: "A torchlit hall. Stairs climb toward the night air. The cell door stands open behind you.",
    give: "torch",          // granted automatically when this scene opens
    choices: [
      {
        label: "Go back to the cell",
        keys: ["back", "cell", "return"],
        next: "cell"
      },
      {
        label: "Climb to freedom",
        keys: ["freedom", "climb", "escape", "stairs"],
        next: "freedom"
      }
    ]
  },

  // Scene 3: the ending. It has an "ending" name and no choices,
  // so the engine shows the name and offers a restart.
  freedom: {
    text: "Cool night air. The prison falls away behind you. Nobody follows.",
    ending: "Free at Last"
  }
};
