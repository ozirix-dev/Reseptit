"""Read-only Recipavo PR pilot snapshot, using the existing GitHub CLI connection."""

import argparse
import json
import re
import subprocess
from datetime import datetime, timezone
from pathlib import Path

REPO = "ozirix-dev/Reseptit"
API = f"repos/{REPO}"
WATCHED_WORKFLOWS = {"Recipe site", "Chat owner metadata"}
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


def merge_revision(pr, main, lookup):
    """Identify a merge revision, not the revision actually checked out by CI."""
    candidate = pr.get("merge_commit_sha")
    if pr.get("merged_at") and candidate:
        return "merge_commit", candidate
    if pr["state"] != "open" or pr.get("mergeable") is not True or not candidate:
        return "unknown", None
    parents = [entry.get("sha") for entry in (lookup(candidate).get("parents") or [])]
    if len(parents) != 2 or not all(parents):
        return "unknown", None
    if parents != [main, pr["head"]["sha"]]:
        return "different_parents", None
    return "current_merge_candidate", candidate


def elapsed_seconds(start, end):
    return int((datetime.fromisoformat(end) - datetime.fromisoformat(start)).total_seconds()) if end else None


def checks(ref):
    pages = github(
        "--paginate", "--slurp", f"{API}/commits/{ref}/check-runs?filter=all&per_page=100"
    )
    return [
        {
            **{key: check.get(key) for key in (
                "id", "name", "head_sha", "status", "conclusion", "html_url",
                "details_url", "started_at", "completed_at",
            )},
            "check_suite_id": (check.get("check_suite") or {}).get("id"),
            "app": {key: (check.get("app") or {}).get(key) for key in ("id", "slug", "name")},
        }
        for page in pages
        for check in page["check_runs"]
        if check.get("head_sha") == ref
    ]


def pr_row(pr, live_main):
    number = pr["number"]
    detail = github(f"{API}/pulls/{number}")
    if detail["base"]["repo"]["full_name"] != REPO or detail["base"]["ref"] != "main":
        raise RuntimeError(f"PR #{number} does not target {REPO}:main")
    if signature([pr]) != signature([detail]):
        raise RuntimeError(f"PR #{number} changed during collection")
    head = detail["head"]["sha"]
    merge_state, merge_sha = merge_revision(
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
        "merge_revision_state": merge_state,
        "merge_revision_sha": merge_sha,
        "tested_combination": {
            "state": "unknown",
            "reason": "CI checkout evidence is not collected; check-run associations do not prove the tested BASE.",
        },
        "hold_labels": [item["name"] for item in detail["labels"] if re.search(r"\bhold\b", item["name"], re.I)],
        "changed_files": detail["changed_files"],
        "path_sample": [item["filename"] for item in files],
        "created_at": detail["created_at"],
        "merged_at": detail["merged_at"],
        "opened_to_merged_seconds": elapsed_seconds(detail["created_at"], detail["merged_at"]),
        "head_checks": checks(head),
        "merge_revision_checks": checks(merge_sha) if merge_sha and merge_sha != head else [],
        "github_reviews_on_head": [row["state"] for row in reviews if row["commit_id"] == head],
    }


def targets_main(pr):
    base = pr.get("base") or {}
    repo = base.get("repo") or {}
    return base.get("ref") == "main" and (
        repo.get("full_name") == REPO or repo.get("url") == f"https://api.github.com/{API}"
    )


def event_context(name, event):
    """Select PRs from the actual event without inferring a run's checkout."""
    if (event.get("repository") or {}).get("full_name") != REPO:
        raise ValueError("Event repository does not match the snapshot repository")
    source = {"event": name, "action": event.get("action")}
    if name == "workflow_dispatch":
        return [], source
    if name in {"pull_request", "pull_request_review"}:
        pr = event.get("pull_request") or {}
        if not targets_main(pr):
            raise ValueError("Event PR does not target the snapshot repository's main")
        return [pr["number"]], source
    if name != "workflow_run":
        raise ValueError("Unsupported snapshot event")

    run = event.get("workflow_run") or {}
    if run.get("name") not in WATCHED_WORKFLOWS or run.get("status") != "completed":
        raise ValueError("Only completed, named CI workflows may refresh the snapshot")
    source["workflow_run"] = {key: run.get(key) for key in (
        "id", "name", "path", "html_url", "run_attempt", "event", "head_sha",
        "head_branch", "status", "conclusion", "created_at", "run_started_at", "updated_at",
    )}
    source["workflow_run"]["head_repository"] = (run.get("head_repository") or {}).get("full_name")
    source["pr_selection"] = "unresolved"
    source["selected_prs"] = []
    sha = run.get("head_sha") or ""
    if not re.fullmatch(r"[0-9a-f]{40}", sha):
        source["reason"] = "Run HEAD is missing or invalid; no PR association inferred"
        return [], source

    refs = run.get("pull_requests") or []
    if run.get("event") == "pull_request" and refs:
        selected = sorted({pr["number"] for pr in refs
                           if targets_main(pr) and (pr.get("head") or {}).get("sha") == sha})
        source["pr_selection"] = "workflow_run.pull_requests" if selected else "unresolved"
    elif run.get("event") == "pull_request" or (
        run.get("event") == "push" and run.get("head_branch") == "main"
        and (run.get("head_repository") or {}).get("full_name") == REPO
    ):
        # A main push normally has no pull_requests. Association with a commit
        # alone is insufficient: only its exact merged result may be selected.
        associated = listed(f"{API}/commits/{sha}/pulls?per_page=100")
        selected = sorted({pr["number"] for pr in associated if targets_main(pr) and (
            (run["event"] == "pull_request" and (pr.get("head") or {}).get("sha") == sha)
            or (run["event"] == "push" and pr.get("merged_at") and pr.get("merge_commit_sha") == sha)
        )})
        source["pr_selection"] = "exact_commit_to_pr" if selected else "unresolved"
    else:
        selected = []
    source["selected_prs"] = selected
    if not selected:
        source["reason"] = "No exact main-targeting PR association; the open queue is still observed"
    return selected, source


def snapshot(tracked, trigger=None):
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
        "trigger": trigger or {"event": "cli"},
        "open_count": len(opened),
        "pull_requests": rows,
        "scope": "GitHub-observed facts only, not a merge gate; no verified CI checkout, review authority, release authorization, human steps or token estimates.",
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
    parser.add_argument("--event-name", choices=("pull_request", "pull_request_review", "workflow_run", "workflow_dispatch"))
    parser.add_argument("--event-path", type=Path, help="GitHub event payload; must accompany --event-name")
    args = parser.parse_args()
    if bool(args.event_name) != bool(args.event_path):
        parser.error("--event-name and --event-path must be supplied together")
    try:
        event_prs, trigger = event_context(
            args.event_name, json.loads(args.event_path.read_text(encoding="utf-8"))
        ) if args.event_path else ([], None)
        result = snapshot(sorted(set(args.prs + event_prs)), trigger)
    except (OSError, ValueError, KeyError, RuntimeError, subprocess.SubprocessError) as error:
        parser.exit(1, f"Snapshot unavailable ({type(error).__name__}): {error}\n")
    print(json.dumps(result, ensure_ascii=True, indent=2))


if __name__ == "__main__":
    main()
