---
title: Prism
layout: default
nav_order: 2
description: "Explore callers and tests, check a diff, and trace packages and cryptography to the code that uses them. Run Prism locally in your browser, terminal or coding agent."
permalink: /prism/
repo: prism
image: /assets/images/prism-change-impact.png
---

# Prism

Before you change a function, see which callers and tests depend on it. Prism builds a local graph you can explore in your browser or query from a coding agent.

[Install Prism](#start-in-one-command){: .btn .btn-primary } [Explore dependencies](#bills-of-materials-and-dependencies){: .btn }

{% include shot.html file="prism-change-impact.png" width="2500" height="1674" eager=true alt="Prism highlights the parser, two commands and three tests. The panel lists the edit sites by file." caption="Changing the argument parser in Prism affects both the SBOM and CBOM commands. The outer ring shows callers one step further away." %}

## Install and run
{: #start-in-one-command }

Choose your installation method. The standalone installers below pin Prism v2.14.0.

{% include install.html repo="provasign/prism" formula="provasign/tap/prism" curl="curl -fsSL https://raw.githubusercontent.com/provasign/prism/v2.14.0/install.sh | VERSION=v2.14.0 bash" ps="$env:VERSION='v2.14.0'; irm https://raw.githubusercontent.com/provasign/prism/v2.14.0/install.ps1 | iex" %}

> Indexing can run the project’s build tools. For an unfamiliar checkout, run `prism untrust .` first.

In your repository, start the explorer.

```sh
prism graph
```

1. Press **/** and search for a function. In Prism’s own repository, try `parseBOMArgs`.
2. Choose **Change impact** and turn on **Tests**. Orange rings mark the callers to inspect.
3. Choose **+1 hop** to see what else the change might affect. Open **Edit sites** for the exact lines and **Summary** for coverage limits.

Use **Re-index** after an edit. Press **Ctrl+C** in the terminal to stop the explorer.

### Connect an agent

```sh
prism init --dry-run .
prism init .
```

The first command previews changes. The second lets you select your agents, writes project instructions and configures the CLI or MCP. Reload the agent after setup.

[Supported agents and installation options](https://github.com/provasign/prism/blob/main/docs/SETUP.md) · [Graph controls](https://github.com/provasign/prism/blob/main/docs/GRAPH.md)

## Review a change in the terminal
{: #one-route-for-each-question }

In Gin, several methods share the name `Status`. A change to `ResponseWriter.Status` affects the interface, its implementation, two production calls and ten test sites. Calls to `Context.Status` belong to a different method.

Choose a command to see captured output from the Gin repository.

{% include cli-demo.html %}

Use `prism test-plan` to choose tests. After editing, run the tests and check the diff with `prism verify --base main`. [Command reference and CI examples](https://github.com/provasign/prism/blob/main/docs/WORKFLOWS.md)

## Bills of materials and dependencies

### Which services depend on this package?

A software bill of materials (SBOM) records packages, versions and their sources. In **Libraries**, select a package. Here, five services depend on `jose`. Its panel shows the version from the lockfile and the operations the code performs.

{% include shot.html file="prism-libraries.png" width="2480" height="2000" alt="Arrows connect the API gateway, accounts, billing, reports and webhooks to jose." caption="The five services share jose 6.2.19 in this TypeScript example." %}

### Which functions use RSA?

A cryptography bill of materials (CBOM) records algorithms, protocols, certificates and keys. In **Crypto**, choose the RSA signature algorithm. Three functions verify tokens with it. Open a function and choose **Change impact** to see its callers.

{% include shot.html file="prism-crypto.png" width="2480" height="2000" alt="RSA appears in verifyAccessToken, verifyInvoiceToken and verifyExportToken." caption="The three RSA sites belong to the API gateway, billing and reports." %}

### What can the installed version do?

The provider panel distinguishes the algorithms a library version offers from those found in the code. An upgrade may enable a different algorithm. Check the runtime prerequisites and review each use site before planning a migration.

{% include shot.html file="prism-uaa.png" width="2640" height="2120" alt="Prism shows the Nimbus JOSE + JWT version alongside Java use sites in Cloud Foundry UAA." caption="The same investigation in a Java project, Cloud Foundry UAA." %}

### Export and check the evidence

The **SBOM** and **CBOM** buttons download CycloneDX 1.6 JSON. You can also export both files in the terminal or print a combined summary.

```sh
prism sbom -o sbom.cdx.json
prism cbom -o cbom.cdx.json
prism sbom --crypto --format text
```

- **Check coverage.** Incomplete manifests, unavailable compilers and unclassified keys can leave gaps. Package, dependency and crypto coverage are tracked separately.
- **Investigate an advisory.** Use **Vulnerability** to look for a package and the function named by the advisory. Check the version and runtime conditions separately.
- **Check network access.** Optional resolution, OSV and deps.dev lookups may send package coordinates outside your environment.

[SBOM guide](https://github.com/provasign/prism/blob/main/docs/SBOM.md) · [CBOM guide](https://github.com/provasign/prism/blob/main/docs/CBOM.md) · [Inventory benchmarks]({{ '/benchmarks/' | relative_url }}#bills-of-materials-sbom-cbom)

## Across repositories

If a service uses a library you maintain, link the checkout before changing the library’s API.

```sh
cd library
prism workspace add ../app
prism change-impact Client.Send --format text
```

Each repository keeps its own index. Answers identify which repositories were searched and how each reference was resolved. Confirm any links from a cloned configuration on your machine.

[Link local or remote checkouts](https://github.com/provasign/prism/blob/main/docs/MULTI_REPO.md)

## Self-hosted link server
{: #link-server-the-whole-organization }

For repositories outside your checkout, consumer CI can upload signatures and one line per use to a shared server. The results identify the consumer commit and any gaps in access.

{% include shot.html file="link-server-architecture.svg" width="1200" height="640" alt="Consumer CI uploads references to a shared link server. Library maintainers query those references from Prism." caption="Your team controls storage and access to the uploaded references." %}

[Deployment, authentication and scaling]({{ '/prism/link-server/' | relative_url }}) · [Container and Helm chart](https://github.com/provasign/prism/tree/main/deploy)

## Coverage and trust
{: #designed-for-reliable-use }

The index stays on your machine. The browser runs on loopback with a per-run token. Search and read withhold common credential files by default.

Results flag stale, partial or heuristic evidence. Dynamic calls and code inside third-party packages can escape the graph. Keep the build and tests in your review process.

## Language support

Prism indexes Go, TypeScript, JavaScript, Python, Java, Rust, C, C++, C#, PHP, Swift, Kotlin, Objective-C, COBOL and JCL through [Grove]({{ '/grove/' | relative_url }}).

Run `prism doctor .` to see the resolution level and missing tools for each language. COBOL and JCL have structural coverage with no independent accuracy score.

## Measured results
{: #current-measured-result }

In one run with Claude Code and Sonnet 5.5, Prism v1.9.1 solved 32 of 32 change tasks against 31 with native tools. It solved 25 of 41 bug fixes against 26. These agent tasks predate the 2.x releases.

[Results by task and study limits]({{ '/benchmarks/' | relative_url }})

## Learn more

[GitHub repository](https://github.com/provasign/prism) · [Changes since 1.0]({{ '/prism/2.0/' | relative_url }}) · [Research records](https://github.com/provasign/research)
