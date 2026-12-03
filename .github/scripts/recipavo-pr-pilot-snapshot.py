"""Read-only Recipavo PR pilot snapshot, using the existing GitHub CLI connection."""

import argparse
import json
import re
import subprocess
from datetime import datetime, timezone

REPO = "ozirix-dev/Reseptit"
API = f"repos/{REPO}"
OWNER = re.compile(
    r"(?m)^\s*(?:\*\*)?Työn omistaja:(?:\*\*)?\s*"
    r"(Chat[- ]?[1-5]|Codex[- ]?[0-5]|Kokki-Codex|Reseptit Preflight)\s*(?:\*\*)?\s*$"
)


def github(*args):
    response = subprocess.run(
        ["gh", "api", "--method", "GET", *args],
        capture_output=True, check=True, encoding="utf-8", timeout=30,
    )
    return json.loads(response.stdout)


def listed(path):
    pages = github("--paginate", "--slurp", path)
    return [entry for page in pages for entry in page]


def main_sha():
    return github(f"{API}/git/ref/heads/main")["object"]["sha"]


def open_pulls():
    return listed(f"{API}/pulls?state=open&base=main&per_page=100")


def signature(pulls):
    return {p["number"]: (p["head"]["sha"], p["updated_at"], p["draft"]) for p in pulls}


def tested_revision(pr, main, lookup):
    candidate = pr.get("merge_commit_sha")
    if pr.get("merged_at") and candidate:
        return "merge_commit", candidate
    if pr["state"] != "open" or pr.get("mergeable") is not True or not candidate:
        return "unknown", None
    parents = [entry["sha"] for entry in lookup(candidate)["parents"]]
    if parents != [main, pr["head"]["sha"]]:
        return "different_parents", None
    return "current_test_merge", candidate


def elapsed_seconds(start, end):
    return int((datetime.fromisoformat(end) - datetime.fromisoformat(start)).total_seconds()) if end else None


def checks(ref):
    pages = github(
        "--paginate", "--slurp", f"{API}/commits/{ref}/check-runs?filter=latest&per_page=100"
    )
    return [
        {"name": check["name"], "status": check["status"], "conclusion": check["conclusion"]}
        for page in pages
        for check in page["check_runs"]
        if check["head_sha"] == ref
    ]


def pr_row(pr, live_main):
    number = pr["number"]
    detail = github(f"{API}/pulls/{number}")
    if detail["base"]["repo"]["full_name"] != REPO or detail["base"]["ref"] != "main":
        raise RuntimeError(f"PR #{number} does not target {REPO}:main")
    if signature([pr]) != signature([detail]):
        raise RuntimeError(f"PR #{number} changed during collection")
    head = detail["head"]["sha"]
    tested_state, tested = tested_revision(
        detail, live_main, lambda sha: github(f"{API}/git/commits/{sha}")
    )
    owner = OWNER.search(detail.get("body") or "")
    files = github(f"{API}/pulls/{number}/files?per_page=8")
    reviews = listed(f"{API}/pulls/{number}/reviews?per_page=100")
    return {
        "number": number,
        "owner": owner[1] if owner else None,
        "state": "MERGED" if detail["merged_at"] else "DRAFT" if detail["draft"] and detail["state"] == "open" else detail["state"].upper(),
        "head": head,
        "recorded_base": detail["base"]["sha"],
        "test_merge_state": tested_state,
        "tested_sha": tested,
        "hold_labels": [item["name"] for item in detail["labels"] if re.search(r"\bhold\b", item["name"], re.I)],
        "changed_files": detail["changed_files"],
        "path_sample": [item["filename"] for item in files],
        "created_at": detail["created_at"],
        "merged_at": detail["merged_at"],
        "opened_to_merged_seconds": elapsed_seconds(detail["created_at"], detail["merged_at"]),
        "head_checks": checks(head),
        "tested_checks": checks(tested) if tested and tested != head else [],
        "github_reviews_on_head": [row["state"] for row in reviews if row["commit_id"] == head],
    }


def snapshot(tracked):
    live_main = main_sha()
    opened = open_pulls()
    pulls = {pr["number"]: pr for pr in opened}
    for number in tracked:
        if number not in pulls:
            pulls[number] = github(f"{API}/pulls/{number}")
    rows = [pr_row(pulls[number], live_main) for number in sorted(pulls)]
    if main_sha() != live_main or signature(open_pulls()) != signature(opened):
        raise RuntimeError("The live main or open-PR queue changed during collection")
    return {
        "repository": REPO,
        "main": live_main,
        "captured_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "open_count": len(opened),
        "pull_requests": rows,
        "scope": "GitHub-observed facts only; no verified review authority, release authorization, human steps or token estimates.",
    }


def numbers(value):
    if not value.strip():
        return []
    parts = [part.strip() for part in value.split(",")]
    if len(parts) > 3 or any(not re.fullmatch(r"[1-9][0-9]{0,8}", part) for part in parts):
        raise argparse.ArgumentTypeError("Provide up to three comma-separated positive PR numbers")
    return list(dict.fromkeys(map(int, parts)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--prs", type=numbers, default=[], help="Also include up to three tracked PR numbers")
    args = parser.parse_args()
    try:
        result = snapshot(args.prs)
    except (OSError, ValueError, KeyError, RuntimeError, subprocess.SubprocessError) as error:
        parser.exit(1, f"Snapshot unavailable ({type(error).__name__}): {error}\n")
    print(json.dumps(result, ensure_ascii=True, indent=2))


if __name__ == "__main__":
    main()
