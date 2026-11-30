---
title: Benchmarks
layout: default
nav_order: 6
description: "Prism v1.9.1 vs native Claude Code on change work and bug fixes, plus Grove engine accuracy."
permalink: /benchmarks/
---

# Prism benchmarks

Prism v1.9.1 (Grove v0.66.0, Astkit v0.16.11), measured 2026-11-29. Prism 2.0 gives the same answers as v1.9.1 apart from two fixes, so these results are expected to carry over; 2.0 itself was not re-benchmarked.

## Setup

Claude Code 2.1.332 with Claude Sonnet 5.5, run headless (`claude -p`). Each task ran twice: once with Claude Code's own tools (native), once with Prism set up through `prism init --interface cli`, where the agent runs the `prism` command in Bash and no MCP server is registered. Same task, same checkout, same tests in both arms. One task ran at a time.

Runs were generated with prompt caching off, then every request was repriced at Sonnet 5.5's 5-minute-cache prices (input $2, cache write $2.50, cache read $0.10, output $10 per million tokens). **Startup** is the first request of a session (system prompt, tools, project instructions). **Task cost** is everything after it. Tool calls are the actions the agent takes (each grep, read, edit, test run or `prism` command). Requests are model API calls.

A task is solved when its hidden tests pass (bug fixes), or when every affected site is changed and the project's tests pass (change work).

## Change work: 32 tasks

Seeded renames and signature changes in Python (12), Java (7), TypeScript (8) and Go (5): renaming an interface or base-class method that shares its name with unrelated methods, renaming a property or option, and changing a function's signature.

| | Native | Prism v1.9.1 | Prism / native |
|---|---:|---:|---:|
| Solved | 31 / 32 | **32 / 32** | |
| Task cost per task | $0.0924 | $0.0768 | **0.83×** |
| Tool calls per task | 9.5 | 6.8 | **0.72×** |
| Model requests per task (after startup) | 7.8 | 6.3 | 0.81× |
| Startup per session | $0.0649 | $0.0667 | 1.03× |
| Total per task, startup included | $0.1573 | $0.1435 | 0.91× |

Prism was cheaper on task cost in 25 of the 32 pairs. The one solve difference is echo `HTTPStatusCoder.StatusCode`, which native missed.

By language (Prism / native):

| Language | Tasks | Solved native / Prism | Task cost | Tool calls |
|---|---:|---|---:|---:|
| TypeScript | 8 | 8 / 8 | 0.68× | 0.62× |
| Go | 5 | 4 / 5 | 0.85× | 0.62× |
| Java | 7 | 7 / 7 | 0.91× | 0.80× |
| Python | 12 | 12 / 12 | 0.94× | 0.80× |

Slices with 5-8 tasks show direction, not a precise figure.

## Bug fixes: 41 GitHub issues

Real issues filed after the model's training cutoff, from Go, Java, TypeScript and Python projects (gin, chi, echo, urfave/cli, gson, jackson-databind, jackson-dataformat-xml, dubbo, hono, zod, urllib3, pydantic). The set has 42 tasks; one is invalid and is left out.

| | Native | Prism v1.9.1 | Prism / native |
|---|---:|---:|---:|
| Solved | 26 / 41 | 25 / 41 | |
| Task cost per task | $0.0772 | $0.0747 | **0.97×** |
| Tool calls per task | 8.3 | 7.7 | 0.92× |
| Model requests per task (after startup) | 6.6 | 6.7 | 1.00× |
| Startup per session | $0.0651 | $0.0668 | 1.03× |
| Total per task, startup included | $0.1423 | $0.1415 | 0.99× |

Read this as parity. The one solve difference is urfave/cli pr2419: both arms found the line to change in their first request, and Prism's arm kept a trimmed copy of the argument where native and the upstream fix use `rargs[0]`, which Prism's answer showed three lines above. It was ruled a task-level miss after reading both transcripts.

## Over a working session

