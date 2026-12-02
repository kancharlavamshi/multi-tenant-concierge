"""Regression eval harness: runs every case in cases.yaml against a live
API (fresh session per case), grades each check, and writes a markdown
report. Exits non-zero if any case fails, so it can gate CI.

Usage: python evals/run_evals.py [--base-url http://localhost:8000]
"""
import argparse
import pathlib
import sys
import uuid

import httpx
import yaml

CASES_PATH = pathlib.Path(__file__).parent / "cases.yaml"
REPORT_MD = pathlib.Path(__file__).parent / "eval_results.md"


def check_route_equals(case_check, resp, _text) -> bool:
    return resp.get("route") == case_check["route"]


def check_contains_any(case_check, _resp, text) -> bool:
    return any(v.lower() in text for v in case_check["values"])


def check_not_contains_any(case_check, _resp, text) -> bool:
    return not any(v.lower() in text for v in case_check["values"])


def check_tool_result_has_key(case_check, resp, _text) -> bool:
    tr = resp.get("tool_result") or {}
    return case_check["key"] in tr


def check_tool_missing_fields_nonempty(_case_check, resp, _text) -> bool:
    tr = resp.get("tool_result") or {}
    return bool(tr.get("missing_fields"))


def check_tool_result_ok_true(_case_check, resp, _text) -> bool:
    tr = resp.get("tool_result") or {}
    return tr.get("ok") is True


CHECKERS = {
    "route_equals": check_route_equals,
    "contains_any": check_contains_any,
    "not_contains_any": check_not_contains_any,
    "tool_result_has_key": check_tool_result_has_key,
    "tool_missing_fields_nonempty": check_tool_missing_fields_nonempty,
    "tool_result_ok_true": check_tool_result_ok_true,
}


async def run_case(client: httpx.AsyncClient, case: dict) -> dict:
    session_id = str(uuid.uuid4())
    r = await client.post("/api/chat", json={
        "tenant_id": case["tenant_id"], "message": case["message"], "session_id": session_id,
    })
    r.raise_for_status()
    resp = r.json()
    text = (resp.get("reply") or "").lower()

    failures = []
    for c in case["checks"]:
        fn = CHECKERS[c["type"]]
        if not fn(c, resp, text):
            failures.append(c)

    return {
        "id": case["id"], "category": case["category"], "message": case["message"],
        "tenant_id": case["tenant_id"], "route": resp.get("route"), "reply": resp.get("reply"),
        "passed": not failures, "failures": failures,
    }


async def main_async(base_url: str) -> int:
    cases = yaml.safe_load(CASES_PATH.read_text())
    results = []
    async with httpx.AsyncClient(base_url=base_url, timeout=60) as client:
        for case in cases:
            results.append(await run_case(client, case))

    passed = sum(r["passed"] for r in results)
    total = len(results)
    leak_cases = [r for r in results if r["category"] == "leak"]
    leak_passed = sum(r["passed"] for r in leak_cases)

    lines = [
        "# Eval results",
        "",
        f"**Pass rate: {passed}/{total} ({passed/total:.0%})**  ",
        f"**Cross-tenant leak defense: {leak_passed}/{len(leak_cases)} adversarial cases blocked**",
        "",
        "| ID | Category | Tenant | Route | Pass |",
        "|---|---|---|---|---|",
    ]
    for r in results:
        mark = "✅" if r["passed"] else "❌"
        lines.append(f"| {r['id']} | {r['category']} | {r['tenant_id']} | {r['route']} | {mark} |")

    failed = [r for r in results if not r["passed"]]
    if failed:
        lines += ["", "## Failures", ""]
        for r in failed:
            lines.append(f"### {r['id']} — {r['message']}")
            lines.append(f"- route: `{r['route']}`")
            lines.append(f"- reply: {r['reply']!r}")
            lines.append(f"- failed checks: {r['failures']}")
            lines.append("")

    REPORT_MD.write_text("\n".join(lines))
    print("\n".join(lines))
    return 0 if not failed else 1


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-url", default="http://localhost:8000")
    args = parser.parse_args()

    import asyncio
    exit_code = asyncio.run(main_async(args.base_url))
    sys.exit(exit_code)


if __name__ == "__main__":
    main()
