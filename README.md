# Jeradin — Biomedical Intelligence for Research Teams

**Discover biomedical evidence, read source-backed research, and bring that evidence into Jira and Confluence.**

[Visit Jeradin](https://jeradin.com) · [Search Explorer](https://jeradin.com/app) · [Pathogen Mapping](https://jeradin.com/pathogen) · [Datasets](https://jeradin.com/datasets) · [Research Assistant](https://jeradin.com/assistant)

Jeradin is a health-research intelligence platform and an Atlassian Forge application. It helps researchers, life-science teams, and healthcare product teams find public biomedical literature, inspect the evidence behind a claim, and organize research alongside their work.

The Atlassian application includes a **Jira Evidence Intelligence panel**, a **Confluence Research Dossier macro**, and a **Jeradin Research Agent for Rovo**. This repository contains the actual module declarations, user interfaces, resolvers, retrieval action, and tests—not just an integration proposal.

> **Research support, not clinical decision-making.** Jeradin does not diagnose, prescribe, provide telemedicine, simulate live surgery, or establish that a treatment works. Source citations and quote checks support traceability; they are not independent scientific validation.

## Contents

- [The problem](#the-problem)
- [Our solution](#our-solution)
- [What the platform does](#what-the-platform-does)
- [Atlassian integrations](#atlassian-integrations)
- [Integration evidence for judges](#integration-evidence-for-judges)
- [How the Forge application works](#how-the-forge-application-works)
- [Judge walkthrough](#judge-walkthrough)
- [Evidence, safety, and data rights](#evidence-safety-and-data-rights)
- [Current status and limitations](#current-status-and-limitations)
- [Repository and development](#repository-and-development)

## The problem

Biomedical teams often manage research tasks in Jira and document findings in Confluence, while the supporting literature lives elsewhere. A single question can require separate searches, many browser tabs, manual citation collection, and repeated reading of the same papers.

This creates several problems:

- **Evidence is disconnected from work.** A Jira issue or research page may describe a scientific question without showing the papers behind it.
- **References alone are not enough.** Teams need to inspect the relevant passage and its surrounding abstract, not just a list of links.
- **Claims can lose context.** An extracted sentence may be mistaken for a clinical conclusion or applied to the wrong type of research.
- **Research is repeatedly processed.** Reopening the same publication should not require regenerating the same successful analysis.
- **Machine-readable records need provenance.** Useful exports need source identifiers, supporting passages, reuse terms, and review status—not unsupported labels.

## Our solution

Jeradin combines literature discovery, source-backed publication analysis, educational anatomy, and structured evidence records. Its Atlassian application places a focused evidence workflow directly inside the tools teams already use.

| Team need | Jeradin response |
| --- | --- |
| Understand the research behind a task | Search from the Jira issue summary or refine the topic inside the issue panel |
| Read more than a reference | See a quoted key finding and expand the full retrieved abstract |
| Document a research question | Insert a Confluence macro and build an in-page research dossier |
| Ask a conversational evidence question | Use the Rovo agent's read-only research action, where Rovo is available |
| Inspect a publication in depth | Follow **Analyze in Jeradin** to the publication reader, subject to source eligibility |
| Reuse structured evidence | Save publication references and export eligible, quote-checked JSONL or CSV records |

## What the platform does

### Search Explorer

[Search Explorer](https://jeradin.com/app) supports biomedical literature discovery and access to publication pages. Public research sources and cached evidence records provide the discovery layer; permitted complete articles provide the reading layer.

### Pathogen Mapping

[Pathogen Mapping](https://jeradin.com/pathogen) provides a separate pathogen-focused discovery experience. Its publication links open the body-anatomy view rather than mixing pathogen navigation with the general research overview.

### Publication reader and Jeradin Evidence Engine

The publication reader organizes available material into:

- **Overview:** source-backed research analysis and original article content where permitted.
- **Body anatomy:** educational anatomical highlights tied to supported organ mentions.
- **Cases:** publication-grounded cases, with matched WHO Disease Outbreak News presented separately.
- **Molecular lab, Biotech, and Drug development:** structured research sections derived from supported source passages.
- **AI training data:** candidate structured records only when the publication passes the implemented suitability checks.
- **Publication details and reporting:** references, source metadata, reuse information, and report output where available.

The **Jeradin Evidence Engine** checks structured analysis items against quoted source passages and drops unsupported items. Successful publication analyses are cached by evidence identifier so later reads can reuse them; failed analyses are not cached.

These sections are research interpretation and educational presentation, not laboratory experiments, validated molecular simulations, or clinical findings.

### Datasets and saved-paper basket

The dataset workflow includes **Add to Dataset**, account-owned saved publication references, and combined **JSONL/CSV export**. Export uses canonical source content and existing cached analyses; it does not generate a fresh analysis during download.

Eligible records include:

| Field | Purpose |
| --- | --- |
| `task` | The structured research category |
| `fields` | Extracted category-specific values |
| `quote` | The literal supporting source quotation |
| `block` | The source block index |
| `evidence_passage` | The surrounding source passage |
| `provenance` | Publication ID, title, authors, DOI, source URL, dates, reuse terms, schema version, and review status |

Exports require complete source content, supported reuse terms, a suitable cached analysis, and successful quote validation. Ineligible or unavailable papers are reported as skipped rather than silently converted into records. Records remain **unreviewed**, with **training rights unassessed**; they are not automatically ready for commercial model training.

### Research Assistant

[The research assistant](https://jeradin.com/assistant) retrieves open-access Europe PMC abstracts before answering and uses numbered references to those retrieved sources. Its chats are temporary; persistent account-saved conversations are not currently part of this flow.

## Atlassian integrations

### 1. Jira — Evidence Intelligence panel

**Where it appears:** inside a Jira issue as the **Jeradin Evidence Intelligence** panel.

**What it is for:** bringing relevant biomedical evidence into a research task without requiring the team to begin a separate literature search elsewhere.

**How it works:**

1. A Forge resolver reads the current issue's **summary** through the Jira REST API.
2. Jeradin cleans the topic, removing issue identifiers and bracketed alternatives and correcting a limited set of common spelling errors.
3. The shared retrieval service searches open-access Europe PMC literature.
4. The panel displays a **Jeradin Evidence Brief**, numbered paper cards, publication metadata, and quoted findings.
5. Users can enter a different topic in the panel's search box without renaming the issue.
6. **Read full abstract** expands the retrieved abstract in Jira; **Analyze in Jeradin** and **Original source** open separate reading destinations.

The initial issue-based search returns up to **six papers**; a manually entered search returns up to **eight**. The brief includes paper count, year range, total citation counts, and up to three quoted findings. It is a **deterministic evidence brief**, not a generated full-paper synthesis or a quality score.

**Implementation:** [Jira interface](atlassian-forge/src/frontend/index.jsx) · [Issue-summary resolver](atlassian-forge/src/resolvers/index.js)

### 2. Confluence — Research Dossier macro

**Where it appears:** inside a Confluence page through the **Jeradin Research Dossier** macro, selectable from the editor's `/jeradin` menu.

**What it is for:** collecting a readable, cited evidence dossier alongside research notes, planning documents, or team documentation.

**How it works:**

1. Insert the macro in a Confluence page.
2. Enter a biomedical topic and select **Build dossier**.
3. Jeradin retrieves up to **eight open-access papers**.
4. The macro shows the Evidence Brief and paper cards within the page.
5. Expand each full retrieved abstract in place, or open the Jeradin reader or original source.

Loading, no-results, and unavailable-source states are handled in the macro. A **Try again** action is available when retrieval fails. The dossier retrieves research when requested; it does not automatically write a permanent full-article report into the page.

**Implementation:** [Confluence interface](atlassian-forge/src/frontend/dossier.jsx) · [Shared topic-search resolver](atlassian-forge/src/resolvers/index.js)

### 3. Rovo — Jeradin Research Agent

**Where it appears:** in the Rovo agent selector when the installed Atlassian site has access to Rovo Chat and the agent is available.

**What it is for:** conversational biomedical evidence discovery with numbered source references.

The agent calls **Search biomedical evidence**, a Forge action that retrieves up to eight open-access papers and exact abstract excerpts. Its configured instructions require responses organized as **Evidence summary**, **Sources**, and **Limitations**, with evidence claims supported by the returned excerpts.

The agent is **read-only**. It does not modify Jira issues or Confluence pages, save conversations, diagnose patients, or claim to have completed a systematic review. Its prompt instructs it not to send patient identifiers or private issue/page text to the literature search and not to invent sources or unsupported findings.

**Implementation:** [Rovo agent and action declarations](atlassian-forge/manifest.yml) · [Action handler](atlassian-forge/src/rovo.js) · [Shared retrieval](atlassian-forge/src/research.js)

> The Rovo agent is implemented and included in the development deployment. A real end-to-end Rovo Chat answer on the owner's site remains unverified because site access/availability has prevented that check. Jira and Confluence demo recordings have been completed by the project owner; Rovo is not presented as demonstrated in those recordings.

## Integration evidence for judges

The following repository links show exactly where the Atlassian integrations are implemented:

| Integration claim | Inspectable evidence | What to look for |
| --- | --- | --- |
| Registered Forge application | [Forge manifest](atlassian-forge/manifest.yml) | App ID, `nodejs22.x` runtime, module declarations, resources, functions, permissions |
| Native Jira issue panel | [Manifest](atlassian-forge/manifest.yml) and [Jira interface](atlassian-forge/src/frontend/index.jsx) | `jira:issuePanel`, `render: native`, `main` resource, `ForgeReconciler`, and `invoke('getEvidence')` |
| Real issue-context retrieval | [Resolvers](atlassian-forge/src/resolvers/index.js) | `context.extension.issue.key`, `api.asApp().requestJira`, and `fields=summary` |
| Native Confluence macro | [Manifest](atlassian-forge/manifest.yml) and [Dossier interface](atlassian-forge/src/frontend/dossier.jsx) | `macro`, `dossier` resource, **Build dossier**, and `invoke('searchTopic')` |
| Rovo agent registration | [Manifest](atlassian-forge/manifest.yml) | `rovo:agent`, agent prompt, conversation starters, and linked action |
| Rovo action implementation | [Action handler](atlassian-forge/src/rovo.js) and [Manifest](atlassian-forge/manifest.yml) | `researchAction`, `jeradin-search-research`, and `actionVerb: GET` |
| Real literature retrieval | [Research service](atlassian-forge/src/research.js) | Europe PMC request, title-based query, `OPEN_ACCESS:y`, abstract filtering, and numbered sources |
| Controlled backend egress | [Manifest](atlassian-forge/manifest.yml) | Declared backend fetch access to `www.ebi.ac.uk` |
| Forge implementation dependencies | [Forge package](atlassian-forge/package.json) | `@forge/react`, `@forge/bridge`, `@forge/resolver`, and `@forge/api` |
| Automated retrieval checks | [Research tests](atlassian-forge/src/research.test.js) | Exact excerpts, source links, open-access filtering, bounds, query safety, topic cleaning, and brief grounding |
| Cached publication analysis | [Cache implementation](src/lib/publication-cache.server.ts) and [Migration](drizzle/migrations/0003_create_publication_analyses.sql) | Persistent successful analyses keyed by evidence ID |
| Provenance-aware dataset export | [Bundle logic](src/lib/dataset-bundle.ts), [Export function](src/lib/dataset-basket.functions.ts), and [Tests](src/components/jeradin/dataset-bundle.test.ts) | Literal quote checks, suitability/reuse gates, account ownership, and JSONL/CSV serialization |

**Registered Forge app ID:** `ari:cloud:ecosystem::app/d3f9c7c2-fdee-407f-bf8b-c49644e92cda`

Source code proves that the modules and flows are implemented. It does **not**, by itself, prove production installation, clinical validity, or that a judge's Atlassian site has Rovo access. The walkthrough below provides the checks to perform in an installed environment.

## How the Forge application works

The Atlassian application uses **Forge native UI / UI Kit**, not Custom UI. It is self-contained in [`atlassian-forge/`](atlassian-forge/) with its own dependencies and manifest.

```text
Jira issue panel                         Confluence dossier macro
  | reads issue summary or entered topic   | uses entered public research topic
  +----------------------+-----------------+
                         |
              Forge Bridge invoke()
                         |
                Forge resolver functions
                         |
                Shared research retrieval <--- Rovo research action
                         |
          Forge API fetch -> Europe PMC open-access search
                         |
           Metadata + abstracts + numbered source links
                         |
          Evidence Brief + expandable abstract paper cards
                         |
           Original source / Jeradin publication reader
```

- **`@forge/react`:** renders the native Jira and Confluence interfaces using Atlassian UI components.
- **`@forge/bridge`:** connects those interfaces to Forge resolvers through `invoke`.
- **`@forge/resolver`:** exposes the `getEvidence` and `searchTopic` operations.
- **`@forge/api`:** reads the issue summary and performs declared external research requests from Forge.
- **`rovo:agent` and `action`:** register the conversational agent and its separately exported read-only retrieval action.
- **Shared research service:** applies topic cleaning, title matching, newest-first ordering, bounded output, and source-backed quotations across the integrations.

The Jira and Confluence retrieval path attempts to abort slow requests after **20 seconds**. This reduces exposure to Forge's function limit but does not guarantee completion: external service latency and runtime behavior can still cause failures. No evidence is invented when the source is unavailable.

## Judge walkthrough

### Access requirements

- An Atlassian Cloud site with the Jeradin Forge app installed in the appropriate environment.
- Jira issue access for the panel; Confluence page-edit access to insert the macro.
- Rovo Chat availability for testing the optional agent.

The current development installation is not a public, one-click judge installation. Production distribution and judge access still need to be completed separately.

### Jira demonstration

1. Open a Jira issue with a specific biomedical summary, such as **Tuberculosis drug resistance**.
2. Open the **Jeradin Evidence Intelligence** panel in the issue content area.
3. Inspect the **Jeradin Evidence Brief** and its numbered findings.
4. Select **Read full abstract** on a paper and compare the quoted finding with the expanded abstract.
5. Enter **parkinson dopamine** or **crispr cas9 sickle cell** in the panel search box and select **Search**.
6. Open **Original source** to verify provenance; try **Analyze in Jeradin** for the platform's reader when the article is supported.

### Confluence demonstration

1. Create or edit a Confluence page.
2. Type `/jeradin` and select **Jeradin Research Dossier**.
3. Enter **parkinson dopamine**, **malaria vaccine**, or **tuberculosis drug resistance**.
4. Select **Build dossier**, inspect the brief, and expand a full abstract.
5. Publish the page and check its macro and source links in the published view.

### Rovo demonstration, where available

1. Open Rovo Chat and select **Jeradin Research Agent**.
2. Ask: **Find evidence on tuberculosis drug resistance and include sources.**
3. Check that the answer contains an evidence summary, numbered source links, and limitations.
4. Compare cited claims with the retrieved abstract excerpts. If the source fails, check that the agent reports the failure instead of inventing evidence.

Specific biomedical phrases are better demo inputs than broad single words. Results and response times depend on the source service; a successful example is not a guarantee that every topic will return papers.

### Demo video status

The project owner has recorded the Jira and Confluence demonstrations. Editing and a public video URL are still pending, so this README does not claim that a published demo is already available. The submission video should stay under five minutes, show the real app inside Atlassian, and explain the Forge modules used. Rovo should only be described as demonstrated after an actual chat test is recorded.

## Evidence, safety, and data rights

### Traceability

- Atlassian paper cards include numbered references, source links, and exact excerpts from the retrieved abstract.
- The full retrieved abstract can be expanded to inspect more context.
- Publication analysis items must carry supporting source quotations.
- Dataset exports preserve provenance and require literal quotation matches against the source passage.

### What these checks do not prove

A quotation match does not establish that a claim is scientifically true, clinically relevant, or assigned to the right research category. Human review is still needed to catch context mismatches, weak study designs, inappropriate labels, and unsupported generalizations. Citation counts are not an evidence-quality score.

### Reuse and privacy

- Jeradin does not bypass paywalls or access restrictions.
- Open access does not automatically grant redistribution, commercial reuse, or model-training permission.
- Complete-article reproduction uses supported reuse terms such as CC BY, CC BY-SA, or public domain; restricted NC/ND terms are excluded from that flow.
- Source attribution and license information remain important even when content is freely accessible.
- Dataset baskets are account-owned, and exports check ownership before reading saved publication IDs.
- The Jira resolver reads the issue summary for research search. Users should keep patient identifiers, confidential information, and sensitive personal data out of searchable topics because topic terms are sent to the external literature service.
- The Forge app declares Jira read access and has no implemented action that writes issues or pages.
- API credentials and deployment tokens belong in secure environment configuration, never in this README or repository.

## Current status and limitations

| Area | Status |
| --- | --- |
| Jira evidence panel | Implemented, development-deployed, and recorded by the project owner |
| Confluence dossier macro | Implemented, development-deployed, and recorded by the project owner |
| Rovo agent and action | Implemented and development-deployed; actual Rovo Chat response remains unverified |
| Forge retrieval tests | Eight automated tests cover the shared retrieval and brief logic |
| Jeradin publication analysis cache | Implemented; successful results reused, failures excluded |
| Dataset basket and export | Implemented with eligibility/ownership checks and automated bundle tests; authenticated end-to-end save/export verification remains pending |
| Demo editing and public upload | Pending |
| Production Forge distribution and judge installation access | Pending |
| Scientific/clinical validation | Not established; human evidence review required |

**Known boundaries:**

- The Forge integrations retrieve **abstracts**, not complete articles inside Atlassian.
- The Evidence Brief quotes selected findings; it does not synthesize entire papers or replace a systematic review.
- Strict title-term matching can miss relevant studies; synonym expansion and comprehensive review coverage are not implemented.
- External literature requests can be slow or fail. Retry controls do not eliminate source latency or every Forge timeout.
- A Jeradin deep link does not guarantee that the destination article passes complete-content and reuse checks.
- Confluence macro searches are not a persistent saved dossier database.
- Rovo availability depends on the Atlassian site's access and configuration.
- Multi-paper generated research reports, persistent assistant conversations, richer molecular tools, and Parquet dataset export remain future work.
- Demand from researchers and AI companies, model-training benefits, and measurable clinical impact have not yet been validated.

## Repository and development

```text
atlassian-forge/
  manifest.yml                 Forge modules, permissions, resources, runtime
  package.json                 Separate Atlassian application dependencies
  src/index.js                 Forge resolver entry point
  src/resolvers/index.js       Jira summary and topic-search resolvers
  src/frontend/index.jsx      Native Jira evidence panel
  src/frontend/dossier.jsx    Native Confluence dossier macro
  src/rovo.js                 Rovo research action handler
  src/research.js             Shared bounded literature retrieval and brief
  src/research.test.js        Automated retrieval tests
src/
  routes/                     Jeradin web pages and server endpoints
  components/jeradin/         Dashboard, publication, anatomy, and dataset views
  lib/                        Evidence processing, analysis caching, exports
  hooks/                      Account-owned dataset basket interactions
drizzle/migrations/           Application data schema migrations
```

### Technology

**Web platform:** React, TypeScript, TanStack Start/Router, TanStack Query, Tailwind CSS, Three.js, server-side research processing, and a managed database with account-access policies.

**Atlassian application:** Forge native UI, Forge Bridge, Forge resolvers, Forge API, a Node.js 22 Forge runtime, and a Rovo agent/action.

**Evidence sources:** Europe PMC open-access literature, supported CDC research/news content, and separately attributed WHO Disease Outbreak News. Source eligibility varies by workflow; an abstract search result is not a complete licensed article.

### Run the web application

With Bun installed and the required private environment configuration supplied securely:

```sh
bun install
bun run dev
```

### Run the Forge retrieval tests

From the repository root:

```sh
bun test atlassian-forge/src/research.test.js
```

### Deploy the Atlassian application

With an authenticated Forge CLI and an Atlassian development site:

```sh
cd atlassian-forge
bun install
forge lint
forge deploy --environment development
forge install --environment development
```

Use Forge's installation upgrade flow when updating an existing installation. Deployment requires the developer's own secure Atlassian credentials; it is separate from running the Jeradin web application. Never commit a token or assume a development deployment is already publicly distributed.

---

**Jeradin brings inspectable biomedical evidence into research workflows—while keeping source provenance, human review, and implementation limits visible.**
