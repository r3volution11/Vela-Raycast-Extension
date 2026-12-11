#!/bin/zsh
# Publishes the extension to the Raycast Store: `npm run publish` runs this.
#
# Raycast's `ray publish` copies the folder it runs in into a pull request to
# raycast/extensions, which the Store builds from. Raycast's review bot asks
# extensions not to ship files that are only for coding agents, such as
# AGENTS.md, and to keep them in their own repository. So this script runs
# `ray publish` from a temporary clone of this repository's last commit that
# leaves out the files in LEAVE_OUT, and this repository keeps them.
#
# - The clone is a sparse checkout without LEAVE_OUT, so `git status` there
#   is clean, as publish requires. It has this repository's branch, tags and
#   origin, and node_modules is linked from here for publish's own lint.
# - Publish tags the commit it publishes (__raycast_latest_publish_…). The
#   script fetches that tag back here, so the next publish and
#   `npx @raycast/api@latest pull-contributions` (run here, as always) find it.
# - The clone is deleted however the script ends.
# - Uncommitted changes here wouldn't be in the clone, so the script stops
#   when there are any, as publish itself does.
# - Where this folder isn't its own repository with LEAVE_OUT committed (in
#   raycast/extensions, say), it runs `ray publish` here, unchanged.
#
# Usage:
#   scripts/publish.sh [option…]  Publish; options go to `ray publish`
#                                 (`npm run publish -- --verbose`)
#   scripts/publish.sh --check    Make the clone, run publish's lint there,
#                                 check it, list what publish would copy, and
#                                 delete it. Publishes nothing.
#   scripts/publish.sh --help     Print this.
#
# Exit status: publish's own; 1 when there are uncommitted changes, no
# node_modules, or a failed check.

set -euo pipefail
script=${0:A}
cd "${script:h}/.."

LEAVE_OUT=(AGENTS.md)
publish=(npx @raycast/api@latest publish)

usage() { sed -n '2,/^$/s/^# \{0,1\}//p' "$script"; }

check=false
case "${1:-}" in
  --help|-h) usage; exit 0 ;;
  --check) check=true; shift ;;
esac

root=$PWD
if [[ "$(git rev-parse --show-toplevel 2>/dev/null)" != "$root" ]] ||
  ! git ls-files --error-unmatch -- $LEAVE_OUT >/dev/null 2>&1; then
  $check && { print "Nothing to leave out here: publish would run in this folder as it is."; exit 0; }
  exec $publish "$@"
fi

if [[ -n "$(git status --porcelain)" ]]; then
  print -u2 "There are uncommitted changes, which publish would leave out. Commit them first."
  $check || exit 1
fi
[[ -d node_modules ]] || { print -u2 "No node_modules: run npm ci first."; exit 1; }

tmp=$(mktemp -d -t vela-irc-publish)
checkout=$tmp/vela-irc
cleanup() {
  cd "$root"
  if ! $check && [[ -d $checkout/.git ]]; then
    git fetch --quiet "$checkout" '+refs/tags/__raycast_*:refs/tags/__raycast_*' ||
      print -u2 "Couldn't fetch publish's tags back from $checkout."
  fi
  rm -rf "$tmp"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
trap 'exit 129' HUP

git clone --quiet --no-checkout "$root" "$checkout"
git -C "$checkout" remote set-url origin "$(git remote get-url origin)"
excluded=("!/${^LEAVE_OUT}")  # Everything ('/*') but these.
git -C "$checkout" sparse-checkout set --no-cone '/*' $excluded
git -C "$checkout" checkout --quiet
ln -s "$root/node_modules" "$checkout/node_modules"
for file in $LEAVE_OUT; do
  [[ ! -e $checkout/$file ]] || { print -u2 "$file is in the clone."; exit 1; }
done
cd "$checkout"

if ! $check; then
  $publish "$@"
  exit
fi

CI=true npx ray lint
[[ -z "$(git status --porcelain)" ]] || { git status --short; print -u2 "The clone isn't clean after lint."; exit 1; }
print "\nPublish would copy (from $checkout):"
find . \( -name .git -o -name .github -o -name node_modules -o -name raycast-env.d.ts \) -prune -o -type f -print |
  sed 's|^\./||' | sort
print "\nLeft out: $LEAVE_OUT. The clone is clean, and is deleted now."
