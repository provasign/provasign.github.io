---
title: Benchmarks
layout: default
nav_order: 6
description: "Prism v1.9.1 vs native Claude Code on change work and bug fixes, Grove engine accuracy, and Prism's SBOM and CBOM against cdxgen, OSV-Scanner, Trivy, Syft, GitHub, Microsoft sbom-tool, CBOMkit, CodeQL, qelens and Bearer."
permalink: /benchmarks/
---

# Prism benchmarks

The agent study measured change tasks and bug fixes. Separate studies measured how accurately Prism identifies calls, packages and cryptographic operations.

| Study | What was measured |
|---|---|
| [Change work](#change-work-32-tasks) | 32 tasks solved with Prism, 31 with native tools |
| [Bug fixes](#bug-fixes-41-github-issues) | 25 of 41 solved with Prism, 26 with native tools |
| [Code graph](#engine-accuracy-grove) | Call edges checked against compilers and runtime traces |
| [Package inventory](#bills-of-materials-sbom-cbom) | 16,352 of 16,701 scored package versions matched |
| [Crypto labels](#quantum-labels) | 106 of 283 reference rows matched with a nearby vulnerable label in v2.12.0 |

## Setup

We ran each task once with Claude Code’s own tools and once with the Prism CLI on the same checkout and tests. The 29 November 2026 run used Claude Code 2.1.332, Sonnet 5.5 and Prism v1.9.1. This study predates Prism 2.x.

- **Solved** means that every expected site was changed and project tests passed for a change task, or hidden tests passed for a bug fix.
- **Startup** is the first request of a session. **Task cost** covers the remaining requests.
- **Tool calls** include searches, reads, edits, tests and Prism commands. **Requests** count model API calls.

The runs used `claude -p` with caching off and one task at a time. We repriced the requests at five-minute cache rates per million tokens ($2 input, $2.50 write, $0.10 read, $10 output).

## Change work: 32 tasks

Seeded renames and signature changes in Python (12), Java (7), TypeScript (8) and Go (5): renaming an interface or base-class method that shares its name with unrelated methods, renaming a property or option, and changing a function's signature.

| Metric | Native | Prism v1.9.1 | Prism / native |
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

The smallest language samples contain only five to eight tasks.

## Bug fixes: 41 GitHub issues

Real issues filed after the model's training cutoff, from Go, Java, TypeScript and Python projects (gin, chi, echo, urfave/cli, gson, jackson-databind, jackson-dataformat-xml, dubbo, hono, zod, urllib3, pydantic). The set has 42 tasks; one is invalid and is left out.

| Metric | Native | Prism v1.9.1 | Prism / native |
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

Grove v0.63.25 was scored on 22 October 2026. These figures compare call edges against compiler or runtime evidence on pinned projects. Where a row contains two scores, they follow the order of the two projects.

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


## Bills of materials (SBOM, CBOM)

### Package inventory

The reference contains **16,701 package coordinates** from lockfiles and resolvers in 43 public projects after fixture exclusions. npm accounts for 72.1% of those coordinates.

| Tool | Recall | Precision |
|---|---:|---:|
| Prism v2.5.0 | 97.9% | 99.5% |
| cdxgen | **98.1%** | 98.9% |
| OSV-Scanner | 95.7% | 98.4% |
| Trivy | 95.1% | **99.6%** |
| Syft | 94.6% | 91.0% |
| GitHub dependency graph | 88.5% | 92.1% |
| Microsoft sbom-tool | 59.5% | 98.6% |

Prism matched 16,352 coordinates and reported 77 extras. Opting into package resolution with `--resolve` increased the match count to 16,662 (99.8% recall) and reduced precision to 96.3%.

**Read the comparison with care.** The tools used different settings. The scoring excluded two projects where cdxgen produced no output and treated later tools’ failures as zero. GitHub’s graph came from default branches. These results measure filtered package agreement. License accuracy, dependency edges and deployment contents require separate checks.

[Tool versions, filters and held-out projects](https://github.com/provasign/prism/blob/main/docs/research/sbom-cbom/README.md)

### Quantum labels

On the fourth set of 12 projects, a keyword rule selected **283 quantum-related reference rows**. A nearby match falls in the same file within one line. A matching location can still refer to a different operation.

| Run | Nearby vulnerable label or PQC rule | Share |
|---|---:|---:|
| Prism v2.12.0 | 106 | 37.5% |
| Frozen Prism candidate | 126 | 44.5% |
| Updated Prism replay | 125 | 44.2% |
| Bearer 2.1.3 with Cycode PQC rules | 73 | 25.8% |

**Why two Prism scores appear.** Prism v2.12.0 recorded cryptography near 162 rows (57.2%). Only 106 had a nearby quantum-vulnerable label. The table uses the narrower measure. One Bearer match came from a classical TLS groups rule. Restricting the results to rules titled “Quantum-vulnerable” leaves 72 matches.

**How specific were the findings?** AI reviewers judged 70 of 100 randomly sampled frozen-candidate claims fully correct, 21 partial and nine wrong. They judged 73 of 74 Bearer findings fully correct. These reviews cover different sets of claims.

**Standard API calls** are a separate question. In the same projects, Prism v2.12.0 recorded nearby findings for 394 of 483 calls (81.6%). Bearer matched 37 (7.7%) with its narrower PQC rules. Those percentages measure coverage of general cryptography.

The updated replay used saved indexes. The projects informed development, and results vary across sets. [Scoring rules, evidence and replay instructions](https://github.com/provasign/prism/blob/main/docs/research/sbom-cbom/verification.md)

## Sources

- [Fact sheet: Prism v1.9.1 benchmark](https://github.com/provasign/prism/blob/main/docs/benchmarks/prism-v1.9.1-2026-11-29.md)
- [Raw records, transcripts and tallies](https://github.com/provasign/research/tree/main/harness/results) (`bench-v191rc-change32-2026-11-29`, `bench-v191rc-issue42-2026-11-29`)
- [Change-impact completeness, engine only](https://github.com/provasign/prism/blob/main/docs/benchmarks/ENGINE.md)
- [SBOM and CBOM comparison](https://github.com/provasign/prism/blob/main/docs/research/sbom-cbom/README.md)
