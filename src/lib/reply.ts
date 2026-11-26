// The JSON the extension's scripts print (src/vela/script.ts), read back. No
// Raycast imports here, so `npm test` can run this with plain Node.

import {
  notInstalledProblem,
  notRunningProblem,
  outdatedProblem,
  problemFromError,
  type Problem,
  type ProblemContext,
} from "./problems.ts";
import type { DevSighting } from "./target.ts";

export type AppState = "notRunning" | "notInstalled";

/** What any answer can also carry: what the script saw of Vela Dev, when the request asked. */
type WithDev = { dev?: DevSighting };

export type ScriptSuccess = { ok: true; columns?: unknown; count?: number; nothingUnread?: boolean } & WithDev;

export type ScriptFailure = (
  | { ok: false; state: AppState }
  /** Vela has no `scripting version` (null), or a lower one than the extension needs. */
  | { ok: false; outdated: true; scriptingVersion: number | null }
  | { ok: false; number: number | null; message: string }
) &
  WithDev;

export type ScriptReply = ScriptSuccess | ScriptFailure;

/** Reads a script's output. Anything that isn't one of its answers becomes a failure saying so. */
export function parseReply(stdout: string): ScriptReply {
  let value: unknown;
  try {
    value = JSON.parse(stdout.trim());
  } catch {
    return { ok: false, number: null, message: "Raycast couldn't read Vela's answer." };
  }
  if (typeof value !== "object" || value === null || typeof (value as { ok?: unknown }).ok !== "boolean") {
    return { ok: false, number: null, message: "Raycast couldn't read Vela's answer." };
  }
  const reply = value as Record<string, unknown>;
  const sighting = devSighting(reply.dev);
  const dev = sighting ? { dev: sighting } : {};
  if (reply.ok === true) {
    return {
      ok: true,
      ...(reply.columns !== undefined ? { columns: reply.columns } : {}),
      ...(typeof reply.count === "number" ? { count: reply.count } : {}),
      ...(reply.nothingUnread === true ? { nothingUnread: true } : {}),
      ...dev,
    };
  }
  if (reply.state === "notRunning" || reply.state === "notInstalled") {
    return { ok: false, state: reply.state, ...dev };
  }
  if (reply.outdated === true) {
    return {
      ok: false,
      outdated: true,
      scriptingVersion: typeof reply.scriptingVersion === "number" ? reply.scriptingVersion : null,
      ...dev,
    };
  }
  return {
    ok: false,
    number: typeof reply.number === "number" ? reply.number : null,
    message: typeof reply.message === "string" ? reply.message : "",
    ...dev,
  };
}

/** The script's `dev`, if it's one: anything else is as if it saw nothing. */
function devSighting(value: unknown): DevSighting | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const { running, installed } = value as Record<string, unknown>;
  if (typeof running !== "boolean") return undefined;
  return typeof installed === "boolean" ? { running, installed } : { running };
}

/** The problem a failed reply describes. */
export function problemFromFailure(reply: ScriptFailure, appName: string, context: ProblemContext): Problem {
  if ("state" in reply) {
    return reply.state === "notInstalled" ? notInstalledProblem(appName) : notRunningProblem(appName);
  }
  if ("outdated" in reply) return outdatedProblem(appName);
  return problemFromError(reply.number, reply.message, appName, context);
}
