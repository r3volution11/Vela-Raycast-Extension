// What the extension remembers between runs, in Raycast's LocalStorage:
// whether you chose Vela or Vela Dev, and what it has seen of Vela Dev
// (src/lib/target.ts says what that means). Each command reads it once,
// before its first script run; a run writes only when it sees something new
// about Vela Dev, which is rare, so most runs never touch LocalStorage after
// that first read.

import { LocalStorage } from "@raycast/api";
import {
  changedItems,
  memoryFromItems,
  NEW_MEMORY,
  rememberDev,
  targetFor,
  withChoice,
  type AppChoice,
  type AppMemory,
  type DevSighting,
  type VelaTarget,
} from "../lib/target";

/** What this command last read or wrote. */
let known: AppMemory | undefined;

/** Reads the memory from LocalStorage (one call, however many items). */
export async function readMemory(): Promise<AppMemory> {
  known = memoryFromItems(await LocalStorage.allItems());
  return known;
}

/** What this command last read or wrote, without reading again. */
export function knownMemory(): AppMemory | undefined {
  return known;
}

/** The Vela to talk to, from what's in LocalStorage now. */
export async function currentTarget(): Promise<VelaTarget> {
  return targetFor(await readMemory());
}

/** The Vela to talk to, from what this command last read or wrote: Vela after a run found Vela Dev gone. */
export function rememberedTarget(): VelaTarget {
  return targetFor(known ?? NEW_MEMORY);
}

/**
 * Changes the memory as it is in LocalStorage now, since another command may
 * have written since this one read it, and writes only the items that
 * changed.
 */
async function updateMemory(change: (memory: AppMemory) => AppMemory): Promise<AppMemory> {
  const before = await readMemory();
  const after = change(before);
  await Promise.all(changedItems(before, after).map(([key, value]) => LocalStorage.setItem(key, value)));
  known = after;
  return after;
}

/** Remembers your choice of Vela or Vela Dev. */
export function chooseApp(choice: AppChoice): Promise<AppMemory> {
  return updateMemory((memory) => withChoice(memory, choice));
}

/**
 * Remembers what a script run saw of Vela Dev, if it's new. Never fails: a
 * command doesn't fail because this couldn't be remembered, and the next
 * run sees it again.
 */
export async function noteDevSighting(sighting: DevSighting | undefined): Promise<void> {
  if (!sighting || (known && rememberDev(known, sighting) === known)) return;
  try {
    await updateMemory((memory) => rememberDev(memory, sighting));
  } catch {
    // Remembered next time.
  }
}
