---
title: Benchmarks
layout: default
nav_order: 6
description: "Prism v1.9.1 vs native Claude Code on change work and bug fixes, Grove engine accuracy, and Prism's SBOM and CBOM against cdxgen, OSV-Scanner, Trivy, Syft, GitHub, Microsoft sbom-tool, CBOMkit, CodeQL, qelens and Bearer."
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

`prism sbom` and `prism cbom` (v2.5.0) against cdxgen 13.2.0, OSV-Scanner 2.7.1, Trivy 0.77.0, Syft 1.57.2, GitHub's dependency graph, Microsoft sbom-tool 4.1.13, and for cryptography CBOMkit, CodeQL and qelens. Every difference between Prism, Syft, Trivy and cdxgen was traced to a lockfile line, a resolver's output or a source line, and judged.

**Packages**, on the projects' own lockfiles in 43 public repositories (16,701 packages), every tool with its defaults:

| Tool | Recall | Precision |
|---|---:|---:|
| Prism | 97.9% | 99.5% |
| cdxgen | **98.1%** | 98.9% |
| OSV-Scanner | 95.7% | 98.4% |
| Trivy | 95.1% | **99.6%** |
| Syft | 94.6% | 91.0% |
| GitHub dependency graph | 88.5% | 92.1% |
| Microsoft sbom-tool | 59.5% | 98.6% |

Prism is the only tool in the top two on both. cdxgen's lead is one repository, where it runs `dotnet restore` by itself. With the package manager allowed (`prism sbom --resolve`, opt-in), Prism finds 99.8% (16,662 packages against cdxgen's 16,381); its precision is 96.3%, or 99.7% leaving out the packages it labels `resolved`, versions a package manager chooses today that no lockfile can hold. Go, JavaScript/TypeScript, Python, Rust, PHP and Swift are at 100% recall with defaults. C# is 56% with defaults (projects without `packages.lock.json` give declared versions only) and 99.7% with `--resolve`; Java/Kotlin is 90%, and 100% with `--resolve` and the JDK the project builds with. GitHub's figures describe each repository's default branch today, not the commit scored. Socket.dev was not run: its SBOM is built on its servers from uploaded lockfiles.

**Held out.** On 13 repositories used in no earlier work, Prism listed 3,482 of 3,482 locked packages (cdxgen 3,482, Trivy 3,450, Syft 3,415). Every document is valid under the CycloneDX 1.6 schema, and Trivy reading Prism's SBOM finds the vulnerabilities Trivy finds scanning the repository.

**Fixture lockfiles.** Prism leaves lockfiles under test-fixture directories out and names them; counting them, its recall is 81.2% against 69–98% for the others. `--fixtures` reads them.

**Without a lockfile.** On 41 small projects we built, one per ecosystem and state (lockfile, installed tree only, build file only), compared with each package manager's own answer: Prism lists every package in 27 and calls none complete with packages missing. In 13 of the others it lists the packages the build file names and says the rest is not known. With `--resolve` it lists every package in 35. A lockfile that is stale, cut short or does not parse, and a package manager Prism does not read, make the SBOM incomplete, and the file is named.

**Speed.** A repository without Java or Kotlin gets its SBOM from the build files, with no index. A first SBOM of webpack (111,000 files) takes 6 s; Syft 12 s, Trivy 56 s, cdxgen 14 min 12 s.

**Licenses.** Offline, Prism names a license for 53.7% of packages, from metadata already on the machine (the other tools 22–25%); with `--fetch-licenses`, 98.2%. Of 91 licensed packages drawn at random, 87 were exact SPDX ids, 4 the right license under a non-SPDX name, none wrong.

**Cryptography.** Five tools: Prism, CodeQL 2.27.6 (its crypto inventory queries), CBOMkit, qelens `cbom` 0.1.2 and cdxgen `--include-crypto`. Reviewers read the source of 18 held-out repositories in Go, Java, Python and JavaScript/TypeScript and listed 759 calls into standard crypto APIs.

