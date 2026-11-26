import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  appLink,
  changedItems,
  encodeQueryValue,
  isDevAvailable,
  MEMORY_KEYS,
  memoryFromItems,
  NEW_MEMORY,
  openLink,
  rememberDev,
  sameMemory,
  targetFor,
  targetForChoice,
  VELA,
  VELA_DEV,
  withChoice,
  type AppMemory,
} from "./target.ts";

const ID = "6F9619FF-8B86-D011-B42D-00C04FC964FF/#vela";

function memory(overrides: Partial<AppMemory> = {}): AppMemory {
  return { ...NEW_MEMORY, ...overrides };
}

test("a choice names Vela or Vela Dev, Vela for anything else", () => {
  assert.equal(targetForChoice(undefined), VELA);
  assert.equal(targetForChoice("vela"), VELA);
  assert.equal(targetForChoice("something else"), VELA);
  assert.equal(targetForChoice("vela-dev"), VELA_DEV);
  assert.equal(VELA.bundleId, "io.github.r3volution11.Vela");
  assert.equal(VELA_DEV.bundleId, "io.github.r3volution11.Vela.dev");
});

describe("Vela Dev is offered", () => {
  test("when it's installed and the extension has seen it running", () => {
    assert.equal(isDevAvailable(memory({ devSeen: true, devInstalled: true })), true);
  });

  test("not when it's installed but has never been seen running", () => {
    assert.equal(isDevAvailable(memory({ devSeen: false, devInstalled: true })), false);
  });

  test("not when it was seen but has been deleted since", () => {
    assert.equal(isDevAvailable(memory({ devSeen: true, devInstalled: false })), false);
  });

  test("not on a new install", () => {
    assert.equal(isDevAvailable(NEW_MEMORY), false);
    assert.equal(targetFor(NEW_MEMORY), VELA);
  });
});

describe("what a run saw of Vela Dev", () => {
  test("running: seen and installed", () => {
    assert.deepEqual(rememberDev(NEW_MEMORY, { running: true }), memory({ devSeen: true, devInstalled: true }));
  });

  test("installed but never seen running: not offered yet", () => {
    const after = rememberDev(NEW_MEMORY, { running: false, installed: true });
    assert.deepEqual(after, memory({ devInstalled: true }));
    assert.equal(isDevAvailable(after), false);
  });

  test("deleted after it was seen: still seen, no longer installed", () => {
    const after = rememberDev(memory({ devSeen: true, devInstalled: true }), { running: false, installed: false });
    assert.deepEqual(after, memory({ devSeen: true, devInstalled: false }));
    assert.equal(isDevAvailable(after), false);
  });

  test("installed again after that: offered again, without running it first", () => {
    const after = rememberDev(memory({ devSeen: true, devInstalled: false }), { running: false, installed: true });
    assert.equal(isDevAvailable(after), true);
  });

  test("not running, and the script didn't look whether it's installed: nothing changes", () => {
    const before = memory({ devSeen: true, devInstalled: true });
    assert.equal(rememberDev(before, { running: false }), before);
  });

  test("nothing new, or nothing seen, gives back the same memory, so nothing is written", () => {
    const before = memory({ devSeen: true, devInstalled: true });
    assert.equal(rememberDev(before, { running: true }), before);
    assert.equal(rememberDev(before, { running: false, installed: true }), before);
    assert.equal(rememberDev(before, undefined), before);
  });
});

describe("the stored choice", () => {
  const available = memory({ devSeen: true, devInstalled: true });

  test("is used while Vela Dev is available", () => {
    assert.equal(targetFor({ ...available, choice: "vela-dev" }), VELA_DEV);
    assert.equal(targetFor({ ...available, choice: "vela" }), VELA);
  });

  test("withChoice changes it, and gives back the same memory for the same choice", () => {
    assert.deepEqual(withChoice(available, "vela-dev"), { ...available, choice: "vela-dev" });
    assert.equal(withChoice(available, "vela"), available);
  });

  test("falls back to Vela when Vela Dev is chosen but no longer installed, and comes back with it", () => {
    const chosen = { ...available, choice: "vela-dev" as const };
    const deleted = rememberDev(chosen, { running: false, installed: false });
    assert.equal(targetFor(deleted), VELA);
    assert.equal(deleted.choice, "vela-dev", "the choice is kept");
    assert.equal(targetFor(rememberDev(deleted, { running: true })), VELA_DEV);
  });

  test("falls back to Vela when Vela Dev is chosen but has never been seen running", () => {
    assert.equal(targetFor(memory({ choice: "vela-dev", devInstalled: true })), VELA);
  });
});

describe("in LocalStorage", () => {
  test("each field has its own item, read back as it was written", () => {
    const remembered = memory({ choice: "vela-dev", devSeen: true, devInstalled: true });
    const items = Object.fromEntries(changedItems(NEW_MEMORY, remembered));
    assert.deepEqual(items, { app: "vela-dev", velaDevSeen: true, velaDevInstalled: true });
    assert.deepEqual(memoryFromItems(items), remembered);
    assert.deepEqual(Object.values(MEMORY_KEYS).sort(), ["app", "velaDevInstalled", "velaDevSeen"]);
  });

  test("only what changed is written", () => {
    const before = memory({ devSeen: true, devInstalled: true });
    assert.deepEqual(changedItems(before, withChoice(before, "vela-dev")), [["app", "vela-dev"]]);
    assert.deepEqual(changedItems(before, before), []);
  });

  test("nothing, or anything unexpected, reads as a new install", () => {
    assert.deepEqual(memoryFromItems(undefined), NEW_MEMORY);
    assert.deepEqual(memoryFromItems({}), NEW_MEMORY);
    assert.deepEqual(memoryFromItems({ app: "vela-nightly", velaDevSeen: "true", velaDevInstalled: 1 }), NEW_MEMORY);
  });

  test("sameMemory compares every field", () => {
    assert.ok(sameMemory(memory(), memory()));
    assert.ok(!sameMemory(memory(), memory({ choice: "vela-dev" })));
    assert.ok(!sameMemory(memory(), memory({ devSeen: true })));
    assert.ok(!sameMemory(memory(), memory({ devInstalled: true })));
  });
});

test("open links take the id, encoded as Vela writes them", () => {
  assert.equal(openLink(VELA, ID), "vela://open?id=6F9619FF-8B86-D011-B42D-00C04FC964FF/%23vela");
  assert.equal(openLink(VELA_DEV, ID), "vela-dev://open?id=6F9619FF-8B86-D011-B42D-00C04FC964FF/%23vela");
  assert.equal(encodeQueryValue("a&b+c d#e/f"), "a%26b%2Bc%20d%23e/f");
  assert.equal(new URL(openLink(VELA, "x/&&chan")).searchParams.get("id"), "x/&&chan");
});

test("app links bring the right Vela forward", () => {
  assert.equal(appLink(VELA), "vela://");
  assert.equal(appLink(VELA_DEV), "vela-dev://");
});
