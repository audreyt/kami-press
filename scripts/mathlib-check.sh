#!/bin/bash
# Separate from proof:b2r: the reached Mathlib modules have a different trust boundary.
set -euo pipefail
umask 077
if [[ $# != 2 ]]; then
  echo 'usage: bun run proof:mathlib B2R_CHECKOUT ANTT_MATHLIB_DIRECTORY' >&2
  exit 2
fi
b2r=$(cd "$1" && pwd -P)
math=$(cd "$2" && pwd -P)
lib=$(cd "$math/../lib" && pwd -P)
cd "$(dirname "$0")/.."

check_tree() {
  local actual dirty
  actual=$(git -C "$1" rev-parse HEAD:./)
  dirty=$(git -C "$1" status --porcelain --untracked-files=all -- .)
  if [[ "$actual" != "$2" || -n "$dirty" ]]; then
    echo "Expected clean source tree $2 at $1" >&2
    exit 1
  fi
}
check_tree "$math" d6a74b5210be846cce5dffaaad98c2be4375c6d4
check_tree "$lib" 82058a7546e6ff7d96b794b39bd4cdc6d8d00dff
check_tree "$b2r/src" 6bc6bab376cea7eab17200606319c0b0dd9ffb08
check_tree "$b2r/checker" dfb73cf6f7d55032bd13f65c0e11743ec8f54ef2
cmp bend-compiler.lock.json "$b2r/bend-compiler.lock.json"
cli="$b2r/src/cli.ts"
[[ "$(bun "$cli" --version)" == 0.5.0 ]] || { echo 'Expected b2r 0.5.0' >&2; exit 2; }

base=$(cd "${TMPDIR:-/tmp}" && pwd -P)
scratch=$(mktemp -d "$base/kami-press-math.XXXXXXXX")
trap '[[ "$scratch" == "$base"/kami-press-math.???????? ]] && rm -rf -- "$scratch"' EXIT
ln -s "$lib" "$scratch/lib"
ln -s "$math" "$scratch/mathlib"
cp -R kernel/mathlib "$scratch/audit"

# Use the pinned translator's own standalone mounts. Resolve the same physical
# std tree as Mathlib, after checking it against the AnTT lock.
bun -e '
  const [root, work, home] = process.argv.slice(1);
  const { resolveAnTT, verifyAnTTTree, setupAnTTDeps } = await import(root + "/src/antt_lock.ts");
  const tool = resolveAnTT();
  if (tool?.lockSha256 !== "2832934509e015345ae8c21aa5ea875a745a9de821c8239d8ce543def8666a55")
    throw new Error("Missing or unexpected AnTT installation");
  verifyAnTTTree(home, tool.rattle, tool.lock, true);
  setupAnTTDeps(work, { ...tool, anttHome: home });
' "$b2r" "$scratch" "$(dirname "$math")"

crate="$scratch/press_kernel"
source=(--kernel kernel/press_kernel.bend --laws LAWS.bend)
bun "$cli" --structural --read-back --require-core --laws-module "${source[@]}" \
  --proof PROOF.bend --crate-name press_kernel --out "$crate" >&2
cp kernel/press-antt.json "$crate/antt-project.json"
bun "$cli" mathlib "$scratch/audit" --mathlib "$math" --crate "$crate" "${source[@]}" \
  --native-ext nat --allow-axioms Prim.Axiom.lem \
  --expect-sha256 684c90616e226885bb0649d543d4260d7a71ba597469fef8890df6c155264dd1 \
  --json > "$scratch/result.json"
bun -e '
  const report = await Bun.file(process.argv[1]).json();
  const [crate] = report.crates;
  if (report.verdict !== "accepted" || report.cacheUsed !== false ||
      report.statementPinChecked !== true || report.usedAxioms.length !== 0 ||
      report.reachedAxioms.join() !== "Prim.Axiom.lem" || report.nativeExtensions.join() !== "nat" ||
      report.crates.length !== 1 || crate.standaloneLawsChecked !== true)
    throw new Error("Unexpected Mathlib assumptions or incomplete checks");
  const { verdict, projectSha256, admitted, dependencies, mathlibModules, usedAxioms,
    reachedAxioms, nativeExtensions, executableSha256, cacheUsed, statementPinChecked } = report;
  console.log(JSON.stringify({ verdict, projectSha256, admitted, dependencies, mathlibModules,
    usedAxioms, reachedAxioms, nativeExtensions, executableSha256, cacheUsed, statementPinChecked,
    specSha256: crate.sha256, standaloneLawsChecked: crate.standaloneLawsChecked }, null, 2));
' "$scratch/result.json"
