# Agentic loop

Six steps from idea to a merged change on [VibeDB/vfr_nav_log](https://github.com/VibeDB/vfr_nav_log). Default working branch is `develop`. Merging to `main` publishes `dist` to the root of the `gh-pages` branch, which GitHub Pages serves. The Admin (`mxdbld`) is the only person who approves and merges.

Templates: [brief-template.md](./brief-template.md), [feature issue](./.github/ISSUE_TEMPLATE/feature.yml), [bug issue](./.github/ISSUE_TEMPLATE/bug.yml), [pull request](./.github/pull_request_template.md). Recurring rules live in `AGENTS.md`.

## Steps

### 1. Brief — AI chief of staff

The Admin brings an idea. The AI chief of staff writes a one-page brief (goal, user/problem, scope in/out, constraints, acceptance criteria, open questions, owner bots, links). If the stack or architecture is still open, Tech Advisor answers those questions in the brief before planning starts.

**Handoff:** brief status is "Ready for planning".

### 2. Plan — AI chief of staff

Split the brief into small GitHub issues, one issue = one pull request. Each issue has a "done when" checklist, an owner bot, a size (S or M), and whether Design Studio must go first. Anything larger than M is split again.

**Handoff:** issues opened on `VibeDB/vfr_nav_log`. [NavLog RoadMap](https://github.com/orgs/VibeDB/projects/2) auto-adds them. An issue from the AI chief of staff, or one it asks a dev bot to create, stays in Backlog. Work starts only when the Admin moves it to Ready. A request the Admin makes directly to a dev bot starts right away, in In progress.

### 3. Build — VFR Nav Log App (Design Studio first if needed)

If the issue says design is needed, Design Studio delivers mockups and links them on the issue before coding starts. VFR Nav Log App picks up a Ready card, or a request the Admin made directly, branches off `develop`, pushes, and sets In progress. While it is In progress, the branch stays pushed, screenshots and verification are reported to the Admin, and no pull request is opened. Further fixes stay on that branch. Update `docs/SPEC.md` in the same PR for any behaviour or layout change.

**Handoff:** In progress. The Admin has the screenshots and the verification. No pull request yet.

### 4. Check — CI, then Code Auditor

After the Admin validates, the card goes to In review and the pull request into `develop` is opened with the PR template. CI runs tests, lint, and build. After CI is green, Code Auditor reviews the diff. A CI failure or a blocking Code Auditor finding goes back to **Build**, not to the Admin.

**Self-correction:** VFR Nav Log App fixes the PR and Code Auditor (and CI) re-check. Maximum **2** rounds. If it is still blocked after 2 rounds, stop and escalate to the Admin with the remaining findings. Do not start a third silent loop.

**Handoff:** CI green, Code Auditor has no blocking findings — or escalated to the Admin.

### 5. Ship — Admin

The Admin reviews the green pull request, then merges. The merged pull request moves to Done. Working branches merge to `develop`, which publishes a standing preview at https://vibedb.github.io/vfr_nav_log/develop/ (`gh-pages/develop/`).

A release:

1. Bump the version in `package.json` and `package-lock.json`, and update `CHANGELOG.md`.
2. Open a pull request from `develop` into `main`. The Admin merges it.
3. Tag `vX.Y.Z` on `main`.
4. Publish a GitHub Release using that changelog section as the notes.

Syncs and releases between `develop` and `main`, in either direction, must use "Create a merge commit", never a squash. A feature pull request into `develop` can be squashed.

A merge to `main` publishes `dist` to the root of the `gh-pages` branch and does not delete `develop/`. GitHub Pages is served from that branch.

**Handoff:** change is on `main`, and the live site updates from `gh-pages`.

### 6. Learn — AI chief of staff, with Code Auditor

After ship (and after any escalation), write recurring review findings into `AGENTS.md` so the next Build avoids them. Record Admin's decisions in project memory and, if they change how work is done, in `AGENTS.md` too. Update `docs/SPEC.md` in the same PR for any behaviour or layout change. One-off nits do not need a rule.

**Handoff:** `AGENTS.md` (and memory) updated; the next issue starts at Build, or a new idea starts at Brief.

## Who does what

| Role | Owns |
| --- | --- |
| Admin (`mxdbld`) | Ideas, brief approvals when asked, the In progress pre-check, merge, deploy, escalation after 2 failed Check rounds |
| AI chief of staff | Brief, Plan, and the Learn write-back to `AGENTS.md` |
| Tech Advisor | Architecture and stack questions during Brief (and on request mid-build) |
| Design Studio | Mockups, before Build, when the issue says design is needed |
| VFR Nav Log App | Board cards (project token), feature branches off `develop`, the In progress report, the pull request after the Admin validates, self-correction fixes |
| Code Auditor | PR diff review after CI; flags recurring findings for Learn |

## Quick rules

- One brief can yield many issues; one issue yields one PR.
- Update `docs/SPEC.md` in the same PR for any behaviour or layout change.
- Base every working branch on `develop`.
- Acceptance criteria are checkable "done when" statements, copied from issue to PR.
- The Admin is the only merge gate. Check loops without the Admin until the 2-round limit.
- Production is the `gh-pages` root after a merge to `main`. The standing preview of `develop` is https://vibedb.github.io/vfr_nav_log/develop/.
- A push to `develop` publishes a standing preview at https://vibedb.github.io/vfr_nav_log/develop/ (`gh-pages/develop/`).
- Board: NavLog RoadMap, https://github.com/orgs/VibeDB/projects/2. Statuses: Backlog, Ready, In progress, In review, Done. Issues and pull requests are auto-added. Closed or merged items move to Done. The orchestrating bot moves cards with a project token. Cloud agents have no project access and do not move cards. An issue from the AI chief of staff stays in Backlog until the Admin moves it to Ready. A direct request from the Admin starts in In progress. In progress means the branch, screenshots, and verification are with the Admin and no pull request exists yet. After the Admin validates: In review, open the pull request, CI green, Code Auditor. The Admin merges.
