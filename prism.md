---
title: Prism
layout: default
nav_order: 2
description: "Semantic change intelligence for coding agents: change impact, edit-ready context, diff verification, and CycloneDX SBOM and CBOM. Answers questions; never edits code."
permalink: /prism/
repo: prism
---

# Prism

Prism gives coding agents semantic change intelligence before they edit. It combines repository text search with a typed code graph and returns task-shaped answers: the complete method family, resolved callers, edit-ready source, and every known site a diff missed.

Prism answers questions. It never edits code; the agent makes every change.

**Prism 2.0** answers across every repository a change can reach. [What's new since 1.0]({{ '/prism/2.0/' | relative_url }})

It runs locally as one binary and embeds [Grove]({{ '/grove/' | relative_url }}). Agents reach it one of two ways: as an MCP server, or through the `prism` command in their shell (`prism init --interface cli`).

## Start in one command

```sh
brew install provasign/tap/prism
cd your-repo
prism init .
```

You can also use the installer:

```sh
# Pinned to the current release; verifies the checksum and, with cosign or gh, the provenance
curl -fsSL https://raw.githubusercontent.com/provasign/prism/v2.13.0/install.sh | VERSION=v2.13.0 bash
```

On Windows (PowerShell):

```powershell
$env:VERSION="v2.13.0"; irm https://raw.githubusercontent.com/provasign/prism/v2.13.0/install.ps1 | iex
```

`prism init --dry-run .` shows the diff of every file it would write, and `prism uninstall .` later removes exactly what init added.

`prism init` writes `prism.yaml` and agent instructions for the agents you pick: Claude Code, Codex, Cursor, Copilot (VS Code), GitHub Copilot CLI, Gemini CLI, OpenCode, Kiro, and Windsurf. It asks which interface to use. CLI (the default) registers no server; agents run `prism` in their shell. MCP registers a project-local server. To choose without a prompt:

```sh
prism init --harness claude,codex --interface cli .
```

Indexing happens automatically on first use and updates incrementally.

## One route for each question

| Question | Route |
|---|---|
| Where is this name or text? | `prism search` |
| What source does this task need? | `prism query` |
| What must change with this method? | `prism change-impact` |
| What does my diff reach? | `prism change-impact --diff` |
| Who uses this type or field, and how? | `prism references --kind` |
| What reaches this, and through what path? | `prism callers`, `prism path` |
| Which tests should run first? | `prism test-plan` |
| What are the exact rename edits? | `prism rename-plan` |
| Which types lack a new interface member? | `prism missing-implementations` |
| Did this diff miss a required site? | `prism verify` |
| Did this diff cross a forbidden boundary? | `prism arch` |
| Did the exported API break since a release? | `prism api-diff --base v1.8.0` |
| Can another tool read the graph? | `prism export --format scip` |
| Why is this package in the build? | `prism deps --why` |
| Does our code call this method from a vulnerable dependency? | `prism deps --symbol`, then `prism callers` |
| Which packages ship, at what version and license? | `prism sbom` |
| What cryptography does the code use, and where? | `prism cbom` |

```sh
prism search QueryData --scope text --exhaustive --files-only
prism change-impact 'QueryDataHandler.QueryData' --format text
prism verify --base main --format text
```

Exhaustive search returns a compact inventory of exact files and enclosing symbols. `change-impact` returns the declaration, override and implementation family, sibling contracts, and resolved callers. `verify` turns that semantic set into a diff completeness gate.

## Current measured result

Prism v1.9.1 against native Claude Code (2026-11-29; Sonnet 5.5, CLI interface, one run per cell). No 2.x release was re-benchmarked; 2.0 changed two answers, and 2.1 and 2.2 added commands and a newer engine:

| | Native | Prism | Prism / native |
|---|---:|---:|---:|
| Change work, 32 tasks: solved | 31 / 32 | 32 / 32 | |
| Change work: task cost | $0.0924 | $0.0768 | 0.83× |
| Change work: tool calls | 9.5 | 6.8 | 0.72× |
| Bug fixes, 41 issues: solved | 26 / 41 | 25 / 41 | |
| Bug fixes: task cost | $0.0772 | $0.0747 | 0.97× |

Bug fixes are at parity; the one solve difference was ruled a task-level miss. Startup cost per session is 1.03× native.

[See the full tables, setup, and limits.]({{ '/benchmarks/' | relative_url }})

## Designed for reliable use

- **Deterministic graph operations.** The engine solves traversal and returns the same result for the same repository state.
- **Explicit completeness.** Results state when evidence is closed, project-local, heuristic, stale, or unsupported.
- **Edit-ready delivery.** `prism query` returns line-numbered source around named anchors instead of another list of pointers.
- **Session deduplication.** Re-reading an unchanged file through MCP returns a short pointer instead of the content.
- **Local operation.** Code and indexes stay in the working environment; the default MCP transport is stdio.
- **CI gates.** `prism ci` fails a pull request on a missed site or a new architecture violation, with annotations; `prism verify` and `prism arch` exit nonzero when their checks fail.
- **Safe by default.** For a repository you mark untrusted (`prism untrust`), Prism never runs its build tools. Search and read withhold `.env`, key and credential files unless asked.

## Across repositories

A change in a library reaches the services that use it. Link those repositories and the same commands answer for them:

```sh
cd library
prism workspace add ../app        # or a git URL, fetched read-only at a commit
prism change-impact Client.Send   # the call sites in app first, then this repository's
```

Each repository keeps its own index; links are followed when a question is asked. `lookup`, `read`, `search`, `change-impact`, `verify` and `test-plan` cover linked repositories, and every answer says which ones it covered and how strongly: resolved by the other repository's compiler for Go, Java and TypeScript, typed by the build's classpath for Kotlin, import-scoped for Python, Rust and PHP, or name-matched (C# is name-matched only). A link committed in a cloned repository takes effect only after you confirm it on your machine. [The multi-repository guide](https://github.com/provasign/prism/blob/main/docs/MULTI_REPO.md).

## Link server: the whole organization

For the services nobody has checked out, each consumer's CI uploads where it uses other repositories' symbols to a link server your organization runs. `change-impact`, `verify`, `test-plan` and `lookup` in the library then list every readable consumer site, each pinned to its commit, and say what they could not cover.

![Prism link server architecture](/assets/images/link-server-architecture.svg)

- **Storage:** AWS S3, Azure Blob Storage, Google Cloud Storage, S3-compatible stores in your data centre (MinIO, Ceph, …), or a local disk. Any number of replicas on shared storage.
- **Access:** per-token rights. CI tokens upload one repository, and read tokens see a team's repositories. Expiry and instant revocation.
- **Security:** TLS and mTLS, an audit log of every request, and rate limits. Only one line per use and signatures are stored.
- **Operations:** a container image and Helm chart, Prometheus metrics, retention, integrity check, backup and restore.
- **Scale:** p99 under 25 ms at 1,000 repositories and about a million references.

[The link server guide](/prism/link-server/) covers architecture, deployment on every platform, credentials, CI setup, the HTTP API, sizing and what was tested.

## Bills of materials and dependencies

Prism writes a CycloneDX 1.6 software bill of materials and a cryptography bill of materials from the same index its other answers use:

```sh
prism sbom -o sbom.cdx.json     # packages, versions, licenses, and which depends on which
prism cbom -o cbom.cdx.json     # algorithms, protocols, certificates and keys, with every site
prism deps --why golang.org/x/sys
```

- **SBOM.** The packages each build unit resolves, from its own build files: Go modules, npm, pnpm and yarn locks, the Java classpath, Cargo, Composer, NuGet and Python locks, and Swift, CocoaPods, Carthage, Conan and vcpkg files. Each package has a package URL, its version and how the version is known: `locked` by a lockfile, `observed` in an installed tree (`node_modules`, Composer's `vendor`, a `.venv`, SwiftPM's `.build`) when no lockfile pins the unit, or only named by a build file, with the versions it asks for. Only a locked list is called complete, and not when the lockfile does not match its build file, is damaged, or sits beside a package manager Prism does not read. The dependency graph is checked edge for edge against `npm ls`, `cargo metadata`, `go mod graph`, `mvn dependency:tree` and the other ecosystems' own trees.
- **Licenses** come from package metadata already on the machine. Nothing uses the network unless you pass `--fetch-licenses`, which asks deps.dev for public packages only.
- **Two more lookups, off unless you ask.** `prism sbom --vulnerabilities` looks each package version up at [OSV](https://osv.dev) and writes CycloneDX `vulnerabilities` with the fixed versions. Packages built from a directory, from a private npm registry, covered by `GOPRIVATE` or without a version are never sent. `prism sbom --resolve` asks the package manager, for a build file with no lockfile and nothing installed, which versions it would install now. It runs in a temporary copy of the build files with install scripts off, the repository is not written to, and the packages are marked `resolved` with the date.
- **CBOM.** Every algorithm, protocol, certificate and key the repository's own Go, Java, JavaScript/TypeScript and Python code names, with each call site as evidence. Go, Java and TypeScript sites are resolved by the compiler, and an algorithm passed as an argument is followed back to its constant. Key, certificate, keystore and TLS configuration files are read too; a key's value is never written. JavaScript and TypeScript call sites are resolved by the TypeScript compiler (the project's own, or a TypeScript 5 on the machine); without one, Node crypto and WebCrypto calls are read by name and the CBOM says what to install. A TLS cipher suite, named in code or in a server or OpenSSL configuration, is listed with its key exchange, authentication, cipher and hash, and a weak suite is flagged. Each asymmetric algorithm and key file is labelled quantum-vulnerable (NIST IR 8547), post-quantum (FIPS 203, 204, 205) or hybrid, with its role (key establishment, encryption, signature); `prism cbom --format text` counts the quantum-vulnerable sites by role, and nothing is called quantum-safe. Algorithms named through JWT and JOSE libraries (golang-jwt, go-jose, java-jwt, jjwt, Nimbus, PyJWT, python-jose, jsonwebtoken, jose; the post-quantum ML-DSA JOSE names included) and through jsencrypt, node-rsa, elliptic, tweetnacl and node-forge are listed too, and each site says the function it performs. Each site is tied to the runtime or package that does it, at the version the build states (Go's `go.mod`, the Java release, Node's `engines`, the SBOM for a library), with the version from which that provider offers post-quantum algorithms: Go 1.24 for ML-KEM, JDK 24, Node.js 24.7, OpenSSL 3.5, Bouncy Castle 1.79, pyca `cryptography` 48. `prism sbom --crypto` shows the same link from the SBOM side: each package the code's cryptography goes through is marked with its crypto sites, how many are quantum-vulnerable, and what its version offers. Other cryptography inside a third-party library is not followed, and an OpenSSL cipher-string keyword such as `HIGH` is not expanded into suites.
- **From an advisory to the code.** Prism keeps no vulnerability database of its own. Given a package and symbol from an advisory it answers whether the build has it and why (`prism deps --why`), every site that calls it with the version in use (`prism deps --symbol`), and what reaches those sites (`prism callers`, `prism path`). With a link server, `--server .` asks the same across every uploaded repository in the organization. The walk follows calls through interfaces and base methods, functions passed or stored as values, and cobra-style command variables. On 12 Go repositories checked against govulncheck, 64 of 102 direct findings were a Prism site exactly; the rest reach the vulnerable code by dispatch inside the dependency, which Prism does not read.
- **Other dependency questions.** Which symbols the code uses from one package (`prism deps <package> --sites`), direct dependencies nothing uses (`--unused`), and standard-library calls that are capabilities, such as process execution, deserialization, SQL and weak crypto (`--capabilities`).
- **Stated limits.** A document says when it is incomplete: a language present but not covered, a version not pinned, a build file no lockfile pins, or a lockfile that does not match its build file. Prism covers source repositories in the languages it indexes. It does not scan container images or OS packages.
- **In the explorer.** `prism graph` shows the dependency tree and why each library is in the build, each library's SBOM entry (license, version, package URL) next to the code that uses it, and the cryptography by asset with weak ones marked. Every library or crypto site opens in the code graph, where you follow its callers and callees, or in its change impact. The **SBOM** and **CBOM** buttons download both documents. Under "With your permission", two buttons check the libraries for known vulnerabilities at OSV and resolve the packages no lockfile pins; nothing is sent or run until one is pressed.
- **From an advisory to your code.** The **Vulnerability** view takes a library and, optionally, a function of it, as an advisory names them. It draws the code that calls it, what reaches that code, and which linked repositories call it too. It answers from the code graph; it has no vulnerability database of its own.
- **What needs the index.** The package list does not: a first `prism sbom` reads the build files and takes seconds. Which of your code uses a package does: `prism deps <package> --sites`, the Vulnerability view, callers and change impact read the code index, and build it on first use. An index run reports its step, the files or symbols done and the time spent, on the command line and in the explorer, which opens at once and shows the progress until the graph is ready.

[How they compare with cdxgen, OSV-Scanner, Trivy, Syft and others]({{ '/benchmarks/' | relative_url }}#bills-of-materials-sbom-cbom). The [README](https://github.com/provasign/prism#bills-of-materials) covers every file read and every field written.

## Language support

Prism indexes Go, TypeScript/TSX, JavaScript/JSX, Python, Java, Rust, C/C++, C#, PHP, Swift, Kotlin, Objective-C, COBOL, and JCL through the embedded Grove engine. Semantic depth depends on the language and on the native toolchain available in the repository. COBOL and JCL have a regression-tested graph; their accuracy is not yet independently scored. `prism doctor .` reports the full per-language resolution tier and limitations breakdown.

## Learn more

- [GitHub repository](https://github.com/provasign/prism)
- [Reproducible research](https://github.com/provasign/research)
- [Grove engine]({{ '/grove/' | relative_url }})
- [Benchmarks]({{ '/benchmarks/' | relative_url }})
