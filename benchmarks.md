---
title: Benchmarks
layout: default
nav_order: 6
description: "Prism v1.9.1 vs native Claude Code on change work and bug fixes, Grove engine accuracy, and Prism's SBOM and CBOM against Syft, Trivy, cdxgen and CBOMkit."
permalink: /benchmarks/
---

# Prism benchmarks

Prism v1.9.1 (Grove v0.66.0, Astkit v0.16.11), measured 2026-11-29. Prism 2.0 gives the same answers as v1.9.1 apart from two fixes; 2.1 to 2.5 added commands and reachability fixes and moved to Grove v0.71.0. No 2.x release was re-benchmarked on these tasks.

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

## Bills of materials (SBOM, CBOM)

`prism sbom` and `prism cbom` against Syft 1.57.2, Trivy 0.77.0, cdxgen 13.2.0 and CBOMkit, measured 2026-12-09 and re-checked independently on v2.3.0 on 2026-12-10. Every difference between tools was traced to a lockfile line, a resolver's output or a source line, and judged.

**Packages**, on the projects' own lockfiles in the 43 repositories where all four tools wrote an SBOM:

| Tool | Recall | Precision |
|---|---:|---:|
| Prism | 97.9% | **99.9%** |
| cdxgen | **98.1%** | 98.9% |
| Trivy | 95.1% | 99.6% |
| Syft | 94.6% | 91.0% |

Go, JavaScript/TypeScript, Python, Rust, PHP and Swift are at 100% recall and precision for Prism. Java/Kotlin (90.3% recall) and C# (56.1%; projects without `packages.lock.json` give declared versions only) are lower. Counting lockfiles under test-fixture, example and test-data directories too, its recall is 81.2% against 95.7–98.3% for the others: Prism skips test-fixture trees on purpose and names them. Syft's 91.0% comes from Maven transitive resolution, which we turned on; without the seven Java repositories its precision is 99.8%.

**With the opt-in flags (v2.5.0).** The lower figures have causes Prism removes when asked. With `--resolve --fixtures`, on the same 43 repositories, recall is 100.0% (16,698 of 16,701 packages): C# 99.9%, Java/Kotlin 100%, and 99.5% counting fixture lockfiles. Precision against the lockfile reference is 96.7%. Of the 561 packages outside the reference, 499 are versions a package manager chose now for a project without a lockfile; the reference cannot hold them and Prism marks them `resolved`. Leaving them out, precision is 99.6%. With no flags v2.5.0 gives 97.9% / 99.5% and starts no package manager (the table's 99.9% is v2.3.0; since v2.4.0 Prism also lists the packages a build file names with no lockfile behind it, which the reference does not hold). Licenses are named for 53.7% of packages offline and 98.2% with `--fetch-licenses`. A first SBOM of webpack takes 6 s, because no index is built for it (v2.4.1: 4 min 19 s); Syft 12 s, Trivy 56 s, cdxgen 14 min 12 s. [What was behind each figure](https://github.com/provasign/prism/blob/main/docs/research/sbom-cbom-comparison-2026-12-09/followup-2026-12-11.md).

**Without a lockfile.** On 41 small projects we built, one per ecosystem and state (lockfile, installed tree only, build file only), compared with each package manager's own answer: v2.4.0 lists every package in 27 and calls none complete with packages missing (v2.3.1: 16 and 6). In 13 of the others it lists the packages the build file names and says the rest is not known. With `--resolve` it lists every package in 35; the packages a package manager chose now are marked as such and the SBOM stays incomplete. v2.4.1 lists every package in 28, and in 36 with `--resolve`. Outside this matrix, v2.4.0 did call an SBOM complete with packages missing in four cases the held-out check found: a package added to the build file and not to the lockfile, a lockfile cut short, a `go.mod` that does not parse, and a package manager Prism does not read beside one it does. v2.4.1 marks each incomplete and names the file. Still not checked: a version range changed in `Cargo.toml`, `composer.json` or `pyproject.toml` while the package stays in the lockfile.