Startup is paid once per session and task cost once per task. Projected saving of Prism vs native for a session of N tasks of one kind:

| Tasks in session | Change work | Bug fixes |
|---:|---:|---:|
| 1 | 9% | 1% |
| 10 | 16% | 3% |
| 20 | 16% | 3% |
| 40 | 16% | 3% |

The projection does not model context growth within a long session. It does not count Prism's one-time indexing, which costs time, not tokens.

## Compared with October

The previous reference run measured Prism v0.87.39 (2026-10-21) on the same change tasks and 40 of the same issues.

| | v0.87.39 | v1.9.1 |
|---|---:|---:|
| Change work, task cost vs native | 0.76× | 0.83× |
| Bug fixes, task cost vs native | 0.92× | 0.97× |
| Native task cost per change task | $0.0646 | $0.0924 |

Both arms cost about 30% more per task than in October, on the same tasks, with a newer Claude Code. Prism's ratio to native moved toward parity over the same period. Per-task ratios do not repeat between runs, so a few points of movement in the bug-fix ratio is within run-to-run variation.

## Limits

- One model (Sonnet 5.5), one agent (Claude Code), one run per cell. Opus was not measured against native.
- Two cells hit the account's usage limit mid-run; both pairs were removed and rerun whole.
- Small change tasks cost Prism more. Where native spent under $0.04, Prism cost more on 3 of 4 (1.22×). Where native spent over $0.12, Prism was cheaper on all 8 (0.72×). A change-impact answer plus a follow-up text search of the same name is a fixed cost that a five-request task does not repay.

## Engine accuracy (Grove)

Call-edge precision and recall against each language's compiler or runtime ground truth on pinned repositories. CI-gated (`grove/eval/baseline.json`). Scored 2026-10-22 on Grove v0.63.25; every release since, through Grove v0.66.0 in Prism 2.0, passes the same floors, so no row is lower.

| Language | Corpus | Ground truth | Precision | Recall |
|---|---|---|---:|---:|
| Go | gin / cobra | SSA + VTA | 0.979 / 0.995 | 0.997 / 1.000 |
| Java | commons-lang / commons-io | javac + javap | 1.000 / 1.000 | 1.000 / 1.000 |
| C# | Newtonsoft.Json | Roslyn | 0.971 | 0.977 |
| TypeScript | socket.io / p-queue | TypeScript compiler API | 0.937 / 0.959 | 0.992 / 1.000 |
| JavaScript | express | TypeScript checker (checkJs) | 0.885 | 1.000 |
| Rust | ripgrep / fd | rust-analyzer SCIP | 0.965 / 0.952 | 0.906 / 0.913 |
| C | jansson / cJSON | clang | 1.000 / 0.998 | 0.998 / 0.999 |
| Swift | SwiftyJSON / Files | SourceKit | 1.000 / 1.000 | 1.000 / 1.000 |
| Kotlin | turtle | kotlinc + javap | 1.000 | 1.000 |
| Objective-C | json-framework / CocoaLumberjack | clang | 1.000 / 0.975 | 1.000 / 0.957 |
| Python | flask | pytest trace (dynamic) | 0.896 | 0.787 |
| PHP | PHP-Parser / league/csv | Xdebug trace (dynamic) | 0.922 / 0.947 | 0.683 / 0.837 |

COBOL and JCL are supported with a regression-tested graph. Their accuracy is not yet independently scored.

## Sources

- [Fact sheet: Prism v1.9.1 benchmark](https://github.com/provasign/prism/blob/main/docs/benchmarks/prism-v1.9.1-2026-11-29.md)
- [Raw records, transcripts and tallies](https://github.com/provasign/research/tree/main/harness/results) (`bench-v191rc-change32-2026-11-29`, `bench-v191rc-issue42-2026-11-29`)
- [Change-impact completeness, engine only](https://github.com/provasign/prism/blob/main/docs/benchmarks/ENGINE.md)
