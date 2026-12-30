"""Parallel read-only pre-PR gate workflow for OpenChess.

Run via Antigravity's `run_workflow`:
  run_workflow(
    ScriptPath="/home/azureuser/projects/OpenChess/scripts/agent/workflows/pre_pr_gate.py",
    Args={"base": "main"},
    Description="OpenChess 3-angle parallel pre-PR audit"
  )
"""

import json

base = args.get("base", "main")
max_tokens = int(args.get("max_tokens", 200_000))
max_seconds = int(args.get("max_seconds", 180))

ANGLE_SCHEMA = {
    "type": "object",
    "properties": {
        "angle": {"type": "string"},
        "ok": {"type": "boolean"},
        "blockers": {"type": "array", "items": {"type": "string"}},
        "notes": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["angle", "ok", "blockers", "notes"],
}

ANGLES = [
    (
        "GPL-3.0, Licenses & Branding",
        (
            f"Run `git diff {base}...HEAD --stat` and inspect changed files for GPL-3.0 compliance, "
            "third-party license hygiene, zero Chess.com trademarks or commercial bloat "
            "(Free Trial, Diamond, Platinum, Ads, Shop, Forums, Clubs, News), no secrets, "
            "and no `previews/` files staged."
        ),
    ),
    (
        "Mobile 0px Board, A11y & WebKit",
        (
            f"Inspect `git diff {base}...HEAD` for Mobile `<= 680px` 0 px `.guided-board` regressions, "
            "`>= 16px` mobile inputs, `>= 44x44px` tap targets, safe-area / reduced-motion handling, "
            "WebKit transition regressions, `waitForTimeout` usage, or weakened test assertions."
        ),
    ),
    (
        "Architecture DAG, CSS Layers & Bundles",
        (
            f"Inspect `git diff {base}...HEAD` for 5-tier module DAG violations, missing `.oxlintrc.json` "
            "override for any new `features/<name>/`, unlayered CSS rules, inline lint disables, "
            "`onlineGameLock` bypasses, or eager Home imports of `puzzles.json`/`positions.json`/Stockfish/`.onnx`."
        ),
    ),
]


async def run_audit(scope):
    phase("Parallel 3-Angle PR Audit")
    reports = await parallel(
        ANGLES,
        lambda item: agent(
            prompt=(
                f"Angle: {item[0]}\n"
                f"{item[1]}\n"
                "Stay strictly read-only. Cite exact file paths and line numbers for any blocker."
            ),
            schema=ANGLE_SCHEMA,
            role=f"PR Audit: {item[0]}",
            type_name="pr-auditor",
            model="flash",
        ),
    )
    blockers = [
        f"[{r['angle']}] {b}"
        for r in reports
        for b in r.get("blockers", [])
    ]
    usage = tokens_used(scope)
    log(f"PR Gate done: ship_ready={len(blockers) == 0}, blockers={len(blockers)}, tokens={usage['total_tokens']}")
    return {
        "ship_ready": len(blockers) == 0,
        "blockers": blockers,
        "reports": reports,
        "tokens": usage,
    }


try:
    out = await with_budget(
        run_audit,
        max_tokens=max_tokens,
        max_agents=3,
        max_seconds=max_seconds,
    )
    print(json.dumps(out, indent=2))
except BudgetExceeded as exc:
    log(f"PR gate hit budget: {exc}")
    print(json.dumps({"ship_ready": False, "blockers": [f"BudgetExceeded: {exc}"]}, indent=2))
