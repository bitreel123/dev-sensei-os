# Jeradin for Atlassian — development app

The app provides a Jira evidence panel, Confluence dossier macro, and **Jeradin Research Agent** for Rovo. The Rovo agent retrieves up to eight open-access Europe PMC papers and answers using numbered abstract excerpts and source links. It is read-only; it does not save conversations or modify issues/pages.

## Try step 3

1. Open your Jira or Confluence site and click **Chat** in the top navigation.
2. Open the agent selector (or **Browse agents**) and find **Jeradin Research Agent**. Atlassian may add a development label.
3. Ask: **Find evidence on tuberculosis drug resistance and include sources.**
4. Check that the answer contains evidence, numbered sources with paper links, and limitations. Open a source and compare the excerpt with its abstract.

If Chat or the agent selector is missing, Rovo may need to be enabled by the site's administrator or may not be available on the current plan. No Rovo trial, subscription or paid upgrade was activated by this task.

## Verification

- Six tests cover exact excerpts, citations, open-access filtering, the eight-paper limit, input bounds, query restriction and unavailable providers.
- A real Europe PMC tuberculosis search returned cited papers.
- Forge lint passed with no errors (one existing deprecated egress-format warning).
- Development version 2.2.0 deployed; Jira and Confluence installations were confirmed up-to-date.
- The actual Rovo conversation remains unverified: browser access redirects to Atlassian login, and API-token deployment credentials do not create a browser session.

Abstract citation matching is not independent scientific validation, a systematic review, medical advice, or clearance for redistribution/AI training. The Rovo prompt restricts claims to returned excerpts but its generated answers still need human review.

## Local testing

From the web project root: `bun test atlassian-forge/src/research.test.js`.

Deploy this folder with Forge using secure environment credentials; never commit tokens. Production deployment and submission materials are separate roadmap tasks.