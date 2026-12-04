# Jeradin: next complex builds

## What I confirmed in the project today
- The database has no table that stores finished publication analyses, so the same paper is analysed again by Gemini each time it is opened. That is the main cause of slow research pages.
- There is no "Add to Dataset" button and no saved-paper basket yet.
- The `/assistant` chat answers through `askResearchAssistant`: it searches Europe PMC abstracts, then Gemini answers using only those numbered sources. Chats are not saved and nothing is stored for reuse.
- The older intelligence chat at `/chat?view=assistant` was not changed.
- The Atlassian app (Jira panel, Confluence block, Rovo agent) is built and deployed. You have not tested it yet, so it stays "unverified" until you do.

## What I did to the Jeradin chatbot (plain words)
- `/assistant` used to be a screen only. Now every question searches real open-access papers first and answers with numbered references and links.
- Editing a question re-runs it. Answers are limited to the papers found, with a "Gaps in the evidence" section.
- It does not save chats or answers, and it does not write papers or datasets yet.

## Recommended build order (one task per turn)
1. Saved-results database (foundation, everything else depends on it)
   - New tables for publications, analyses, assistant answers and dataset baskets.
   - Before calling Gemini, check the database. If the same paper or question exists, show the stored result at once.
   - Pages show the paper text first, and analysis fills in afterwards.
2. Add to Dataset basket and clean export on `/datasets`
   - Button on publication pages, a basket, then one combined JSONL/CSV file with quotes, source link, licence and date.
   - This is the product people can buy, so it comes before the writing tool.
3. Anatomy and molecules that match each paper
   - Map organs, tissues, cells, genes and proteins in a paper to standard identifiers (Uberon, MeSH, UniProt, ClinVar, AlphaFold DB).
   - Highlight only organs the paper states, each with its quote. Show different illustrations by type: organ, cell, pathway, 3D protein structure.
   - Illustrations stay educational and never imply a diagnosis.
4. Research Writing Studio (end to end)
   - Steps: topic, found papers, outline, draft with numbered citations, reference list, export.
   - Every claim links to a stored source. Finished drafts and their sources are saved for reuse.
   - Each finished project can add its records to the dataset page.
5. Atlassian finish (you test, then production install link, video script, Devpost text) fits between steps when you are ready.

## GitHub projects worth using (check each licence before use)
- GROBID (kermitt2/grobid): turns PDFs into structured text, tables and references.
- Docling (DS4SD/docling): reads PDFs and scans into clean structure.
- scispaCy (allenai/scispacy): finds diseases, genes and chemicals in text.
- PaperQA (Future-House/paper-qa): answers questions from papers with citations, useful as a design model.
- pubmed_parser (titipata): reads PubMed and Europe PMC files.
- Mol* and 3Dmol.js: 3D protein viewers for AlphaFold structures.
- Z-Anatomy and BodyParts3D: open 3D anatomy models (licences need checking before use).
- Public data sources, not repos: OpenAlex, Unpaywall, UniProt, ClinVar, gnomAD, AlphaFold DB, PhysioNet, TCIA. Some need access agreements.

## Free AI tokens
- I will not build a way to collect keys from "free token" lists on GitHub. Most of those keys are leaked or stolen, and using them can get the product blocked and expose you legally.
- Legitimate options: Lovable AI (already available to this project), Google AI Studio free tier (already used), OpenRouter free models, Hugging Face free inference, Groq free tier, GitHub Models. All have limits, so the stored-results database in step 1 is also what saves AI cost.

## Open question
- "googledocker": I am not sure what you mean. If you mean Google Colab or Docker, the app itself cannot run Docker. Heavy tools such as GROBID would need a separate small server. Tell me which you meant before step 3 or 4.

## Technical details
- New public tables with RLS: `publications` (source id, title, licence, text hash), `publication_analyses` (publication id, tab, JSON, generated_at), `assistant_answers` (normalised question hash, answer, sources), `dataset_baskets` and `dataset_basket_items` (user id plain UUID). Public read for cached analyses of open papers; writes only through server functions.
- Cache key: source id plus prompt version, so a prompt change re-generates once.
- Keep the quote check (`groundAnalysis`), training-suitability gate and the hidden engine name unchanged.
- Anatomy mapping stays deterministic and citation-backed; Gemini may suggest terms, but only quoted ones are kept.
- Tests: cache hit and miss, basket export format, ontology mapping quote check.
