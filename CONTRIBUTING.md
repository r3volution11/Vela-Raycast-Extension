# Contributing to Vela IRC

How the extension works, and how to develop, test, submit and release it. What it does for people who use it is in the [README](README.md). The short list of rules that always apply, for coding agents and for people, is in [AGENTS.md](https://github.com/r3volution11/vela-raycast-extension/blob/main/AGENTS.md).

## Installing From Source

You need macOS, Node.js 22.22 or later and Raycast.

```sh
git clone https://github.com/r3volution11/vela-raycast-extension.git
cd vela-raycast-extension
npm install
npm run dev   # imports it into Raycast; it stays after you stop this
```

## Development

```sh
npm install
npm run dev                # ray develop: opens the extension in Raycast
scripts/test.sh            # unit tests, with Node's own test runner
npm run lint               # ray lint: manifest, icons, ESLint, Prettier
npm run build              # ray build: a distribution build into dist/
npx tsc --noEmit           # type-check, tests included
node scripts/check-vela-terms.mjs   # the terms the extension uses, against Vela's dictionary
```

- `src/lib/`: everything that isn't Raycast (sorting and sections, accessories, line counting, error messages, links, reading the script's answers, the scripting version it needs, which Vela to talk to), tested by `src/lib/*.test.ts`. Imports between these files name their `.ts` extension so Node can run them directly.
- `src/vela/script.ts`: the JXA script. `src/vela/script.test.ts` runs it in Node against a stand-in Vela, so the tests never send an Apple event, and compiles it with `osacompile` to check its syntax.
- `src/vela/bridge.ts`: runs the script with `runAppleScript` and turns its answer into conversations or a problem to show.
- `src/vela/memory.ts`: what the extension remembers in Raycast's LocalStorage (see [Vela Dev](#vela-dev)).
- `src/components/`, `src/hooks/` and the four command files: the views.
- `vela-terms.json`: every term of Vela's AppleScript dictionary the script uses. `scripts/check-vela-terms.mjs` checks them against Vela's dictionary; the same script is in [vela-alfred-workflow](https://github.com/r3volution11/vela-alfred-workflow).
- `.github/workflows/`: CI, and the nightly check against Vela's dictionary.

The tests never talk to Vela. To try the extension against a real Vela, run Vela Dev, then `npm run dev`, and choose Vela Dev in Search Conversations' search bar.

The Raycast Store asks for the latest `@raycast/api`: check with `npm view @raycast/api version` before a submission.

## Vela Dev

The extension can talk to Vela Dev, Vela's development build (bundle id `io.github.r3volution11.Vela.dev`, `vela-dev://` links), instead of Vela. Only people who have run Vela Dev ever see the choice:

- **When it's offered.** Vela Dev is available once it's installed (Launch Services knows its bundle id) and the extension has seen it running at least once. Every script run already checks whether Vela is running; the same run checks whether Vela Dev is, and once it has been seen, whether it's still installed. That's one more lookup by bundle id, with no Apple event and no other `osascript` run.
- **Switching.** Once it's available, Search Conversations has a dropdown in its search bar, **Vela** or **Vela Dev**, and Send Message an **App** field with the same choice. Catch Me Up and Unread Conversations use the choice too. Raycast keeps each one's conversations apart.
- **If Vela Dev is deleted,** the next run notices and the extension uses Vela; the dropdown comes back, with Vela Dev still chosen, when Vela Dev is installed again.
- **What's remembered,** in Raycast's LocalStorage, one item each: `app` (`vela` or `vela-dev`), `velaDevSeen` and `velaDevInstalled`. A run writes only when it sees something new. `src/lib/target.ts` has the rules, and `src/lib/target.test.ts` tests them.
- **The wrong Vela answers?** Check the dropdown in Search Conversations' search bar.

macOS asks for permission again for Vela Dev, since it's a separate app.

## What the Extension Asks Vela

Every command runs one small JavaScript for Automation script (`src/vela/script.ts`) with `osascript`. It first checks whether Vela is running without launching it, then asks for Vela's `scripting version`, then sends what's below. Reading your conversations takes one Apple event per property, however many conversations you have, and Vela answers from what it has open, never its database. Nothing polls: lists read once when they open, and the menu bar command every 5 minutes.

Vela raises its `scripting version` only for changes that could break extensions. A Vela without one (older than 1.5), or with a lower one than the extension needs (`REQUIRED_SCRIPTING_VERSION` in `src/lib/scripting-version.ts`, now 1), is asked nothing else, and the extension says “This extension needs Vela 1.5 or later”. `vela-terms.json` lists every term of Vela's dictionary the extension uses.

| What | AppleScript Equivalent |
| --- | --- |
| Every command, first | `get scripting version` |
| List | `get {id, name, network name, kind, unread count, mention count, muted, joined} of every conversation` |
| Open in Vela | none: the link `vela://open?id=<id>` |
| Send | `send message "…" to conversation id "<id>" allowing multiple lines true/false` |
| Draft | `draft message "…" to conversation id "<id>"` |
| Catch Me Up (one) | `catch up conversation id "<id>"` |
| Catch Me Up (command) | `catch up`, after checking that an unmuted conversation has something unread |
| Open Recap | `open recap conversation id "<id>"` |
| Mark Read | `mark read conversation id "<id>"` |
| Mark All Read | `mark all read` |

## Testing

`scripts/test.sh` runs the extension's tests and those of `scripts/check-vela-terms.mjs`. They make no sound and never talk to Vela. They're not `npm test`: the Store's copy of the extension leaves the tests out (see [Store Submission](#store-submission)), and `package.json` is the same in both, so it names no script that needs them.

`src/vela/terms.test.ts` keeps `vela-terms.json` honest: it reads the script for the terms it uses (`app.sendMessage(…, { to: … })`, `app.conversations.unreadCount()`, the `COLUMNS` it reads, and so on) and fails if one isn't in `vela-terms.json`, or if `vela-terms.json` lists one the extension no longer mentions. That's a heuristic, not a parser: it only sees terms used on a variable named `app`, and the comments in `termsInJXA` (in `scripts/check-vela-terms.mjs`) list what it misses. Add a term to `vela-terms.json` by hand when you use it some other way.

When there's a Vela.sdef on your Mac, one more test checks every term in `vela-terms.json` against it. It finds it like `scripts/check-vela-terms.mjs` does: `VELA_SDEF`, or Vela's repository checked out beside this one (`../Vela IRC` or `../Vela-IRC`). Without one it's skipped, and CI checks the terms against Vela's `next` instead.

## Store Submission

What's left before `npm run publish`:

1. **Screenshots.** Up to 6, at least 3 recommended, taken with Raycast's **Capture Window** command, which makes the 2000 × 1250 PNGs the Store needs. They're optional for the pull request, but the Store page looks empty without them. Raycast's checks on the pull request reject a set that doesn't look like Capture Window made it: one wallpaper and one appearance (light or dark) for every shot, the window centered with the same margin all round, no development icon in the bottom bar, no menu bar shots, and nothing but PNGs. There's no other way to make them: they have to be the real Raycast window.
   1. Quit Vela, then start it with demo data, so no real networks or nicks show: `open -a Vela --args --demo`. Quit Vela Dev if it's running.
   2. In Raycast's settings, give **Capture Window** (in the Raycast extension) a hotkey, choose a **Custom Wallpaper** in its settings so the background doesn't depend on your desktop, and keep Raycast in one appearance for every shot.
   3. Run `npm run dev`, on a Retina display (a non-Retina one makes the wrong size). Capture Window works on extensions in development mode and leaves out the development badge.
   4. If Search Conversations has a **Vela / Vela Dev** dropdown in its search bar (it does once the extension has seen Vela Dev running), people who use Vela never see that: with Vela Dev quit, run **Clear Local Storage & Cache** from the action panel's debug actions, then reopen the command. The dropdown, and Send Message's **App** field, are gone until the extension sees Vela Dev running again.
   5. For each view, open it, press the hotkey and tick **Save to Metadata**. They land in `metadata/`, numbered.
   6. Suggested views: Search Conversations with its Mentions, Unread and All sections; the action panel (⌘K) on a conversation with a mention; Write Message with a few lines typed and **Send all N lines** showing; Send Message with its conversation dropdown open. Keep the action panel's debug actions out of the shot.
   7. Leave Unread Conversations (a menu bar command) and Catch Me Up (it shows Vela, not Raycast) out.
   8. Check that the icon looks right with Raycast in dark mode.
2. **CHANGELOG.** A first submission has one entry, `## [Initial Version] - {PR_MERGE_DATE}`; Raycast fills in the date.
3. **Check.** `npm view @raycast/api version` is the version in `package.json` (the Store asks for the latest); `npm run lint`, `scripts/test.sh` and `npm run build` pass; `CI=true npx ray lint` also checks `package-lock.json`. `ray lint` warns that the **Catch Me Up** command title should be "Catch Me up": it's the name of Vela's feature, and a warning doesn't fail. `scripts/publish.sh --check` shows what publish will copy, and publishes nothing.
4. **Publish.** Commit, then run `npm run publish` in a terminal. It runs `scripts/publish.sh`, which runs Raycast's publish from a temporary clone of your last commit without the files only this repository needs: `AGENTS.md`, `CONTRIBUTING.md`, `LICENSE`, `vela-terms.json`, the tests, and the scripts only they use (`LEAVE_OUT` in the script). Raycast's review bot asks new extensions to ship only what people who install them use, and raycast/extensions' own MIT license covers every extension, so they stay in this repository. Publish asks you to sign in with GitHub, forks [raycast/extensions](https://github.com/raycast/extensions) into your account (as `raycast-extensions`) if you haven't yet, copies the clone in as `extensions/vela-irc` (without `.git`, `.github` and `node_modules`) and opens a draft pull request; running it again adds to the same pull request. The script then brings publish's tag back here and deletes the clone.
5. **On the pull request,** fill in the template: tick its checklist, add a short screencast, say that Vela is free at [velairc.app](https://velairc.app), that `open -a Vela --args --demo` lets a reviewer try it without an IRC account, and that "Catch Me Up" is spelled as Vela spells its feature. Then mark it **Ready for review**. Raycast's team reviews it before it's in the Store.

The extension is MIT-licensed, as the Raycast Store requires. Vela itself is licensed under the MPL-2.0; the extension contains none of Vela's code, only the names of its AppleScript terms and its bundle ids.

## Releasing

The Raycast Store builds the extension from [raycast/extensions](https://github.com/raycast/extensions), so a release is a pull request there:

1. Add what changed to the top of `CHANGELOG.md`, under a `## [What Changed] - {PR_MERGE_DATE}` heading (Raycast fills in the date), and commit.
2. Check that `npm run lint`, `scripts/test.sh` and `npm run build` pass (CI runs them too).
3. If a Raycast reviewer pushed changes to an earlier pull request, run `npx @raycast/api@latest pull-contributions` first, so you don't undo them.
4. Run `npm run publish`. It copies your last commit, without the files only this repository needs, to `extensions/vela-irc` in your fork of raycast/extensions and opens the pull request, or adds to an open one. Raycast's team reviews it, and once it's merged, Raycast updates the installed extensions.

## Working Across Vela and This Extension

The extension talks to Vela only through Vela's AppleScript dictionary ([`Vela/Vela.sdef`](https://github.com/r3volution11/Vela-IRC/blob/next/Vela/Vela.sdef) in Vela's repository) and its `vela://` links. `vela-terms.json` lists every term it uses.

- **Change Vela's dictionary first.** A term has to be in Vela before the extension can use it.
- **Adding a term is safe**: nothing uses it yet. Use it here once a Vela that has it is released, and say which Vela the extension then needs (`REQUIRED_VELA` in `src/lib/scripting-version.ts`).
- **Removing or renaming a term breaks released extensions.** Do it only after this extension and the Alfred workflow no longer use it (it's out of their `vela-terms.json`, and they're released), and raise Vela's `scripting version` in the same change. An extension that needs the new dictionary raises `REQUIRED_SCRIPTING_VERSION` to match, so an older Vela says which Vela it needs instead of failing.
- **Use the same branch name in both repositories** for a change on both sides. Locally, check out that branch in Vela beside this repository: the tests and `node scripts/check-vela-terms.mjs` use its Vela.sdef. On GitHub, the dictionary check on a push here uses Vela's branch of the same name when there is one, instead of `next`.
- **The dictionary check** (`.github/workflows/vela-terms.yml`, **Vela's dictionary** in the Actions tab) runs on every push and every night. It checks `vela-terms.json` against Vela.sdef on Vela's `next`, which must pass, and on `main`, which only reports (`--soft`), since the released Vela can predate terms the extension already uses. So when a change to Vela's dictionary would break the extension, the check here fails within a day. When a scheduled run fails, GitHub emails whoever last changed its schedule. GitHub turns scheduled runs off after 60 days without commits; turn it back on in the Actions tab.
