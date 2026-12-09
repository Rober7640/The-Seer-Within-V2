#!/usr/bin/env bash
# funnel-localize stages 3 → 7b on one run folder, one after the other.
#
#   bash run-pipeline.sh <locale> <run dir> [--scope fb|tarot|legal|fb,tarot] [--hooks <hooks.json>]
#                        [--key-var ANTHROPIC_API_KEY_BACKUP_1] [--env .env] [--no-second-read]
#
# Run from the root of the l10n clone (~/tsw-l10n), never the OneDrive checkout.
# Every stage writes one output file and skips itself when it exists, so rerunning this
# script RESUMES; delete a stage's output to redo it. A run folder made by drift.mts --write
# is already frozen (groups.json), so --scope/--hooks are ignored for it.
#
# Stops after Codex's second read (codex2/). The ruling on those flags is done by Claude in
# the session (codex2-decisions.json → overrides.json), then `review.mts adjudicate` again.
set -euo pipefail

LOCALE="${1:?locale (fr-FR, es-US, …)}"; RUN="${2:?run dir, e.g. localize/runs/<locale>/run1}"; shift 2
KEY_VAR=ANTHROPIC_API_KEY_BACKUP_1; ENV_FILE=.env; SECOND=1; TR_EXTRA=()
while [ $# -gt 0 ]; do
  case "$1" in
    --scope|--hooks) TR_EXTRA+=("$1" "$2"); shift 2 ;;
    --key-var) KEY_VAR="$2"; shift 2 ;;
    --env) ENV_FILE="$2"; shift 2 ;;
    --no-second-read) SECOND=0; shift ;;
    *) echo "unknown option $1" >&2; exit 2 ;;
  esac
done

[ -f scripts/l10n/translate.mts ] || { echo "run this from the l10n clone's root (~/tsw-l10n)" >&2; exit 2; }
case "$PWD" in *OneDrive*) echo "refusing: this is the OneDrive checkout (live .env). Use ~/tsw-l10n." >&2; exit 2 ;; esac
[ -f "localize/locales/$LOCALE/pack.json" ] || { echo "no pack localize/locales/$LOCALE/" >&2; exit 2; }
[ -f localize/runs/extract/segments.jsonl ] || { echo "no extract: run npx tsx scripts/l10n/extract.mts first" >&2; exit 2; }

K=(--locale "$LOCALE" --env "$ENV_FILE" --key-var "$KEY_VAR")
LOG="$RUN/pipeline.log"; mkdir -p "$RUN"
say() { echo "== $(date +%T) $*" | tee -a "$LOG"; }

if [ ! -f "$RUN/translations.json" ]; then
  say "translate ($LOCALE → $RUN)"
  npx tsx scripts/l10n/translate.mts --run "$RUN" ${TR_EXTRA[@]+"${TR_EXTRA[@]}"} "${K[@]}" --wait 180 2>&1 | tee -a "$LOG"
  [ -f "$RUN/translations.json" ] || { say "translate not finished: rerun to keep waiting"; exit 1; }
fi

[ -f "$RUN/checks.json" ] || { say "checks"; npx tsx scripts/l10n/review.mts checks "$RUN" "${K[@]}" 2>&1 | tee -a "$LOG"; }
[ -f "$RUN/bt.json" ] || { say "back-translate"; npx tsx scripts/l10n/review.mts bt "$RUN" "${K[@]}" --wait 180 2>&1 | tee -a "$LOG"; }
say "codex review (2 at a time; skips packets already done)"
npx tsx scripts/l10n/review.mts codex "$RUN" "${K[@]}" 2>&1 | tee -a "$LOG"
[ -f "$RUN/final.json" ] || { say "adjudicate"; npx tsx scripts/l10n/review.mts adjudicate "$RUN" "${K[@]}" --wait 180 2>&1 | tee -a "$LOG"; }

if [ "$SECOND" = 1 ]; then
  say "codex second read of final.json (blind to round 1)"
  npx tsx scripts/l10n/review.mts codex "$RUN" "${K[@]}" --fr "$RUN/final.json" --out codex2 2>&1 | tee -a "$LOG"
fi

node -e '
const fs=require("fs"),p=require("path"),d=process.argv[1];
const j=(n,x)=>fs.existsSync(p.join(d,n))?JSON.parse(fs.readFileSync(p.join(d,n),"utf8")):x;
const flags=(dir)=>{const f=p.join(d,dir);if(!fs.existsSync(f))return null;const o=fs.readdirSync(f).filter(n=>n.endsWith(".json")).map(n=>j(p.join(dir,n)));
 return {flags:o.reduce((a,x)=>a+x.flags.length,0),soundsTranslated:(o.reduce((a,x)=>a+x.soundsTranslated,0)/(o.length||1)).toFixed(1),packets:o.length}};
const adj=Object.values(j("adjudication.json",{}));
console.log(JSON.stringify({lines:Object.keys(j("final.json",{})).length,codex1:flags("codex"),rewritten:adj.filter(a=>a.decision==="rewrite").length,
 disputed:Object.keys(j("disputed.json",{})).length,codex2:flags("codex2")},null,1));' "$RUN" | tee -a "$LOG"
say "done. Next: rule on $RUN/codex2 flags in the session → overrides.json → review.mts adjudicate (same batch, \$0) → assemble.mts"
