import { showFailureToast, useCachedPromise } from "@raycast/utils";
import {
  isDevAvailable,
  NEW_MEMORY,
  sameMemory,
  targetFor,
  targetForChoice,
  type AppChoice,
  type AppMemory,
} from "../lib/target";
import { fetchConversations, type ConversationsResult } from "../vela/bridge";
import { chooseApp, knownMemory, readMemory } from "../vela/memory";

async function load(choice: AppChoice): Promise<ConversationsResult> {
  return fetchConversations(targetForChoice(choice));
}

/**
 * The Vela a view talks to (src/lib/target.ts), and its conversations.
 *
 * Which Vela: what the extension remembers shows at once from Raycast's
 * cache, and is read from LocalStorage once per view. The conversations
 * wait for that read, so they're read once, from the right Vela.
 *
 * The conversations: shown at once from Raycast's cache, kept per app so
 * Vela and Vela Dev don't mix (and switching never shows one's with the
 * other's actions), then read again. Nothing polls; Reload (⌘R) and the
 * actions that change counts refresh them. Views show errors themselves,
 * so there's no automatic failure toast.
 */
export function useVela() {
  const memory = useCachedPromise(readMemory, [], { onError: () => undefined });
  const remembered = memory.data ?? NEW_MEMORY;
  const target = targetFor(remembered);

  /** Shows what this command now remembers, without reading LocalStorage again. */
  function show(next: AppMemory | undefined) {
    if (next && !sameMemory(next, remembered)) {
      void memory.mutate(undefined, { optimisticUpdate: () => next, shouldRevalidateAfter: false });
    }
  }

  const conversations = useCachedPromise(load, [target.choice], {
    execute: !memory.isLoading,
    // A run may have seen Vela Dev for the first time (offer it), or found it gone (use Vela).
    onData: () => show(knownMemory()),
    onError: () => show(knownMemory()),
  });

  /** Switches to Vela or Vela Dev, remembering it for every command. */
  async function choose(choice: AppChoice) {
    if (choice === target.choice) return;
    try {
      show(await chooseApp(choice));
    } catch (error) {
      await showFailureToast(error, { title: `Couldn't switch to ${targetForChoice(choice).name}` });
    }
  }

  return {
    ...conversations,
    isLoading: memory.isLoading || conversations.isLoading,
    target,
    /** Vela Dev is installed and has run: offer the choice. */
    devAvailable: isDevAvailable(remembered),
    choose,
  };
}
