// Which Vela the extension talks to, and the links it opens. No Raycast
// imports here, so `npm test` can run this with plain Node.
//
// It's Vela, unless you've chosen Vela Dev, Vela's development build, and
// Vela Dev is available: installed, and seen running by the extension at
// least once. Until then the extension doesn't offer it, so only people
// working on Vela see the choice. Each script run says whether Vela Dev is
// running (and, once it's been seen, whether it's still installed), without
// an Apple event (src/vela/script.ts), and the extension remembers what it
// saw in Raycast's LocalStorage (src/vela/memory.ts).

/** Vela or Vela Dev: the value of Search Conversations' dropdown (and Send Message's App field). */
export type AppChoice = "vela" | "vela-dev";

export interface VelaTarget {
  choice: AppChoice;
  /** What to call it in messages: "Vela" or "Vela Dev". */
  name: string;
  bundleId: string;
  /** The link scheme it answers: Vela Dev answers `vela-dev://`, so a `vela://` link always opens the Vela you use every day. */
  scheme: string;
}

export const VELA: VelaTarget = {
  choice: "vela",
  name: "Vela",
  bundleId: "io.github.r3volution11.Vela",
  scheme: "vela",
};

export const VELA_DEV: VelaTarget = {
  choice: "vela-dev",
  name: "Vela Dev",
  bundleId: "io.github.r3volution11.Vela.dev",
  scheme: "vela-dev",
};

/** Vela and Vela Dev, in the order the dropdowns list them. */
export const APPS: readonly VelaTarget[] = [VELA, VELA_DEV];

/** The target a choice names: Vela unless it says Vela Dev. */
export function targetForChoice(choice: unknown): VelaTarget {
  return choice === VELA_DEV.choice ? VELA_DEV : VELA;
}

/** What a script run saw of Vela Dev. */
export interface DevSighting {
  running: boolean;
  /** Left out when the script didn't look: it looks only once the extension has seen Vela Dev run. Running means installed. */
  installed?: boolean;
}

/** What the extension remembers between runs (src/vela/memory.ts keeps it in LocalStorage). */
export interface AppMemory {
  /** The Vela you chose. Vela Dev counts only while it's available. */
  choice: AppChoice;
  /** The extension has seen Vela Dev running at least once. */
  devSeen: boolean;
  /** Vela Dev was installed the last time the extension looked. */
  devInstalled: boolean;
}

/** A new install: Vela, and Vela Dev never seen. */
export const NEW_MEMORY: AppMemory = { choice: "vela", devSeen: false, devInstalled: false };

/** Vela Dev is offered only once it's installed and the extension has seen it running. */
export function isDevAvailable(memory: AppMemory): boolean {
  return memory.devSeen && memory.devInstalled;
}

/** The Vela to talk to: the one you chose, but Vela whenever Vela Dev isn't available (say, it's been deleted). */
export function targetFor(memory: AppMemory): VelaTarget {
  return memory.choice === VELA_DEV.choice && isDevAvailable(memory) ? VELA_DEV : VELA;
}

/**
 * The memory after a script run saw Vela Dev: running means seen and
 * installed; not running changes only whether it's installed, and only when
 * the script looked. The same object when nothing changed, so a run that
 * saw nothing new writes nothing.
 */
export function rememberDev(memory: AppMemory, sighting: DevSighting | undefined): AppMemory {
  if (!sighting) return memory;
  const devSeen = memory.devSeen || sighting.running;
  const devInstalled = sighting.running || (sighting.installed ?? memory.devInstalled);
  if (devSeen === memory.devSeen && devInstalled === memory.devInstalled) return memory;
  return { ...memory, devSeen, devInstalled };
}

/** The memory with a new choice; the same object when it's the same choice. */
export function withChoice(memory: AppMemory, choice: AppChoice): AppMemory {
  return choice === memory.choice ? memory : { ...memory, choice };
}

export function sameMemory(a: AppMemory, b: AppMemory): boolean {
  return a.choice === b.choice && a.devSeen === b.devSeen && a.devInstalled === b.devInstalled;
}

/**
 * The LocalStorage keys, one per field, so one command writing your choice
 * and another noting Vela Dev never overwrite each other.
 */
export const MEMORY_KEYS: Record<keyof AppMemory, string> = {
  choice: "app",
  devSeen: "velaDevSeen",
  devInstalled: "velaDevInstalled",
};

/** The memory in LocalStorage's items; anything missing or unexpected reads as a new install's. */
export function memoryFromItems(items: Record<string, unknown> | undefined): AppMemory {
  return {
    choice: targetForChoice(items?.[MEMORY_KEYS.choice]).choice,
    devSeen: items?.[MEMORY_KEYS.devSeen] === true,
    devInstalled: items?.[MEMORY_KEYS.devInstalled] === true,
  };
}

/** The LocalStorage items to write to go from `before` to `after`: only the ones that changed. */
export function changedItems(before: AppMemory, after: AppMemory): [string, string | boolean][] {
  const items: [string, string | boolean][] = [];
  if (after.choice !== before.choice) items.push([MEMORY_KEYS.choice, after.choice]);
  if (after.devSeen !== before.devSeen) items.push([MEMORY_KEYS.devSeen, after.devSeen]);
  if (after.devInstalled !== before.devInstalled) items.push([MEMORY_KEYS.devInstalled, after.devInstalled]);
  return items;
}

/** Where macOS lists the apps allowed to control others (System Settings → Privacy & Security → Automation). */
export const AUTOMATION_SETTINGS_URL = "x-apple.systempreferences:com.apple.preference.security?Privacy_Automation";

/** Vela's website, for people who don't have it yet or need a newer version. */
export const VELA_WEBSITE_URL = "https://velairc.app";

/**
 * A query value as Vela writes its own links: percent-encoded, with "#",
 * "&" and "+" encoded, but "/" kept as it is, so an id reads
 * `<network id>/%23vela`.
 */
export function encodeQueryValue(value: string): string {
  return encodeURIComponent(value).replace(/%2F/gi, "/");
}

/** `vela://open?id=…`: shows the conversation in Vela. Needs no permission. */
export function openLink(target: VelaTarget, conversationId: string): string {
  return `${target.scheme}://open?id=${encodeQueryValue(conversationId)}`;
}

/** `vela://`: brings Vela to the front, opening it if it isn't running. */
export function appLink(target: VelaTarget): string {
  return `${target.scheme}://`;
}
