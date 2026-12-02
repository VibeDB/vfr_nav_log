# Agentic loop

Six steps from idea to a merged change on [VibeDB/vfr_nav_log](https://github.com/VibeDB/vfr_nav_log). Default working branch is `develop`. Merging to `main` publishes `dist` to the root of the `gh-pages` branch, which GitHub Pages serves. Max (`mxdbld`) is the only person who approves and merges.

Templates: [brief-template.md](./brief-template.md), [feature issue](./.github/ISSUE_TEMPLATE/feature.yml), [bug issue](./.github/ISSUE_TEMPLATE/bug.yml), [pull request](./.github/pull_request_template.md). Recurring rules live in `AGENTS.md`.

## Steps

### 1. Brief — AI chief of staff

Max brings an idea. The AI chief of staff writes a one-page brief (goal, user/problem, scope in/out, constraints, acceptance criteria, open questions, owner bots, links). If the stack or architecture is still open, Tech Advisor answers those questions in the brief before planning starts.

**Handoff:** brief status is "Ready for planning".

### 2. Plan — AI chief of staff

Split the brief into small GitHub issues, one issue = one pull request. Each issue has a "done when" checklist, an owner bot, a size (S or M), and whether Design Studio must go first. Anything larger than M is split again.

**Handoff:** issues opened on `VibeDB/vfr_nav_log`, ready to build (or ready for mockups). The board https://github.com/orgs/VibeDB/projects/2 adds them in Todo.

### 3. Build — VFR Nav Log App (Design Studio first if needed)

If the issue says design is needed, Design Studio delivers mockups and links them on the issue before coding starts. VFR Nav Log App then branches off `develop`, implements the issue, and opens a pull request using the PR template (linked issue, verification, acceptance checklist, self-correction round count).

**Handoff:** pull request opened, CI running.

### 4. Check — CI, then Code Auditor

CI runs tests, lint, and build on every pull request. After CI is green, Code Auditor reviews the diff. A CI failure or a blocking Code Auditor finding goes back to **Build**, not to Max.

**Self-correction:** VFR Nav Log App fixes the PR and Code Auditor (and CI) re-check. Maximum **2** rounds. If it is still blocked after 2 rounds, stop and escalate to Max with the remaining findings. Do not start a third silent loop.

**Handoff:** CI green, Code Auditor has no blocking findings — or escalated to Max.

### 5. Ship — Max

Max reviews the green pull request, then merges. Working branches merge to `develop`, which publishes a standing preview at https://vibedb.github.io/vfr_nav_log/develop/ (`gh-pages/develop/`). A merge to `main` publishes `dist` to the root of the `gh-pages` branch and does not delete `develop/`. GitHub Pages is served from that branch.

**Handoff:** change is on `main`, and the live site updates from `gh-pages`.

### 6. Learn — AI chief of staff, with Code Auditor

After ship (and after any escalation), write recurring review findings into `AGENTS.md` so the next Build avoids them. Record Max's decisions in project memory and, if they change how work is done, in `AGENTS.md` too. One-off nits do not need a rule.

**Handoff:** `AGENTS.md` (and memory) updated; the next issue starts at Build, or a new idea starts at Brief.

## Who does what

| Role | Owns |
| --- | --- |
| Max (`mxdbld`) | Ideas, brief approvals when asked, merge, deploy, board status, escalation after 2 failed Check rounds |
| AI chief of staff | Brief, Plan, and the Learn write-back to `AGENTS.md` |
| Tech Advisor | Architecture and stack questions during Brief (and on request mid-build) |
| Design Studio | Mockups, before Build, when the issue says design is needed |
| VFR Nav Log App | Feature branches off `develop`, implementation, PRs, self-correction fixes |
| Code Auditor | PR diff review after CI; flags recurring findings for Learn |

## Quick rules

- One brief can yield many issues; one issue yields one PR.
- Base every working branch on `develop`.
- Acceptance criteria are checkable "done when" statements, copied from issue to PR.
- Max is the only merge gate. Check loops without him until the 2-round limit.
- Production is the `gh-pages` root after a merge to `main`. The standing preview of `develop` is https://vibedb.github.io/vfr_nav_log/develop/.
- A push to `develop` publishes a standing preview at https://vibedb.github.io/vfr_nav_log/develop/ (`gh-pages/develop/`).
- Board: https://github.com/orgs/VibeDB/projects/2. Issues and pull requests are auto-added and land in Todo. A closed issue or a merged pull request moves to Done. Max sets In Progress and In Review by hand. Agents have no project access.