**Held out.** The released v2.4.0 on 13 further repositories, used for neither the comparison nor the fixes (Go, Cargo, pnpm, Yarn, Composer, uv, Maven, Gradle, SwiftPM, NuGet). On the nine with a lockfile, 3,482 packages:

| Tool | Found | Missed | Extra |
|---|---:|---:|---:|
| Prism | **3,482** | **0** | 8 |
| cdxgen | **3,482** | **0** | **0** |
| Trivy | 3,450 | 32 | 5 |
| Syft | 3,415 | 67 | 421 |

Prism's 8 extras are 2 Carthage pins the reference does not read and 6 packages pinned by one repository's test cases. For the Gradle project with no lockfile Prism listed 13 packages from the classpath; the other three listed none. All 22 documents validate against CycloneDX 1.6, and Trivy reading Prism's SBOM finds every vulnerability it finds on the repository. For cryptography, a blind sample of 119 sites had none wrong (111 fully correct), and Prism had 82% of the calls into standard cryptography APIs that an independent reviewer listed (239 of 290) and 55 of 61 algorithm families. It does not break a TLS cipher suite into its algorithms or follow cryptography into third-party libraries. On the same repositories CBOMkit reported no assets for the Java project and 8 sites for the Python one; cdxgen lists algorithm names without sites. [Held-out report](https://github.com/provasign/prism/blob/main/docs/research/sbom-cbom-comparison-2026-12-09/heldout-2026-12-11.md).

**Licenses.** On 154 packages where the tools disagreed, checked against deps.dev, Packagist and published POMs: when Prism gave a license it was never wrong (94% an exact SPDX id). In the re-check, 91 licensed packages drawn at random were 87 exact, 4 the right license under a non-SPDX name, none wrong. Prism named a license for 50% of all packages (Composer 100%, Maven 99%, Cargo 74%, Go 71%, npm 48%; Python, C# and Swift none), against 22–25% for the other tools. Coverage depends on what is cached on the machine.

**Cryptography.** Seeded random samples of sites were checked against the source by separate AI agents that had no part in the fixes and were not told which tool made each claim. Prism: 93.0% not wrong (95% CI 86–97%) on one held-out sample of 100 sites, 91.0% (84–95%) on a second drawn after further fixes, and 92.8% (88–96%) on a third of 180 sites drawn from v2.3.0 by the re-check. "Not wrong" counts a correct claim and a correct but under-specified one; fully correct was 82%, 66% and 70%. CBOMkit: 73.4% not wrong on its 109 located findings. CBOMkit found no valid site that Prism missed. The two figures are not like for like: different judges, all of CBOMkit's findings against a sample of Prism's, and the CBOMkit action scans Java, Python and C# only.

Limits: one machine, one run per tool, repositories chosen by us. The first measurement used a pre-release of v2.1.0 with the comparison's fixes in. The re-check on v2.3.0 gave the same package figures and found nine bugs, fixed in v2.3.1; the package figures are the same after the fixes. v2.4.0 finds and misses the same packages. It also lists 57 packages that the `package.json` files of one repository's samples pin exactly and no lockfile covers; the reference set, built from lockfiles, does not hold them, and counting them as wrong would put precision at 99.5%. The [report](https://github.com/provasign/prism/blob/main/docs/research/sbom-cbom-comparison-2026-12-09/recheck-2026-12-10.md) lists what the figures do not show.

## Sources

- [Fact sheet: Prism v1.9.1 benchmark](https://github.com/provasign/prism/blob/main/docs/benchmarks/prism-v1.9.1-2026-11-29.md)
- [Raw records, transcripts and tallies](https://github.com/provasign/research/tree/main/harness/results) (`bench-v191rc-change32-2026-11-29`, `bench-v191rc-issue42-2026-11-29`)
- [Change-impact completeness, engine only](https://github.com/provasign/prism/blob/main/docs/benchmarks/ENGINE.md)
- [SBOM and CBOM comparison with Syft, Trivy, cdxgen and CBOMkit](https://github.com/provasign/prism/blob/main/docs/research/sbom-cbom-comparison-2026-12-09/README.md) and [by language](https://github.com/provasign/prism/blob/main/docs/research/sbom-cbom-comparison-2026-12-09/by-language.md)
