---
title: Documentation
layout: default
nav_order: 1
description: "Documentation for Stele, Prism, Shale, Grove, Mason, and the public evaluation program."
permalink: /docs/
---

# Provasign documentation

Start with the question you need to answer. You can use each tool on its own.

## Start here

| I want to… | Start with |
|---|---|
| Check a request against approved requirements | [Stele]({{ '/stele/' | relative_url }}) · Claude Code preview |
| Find callers before changing a function | [Prism]({{ '/prism/' | relative_url }}) · Graph, CLI and MCP |
| Review an agent’s edits and test runs | [Shale]({{ '/shale/' | relative_url }}) · Pull request evidence |

## Work with Prism

- [Install Prism and open the graph]({{ '/prism/' | relative_url }}#start-in-one-command)
- [See terminal examples for a Go project]({{ '/prism/' | relative_url }}#one-route-for-each-question)
- [Trace a package or cryptographic operation to source]({{ '/prism/' | relative_url }}#bills-of-materials-and-dependencies)
- [Link checkouts]({{ '/prism/' | relative_url }}#across-repositories) or [run a shared link server]({{ '/prism/link-server/' | relative_url }})
- [Check changes since 1.0]({{ '/prism/2.0/' | relative_url }})

## Build and evaluate tools

[Grove]({{ '/grove/' | relative_url }}) is the code graph inside Prism. [Mason]({{ '/mason/' | relative_url }}) is the reference coding agent.

Use the [benchmarks]({{ '/benchmarks/' | relative_url }}) to compare task outcomes and inspect the limits of each study. The [research repository](https://github.com/provasign/research) contains tasks, run records and transcripts.

## Source repositories

- [provasign/stele](https://github.com/provasign/stele)
- [provasign/prism](https://github.com/provasign/prism)
- [provasign/grove](https://github.com/provasign/grove)
- [provasign/research](https://github.com/provasign/research)
- [provasign/shale](https://github.com/provasign/shale)
- [provasign/mason](https://github.com/provasign/mason)

## Local preview

```sh
bundle install
bundle exec jekyll serve
```

This site is built from [provasign.github.io](https://github.com/provasign/provasign.github.io). GitHub Pages publishes changes from `main`.
