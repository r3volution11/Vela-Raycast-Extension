// Catch Me Up: Vela's `catch up` without a conversation, so Vela opens
// Catch Me Up for the unmuted conversation with the most unread messages.
// Uses the Vela chosen in Search Conversations. Never launches Vela.

import { closeMainWindow, showHUD } from "@raycast/api";
import { showProblemToast } from "./components/problem";
import { catchUpBusiest, problemOf } from "./vela/bridge";
import { currentTarget, rememberedTarget } from "./vela/memory";

export default async function CatchMeUp() {
  let target = await currentTarget();
  try {
    let caughtUp: boolean;
    try {
      caughtUp = await catchUpBusiest(target);
    } catch (error) {
      // Vela Dev was chosen but has been deleted since: the run noticed, so it's Vela now.
      const fallback = rememberedTarget();
      if (fallback === target) throw error;
      target = fallback;
      caughtUp = await catchUpBusiest(target);
    }
    if (caughtUp) {
      // Vela is in front with the card.
      await closeMainWindow();
    } else {
      await showHUD("You're all caught up");
    }
  } catch (error) {
    await showProblemToast(problemOf(error, target, "catchUp"), target);
  }
}