| set | standard-API sites | Prism v2.8.0, all recorded sites | Prism, CBOM assets | CodeQL | CBOMkit | qelens | cdxgen |
|---|---|---|---|---|---|---|---|
| 6 repositories, 2026-12-11 | 290 | 82.4% | 68.3% | 9.0% | 1.0% | 9.0% | 0% |
| 12 repositories, 2026-12-13 | 469 | 87.6% | 65.9% | 18.1% | 7.2% | 4.9% | 0% |
| both | 759 | **85.6%** | **66.8%** | 14.6% | 4.9% | 6.5% | 0% |
| Java and Python only | 306 | 83.0% | 55.6% | 36.3% | 12.1% | 7.8% | 0% |

CodeQL's crypto inventory reads Java and Python only, CBOMkit Java, Python and C#; the last row is the repositories in those languages. The 12-repository set was built and run on v2.6.0 (69.5%, 48.0% as assets); it showed gaps in JavaScript crypto reached through helper objects and in methods on crypto objects, fixed in v2.7, and was rerun unchanged.

Precision: claims drawn at random from each tool's output were judged against the source by AI reviewers not told which tool made them. Over three rounds (400 claims, the last on v2.8.0), Prism was fully correct (right algorithm and parameters) on 74.2%, and correct or under-specified (right algorithm, a parameter missing) on 93.8%. CodeQL 41.7% and 78.3%, CBOMkit 28.3% and 65.0%, qelens 6.7% and 10.0% (60 claims each). cdxgen ties no finding to a line of code.

**Post-quantum (v2.8.0).** `prism cbom` labels each asymmetric algorithm and key file quantum-vulnerable (as NIST IR 8547 classes RSA, DSA, DH, ECDH, ECDSA and EdDSA), post-quantum (FIPS 203, 204, 205, SP 800-208) or hybrid, with its role: key establishment, encryption, signature, or key. On the 18 repositories every asymmetric asset and key file was labelled. sshj has 458 quantum-vulnerable sites (257 outside tests) and ML-KEM-768 and ML-DSA; caddy has 89 (48 outside tests) and the hybrid X25519MLKEM768. Nothing is called quantum-safe: whether a use matters depends on what it protects and for how long.

**Quantum-vulnerable code, compared with Bearer.** Bearer 2.1.3 with Cycode's pqc-rules finds RSA, DSA, DH, ECDH, ECDSA and EdDSA in code. On 12 repositories picked by a fixed rule and reviewed before any tool was run on them (two AI reviewers per repository, disagreements adjudicated; 2026-12-17), Prism v2.12.0 lists and labels quantum-vulnerable 37.5% of the 283 quantum-vulnerable sites (106) and Bearer finds 25.8% (73). Counting any cryptography Prism lists at those lines, it is 57.2%. Of the 483 standard crypto API calls, Prism lists 81.6% and Bearer 7.7%. Bearer reports far fewer sites and is more exact: in a blind sample, 73 of its 74 findings were fully correct. For the code after v2.12.0, frozen before the set was picked, 70 of 100 claims drawn at random were fully correct, 21 right but less specific than the code, and 9 wrong; it labelled 44.5% of the quantum-vulnerable sites (126). On an earlier set of 12, chosen the same way after v2.9.0, Prism labelled 21.8% of the quantum-vulnerable sites (69 of 317; 32.5% counting any cryptography listed there) and Bearer found 19.6%; Prism listed 61.8% of the standard calls (Bearer 5.5%), with 82% of its sampled claims fully correct (Bearer 80%). Recall on quantum-vulnerable sites differs widely between sets, so read each as a measurement of its repositories.

Limits: one machine, one run per tool, repositories chosen by us. The [report](https://github.com/provasign/prism/blob/main/docs/research/sbom-cbom/README.md) has every tool's misses, the per-ecosystem figures and Prism's known gaps.

## Sources

- [Fact sheet: Prism v1.9.1 benchmark](https://github.com/provasign/prism/blob/main/docs/benchmarks/prism-v1.9.1-2026-11-29.md)
- [Raw records, transcripts and tallies](https://github.com/provasign/research/tree/main/harness/results) (`bench-v191rc-change32-2026-11-29`, `bench-v191rc-issue42-2026-11-29`)
- [Change-impact completeness, engine only](https://github.com/provasign/prism/blob/main/docs/benchmarks/ENGINE.md)
- [SBOM and CBOM comparison](https://github.com/provasign/prism/blob/main/docs/research/sbom-cbom/README.md)
