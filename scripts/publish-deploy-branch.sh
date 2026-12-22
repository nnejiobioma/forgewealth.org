#!/usr/bin/env bash
# Commits the built site (_site/) to the `deploy` branch, which Hostinger's Git
# integration pulls into public_html. Each deploy adds a commit on top of the
# previous one (no force-push), so Hostinger can always pull cleanly.
#
# Usage: scripts/publish-deploy-branch.sh [build-dir] [branch]
# Expects to run inside a checkout whose `origin` can be pushed to.
set -euo pipefail

BUILD_DIR="$(cd "${1:-_site}" && pwd)"
BRANCH="${2:-deploy}"
WORKTREE="$(mktemp -d)"
SOURCE_SHA="$(git rev-parse --short HEAD)"

if [ ! -f "$BUILD_DIR/index.html" ]; then
  echo "No build found in $BUILD_DIR. Run the build first." >&2
  exit 1
fi

# CI runners have no git identity configured: commit as GitHub's Actions bot
if ! git config user.email >/dev/null 2>&1; then
  export GIT_AUTHOR_NAME="github-actions[bot]" GIT_COMMITTER_NAME="github-actions[bot]"
  export GIT_AUTHOR_EMAIL="41898282+github-actions[bot]@users.noreply.github.com"
  export GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"
fi

cleanup() { git worktree remove --force "$WORKTREE" >/dev/null 2>&1 || true; }
trap cleanup EXIT

if git ls-remote --exit-code --heads origin "$BRANCH" >/dev/null 2>&1; then
  git fetch --quiet --depth 1 origin "$BRANCH"
  git worktree add --quiet -B "$BRANCH" "$WORKTREE" "origin/$BRANCH"
else
  echo "Branch '$BRANCH' doesn't exist yet; creating it."
  git worktree add --quiet --orphan -b "$BRANCH" "$WORKTREE"
fi

# Replace the branch contents with the fresh build, so removed pages disappear too
git -C "$WORKTREE" rm -rq --ignore-unmatch .
cp -a "$BUILD_DIR/." "$WORKTREE/"

git -C "$WORKTREE" add -A
if git -C "$WORKTREE" diff --cached --quiet; then
  echo "Build is identical to the '$BRANCH' branch; nothing to publish."
  exit 0
fi

git -C "$WORKTREE" commit --quiet -m "Deploy $SOURCE_SHA"
git -C "$WORKTREE" push --quiet origin "$BRANCH"
echo "Published build of $SOURCE_SHA to '$BRANCH'."
