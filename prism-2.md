---
title: Prism 2.0
layout: default
nav_exclude: true
description: "What changed in Prism between 1.0 and 2.0: answers across repositories, a self-hosted link server, cross-repository map and graph, and what 2.0 removes."
permalink: /prism/2.0/
repo: prism
---

# Prism 2.0

Prism 1.0 answered for one repository. Prism 2.0 answers for every repository a change can reach: the ones you have checked out, the ones you can clone, and the ones only your CI sees.

2.0 gives the same answers as 1.9.1, apart from two fixes. The version marks what was built since 1.0 and removes the compatibility paths 1.x carried.

## What's new since 1.0

### Answers across repositories

A change to a library reaches the services that use it. Link them and the same commands answer for both:

```sh
cd library
prism workspace add ../app          # a checkout, or a git URL fetched read-only at a commit
prism change-impact Client.Send     # call sites in app first, then this repository's
```

`lookup`, `read`, `search`, `change-impact`, `verify` and `test-plan` cover linked repositories. Every answer says which repositories it covered and how: resolved by the other repository's compiler (Go, Java, TypeScript), typed by the build's classpath (Kotlin), import-scoped (Python, Rust, PHP), or matched by name. A link in a cloned `prism.yaml` takes effect only after you confirm it on your machine.

### The link server

For the consumers nobody has checked out, each repository's CI uploads where it uses other repositories' symbols to a server your organization runs. Change-impact in the library then lists every readable consumer site, each pinned to its commit, and says what it could not cover.

- Self-hosted on AWS S3, Azure Blob Storage, Google Cloud Storage, an S3-compatible store in your data centre, or a local disk; any number of replicas.
- Per-token access: CI tokens upload one repository, read tokens see a team's repositories.
- TLS and mTLS, an audit log, rate limits. Only one line per use and signatures are stored.

[The link server guide]({{ '/prism/link-server/' | relative_url }})

### The map and graph cross repositories

`prism map` and the `prism graph` explorer show which packages of which repositories use each other, and how heavily. From the explorer, a linked repository's graph opens in a new tab.

### Also since 1.0

- **CLI by default.** `prism init` sets agents up to run the `prism` command in their shell; MCP remains an option.
- **`prism api-diff`** lists exported-API changes since a release and says whether the change is breaking.
- **`prism export --format scip`** writes the graph for Sourcegraph, Glean and other SCIP tools.
- **`prism doctor`** checks the machine: missing toolchains, duplicate installs, broken MCP configs.
- **More agents:** GitHub Copilot CLI and Kiro join Claude Code, Codex, Cursor, Copilot in VS Code, Gemini CLI, OpenCode and Windsurf.

## What 2.0 removes

- `search`, `lookup` and `read` take the directory only from `--dir`; every positional argument is a term, name or file.
- The MCP server exposes one tool, `prism`; `prism mcp --legacy` is gone.
- The Go module is `github.com/provasign/prism/v2`.
- `PRISM_SEARCH_SHAPE`, the `prism_savings` tool, the `mcp_surface` key, and `prism init`'s migrations of 0.x setups.

The full list, with what to change, is in [Upgrading to 2.0](https://github.com/provasign/prism#upgrading-to-20).

## Measured

Measured on v1.9.1, which 2.0 matches apart from two fixes (2.0 itself was not re-benchmarked), against Claude Code's own tools with Sonnet 5.5: change work at 0.83× task cost with every task solved, and bug fixes at parity. [Benchmarks]({{ '/benchmarks/' | relative_url }})

```sh
brew upgrade provasign/tap/prism
```
