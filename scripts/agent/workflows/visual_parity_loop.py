"""Budgeted visual-parity critique & fix loop for OpenChess.

Run via Antigravity's `run_workflow`:
  run_workflow(
    ScriptPath="/home/azureuser/projects/OpenChess/scripts/agent/workflows/visual_parity_loop.py",
    Args={
      "target": "desktop",        # "desktop" | "mobile"
      "routes": ["home"],         # routes supported by capture.mjs
      "ref_dir": "previews/chesscom-ref",
      "out_dir": "previews/parity-runs/latest",
      "max_passes": 3,
      "focus": "Desktop Home hero & sidebar parity"
    },
    Description="OpenChess budgeted visual parity loop"
  )
"""

import json
import os
import subprocess

target = args.get("target", "desktop")
routes = args.get("routes", ["home"])
ref_dir = args.get("ref_dir", "previews/chesscom-ref")
out_dir = args.get("out_dir", f"previews/parity-runs/{target}")
max_passes = min(int(args.get("max_passes", 3)), 4)
focus = args.get("focus", f"{target} Chess.com visual parity")
max_tokens = int(args.get("max_tokens", 450_000))
max_seconds = int(args.get("max_seconds", 600))

CRITIC_SCHEMA = {
    "type": "object",
    "properties": {
        "pass": {"type": "boolean"},
        "p0": {"type": "array", "items": {"type": "string"}},
        "p1": {"type": "array", "items": {"type": "string"}},
        "summary": {"type": "string"},
    },
    "required": ["pass", "p0", "p1", "summary"],
}

FIX_SCHEMA = {
    "type": "object",
    "properties": {
        "files_edited": {"type": "array", "items": {"type": "string"}},
        "summary": {"type": "string"},
    },
    "required": ["files_edited", "summary"],
}


def capture_pass(pass_num: int, mode: str = "dev") -> str:
    pass_dir = os.path.join(out_dir, f"pass-{pass_num}")
    env = os.environ.copy()
    env["PATH"] = f"{os.path.expanduser('~')}/.local/bin:{env.get('PATH', '')}"
    cmd = [
        "node",
        ".agents/skills/chesscom-ui-parity/scripts/capture.mjs",
        f"--mode={mode}",
        f"--viewport={target}",
        f"--routes={','.join(routes)}",
        f"--out={pass_dir}",
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, env=env, timeout=120)
    if res.returncode != 0:
        raise RuntimeError(f"capture.mjs failed (pass {pass_num}): {res.stderr or res.stdout}")
    return pass_dir


async def run_loop(scope):
    history = []
    for pass_num in range(1, max_passes + 1):
        phase(f"Pass {pass_num} — Capture & Critique")
        pass_dir = capture_pass(pass_num, mode="dev")
        log(f"Captured {target} pass {pass_num} -> {pass_dir}")

        critique = await agent(
            prompt=(
                f"Audit OpenChess {target} parity pass {pass_num} for: {focus}.\n"
                f"Read {pass_dir}/metrics.json and the captured PNGs in {pass_dir}/.\n"
                f"Compare against available reference PNGs/specs in {ref_dir}/.\n"
                "Enforce OpenChess branding (no Chess.com trademarks or commercial bloat), "
                "Dark & Light contrast, 0 overflow, 0 broken images, and Mobile 0 px fixed-board.\n"
                "Return strict JSON: pass=true only when p0 is empty and p1 is empty."
            ),
            schema=CRITIC_SCHEMA,
            role=f"Visual Critic (Pass {pass_num})",
            type_name="visual-critic",
            model="flash",
        )
        history.append({"pass": pass_num, "dir": pass_dir, "critique": critique})
        log(
            f"Pass {pass_num} verdict: pass={critique['pass']}, "
            f"p0={len(critique['p0'])}, p1={len(critique['p1'])}"
        )

        if critique["pass"] or (not critique["p0"] and not critique["p1"]):
            break
        if pass_num == max_passes:
            break

        phase(f"Pass {pass_num} — Scoped Fix")
        fix = await agent(
            prompt=(
                f"Fix ONLY these measured {target} visual parity findings for '{focus}':\n"
                f"P0: {json.dumps(critique['p0'])}\n"
                f"P1: {json.dumps(critique['p1'])}\n"
                "Rules: obey apps/web/AGENTS.md (7-layer @layer CSS, 5-tier DAG, 0 px Mobile fixed-board, "
                "Dark & Light tokens). Do NOT run full pnpm build or full Playwright suites here; "
                "run `node scripts/agent/verify.mjs --fast` before finishing."
            ),
            schema=FIX_SCHEMA,
            role=f"UI Fixer (Pass {pass_num})",
            type_name="self",
            model="inherit",
        )
        log(f"Pass {pass_num} edited: {fix['files_edited']}")

    usage = tokens_used(scope)
    log(f"Total workflow tokens: {usage['total_tokens']}")
    return {"history": history, "tokens": usage}


try:
    result = await with_budget(
        run_loop,
        max_tokens=max_tokens,
        max_agents=max_passes * 2,
        max_seconds=max_seconds,
    )
    print(json.dumps(result, indent=2))
except BudgetExceeded as exc:
    log(f"Stopped by budget guard: {exc}")
    print(json.dumps({"stopped_by_budget": str(exc)}, indent=2))
