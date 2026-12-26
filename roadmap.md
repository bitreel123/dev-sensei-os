# Next builds (agreed Dec 25, one at a time)
- [x] 1. Separate measured results from authors' conclusions (J03): own field, wording check, page sections, tests, live J03 rerun.
- [ ] 2. Two-part claim check per item (quote matches word for word / quote alone supports the claim) plus an "insufficient evidence" outcome.
- [x] 3. Search Explorer: strip filler words, medical synonyms, recent vs older grouping, "Has verified dataset" dropdown. Synonym list is curated in search-terms.ts (about 50 conditions); extend it as users search.
- [ ] 4. Reviewer/Benchmark page for Round 2 (paste abstracts, hidden metadata, fixed engine version, review time, one result file).
- [ ] 5. Body anatomy: no slideshow, larger images, all organs at once, 250-300 word explanations with quotes.
- [ ] 6. Pathogen Mapping: Africa CDC, WHO regions, India IDSP, region filter, deeper disease biology.
- [ ] 7. Datasets: curated collections, field search, sample table, named collections, Parquet.
- [ ] 8. AI Assistant: fallback for broad questions, structured sections, per-paper links.
- [ ] 9. Round 2 blind benchmark (waiting for Xiaofan's 12 abstracts).
- [ ] Saved analyses made before item 1 only get the automatic correction; authors' conclusions the engine did not extract then appear after a re-analysis.

# Jeradin presentation

## Dec 19 follow-up
- [x] Landing wording: exports are live, anatomy is a preview, monitoring in development.
- [x] Phone-size and reduced-motion check of the landing formation section; fixed reduced-motion hydration mismatch.
- [ ] Basket export under Ayomide's own account: she has no Jeradin account yet (needs her to sign up).

## Landing formation section
- [x] Add three supplied ink illustrations after the preview note, each forming from Three.js particles, with animated copy and world-regions text.

## Selected security fixes
- [x] Prevent selected-section knowledge requests from bypassing credit charges; verify payment before delivery (71 tests pass).
- [x] Sign-in required for every workspace page, search, report, dataset and assistant answer.

## Full-content data intelligence
- [x] Exclude teaser-only feeds and verify reusable complete articles before listing them.
- [x] Add citation-backed structured mentions and article-specific anatomy.
- [x] Connect real evidence collections with JSONL and CSV exports.
- [x] Test source rules, extraction, exports and phone/desktop reading.

## Complete evidence reading and editorial search
- [x] Preserve complete permitted article sections, tables, figures, references and publication metadata.
- [x] Expand verified health feeds without copying restricted publisher articles.
- [x] Add an image-led featured carousel, topic filtering and clickable post grid.
- [x] Open organised article content directly without a full-text action button.
- [x] Verify real articles, figures, searches and phone/desktop layouts.

## Live Search Explorer
- [x] Shorten the shared landing image and make its caption bold and black.
- [x] Connect biomedical research search and automated health-news RSS updates with attributed source links.
- [x] Verify real search results, refresh handling, and phone/desktop layouts.

## Landing image storytelling
- [x] Add the supplied human image beneath the introduction with glass text and autonomous Three.js motion.
- [x] Cover the platform section with the supplied DNA image and consistent Three.js animation.
- [x] Verify images, motion and readable layouts on phones and computers.

## Full report reading
- [x] Remove visible sample and UI preview labels while keeping service limitations clear.
- [x] Replace dossier actions with full-report reading in Search Explorer and Pathogen Mapping; keep unavailable downloads at the report end.
- [x] Verify full reading on phones and computers.

## Dataset and assistant pages
- [x] Remove Educational Hub from the dashboard menu.
- [x] Design Datasets from the supplied first reference with phone and desktop layouts.
- [x] Design AI Assistant from the second reference as one conversation; account saving is selected for later connection, not this UI-only task.
- [x] Verify Datasets and navigation across phone and desktop sizes.
- [x] Verify the assistant preview and navigation across phone and desktop sizes.

## Dashboard separation and automatic anatomy
- [x] Separate Search Explorer and Pathogen Mapping into distinct pages with their own update feeds.
- [x] Replace clickable anatomy labels with automatic illustrated organ explanations.
- [x] Verify navigation, automatic tours, and fitting layouts on mobile and desktop.

- [x] Replace dashboard overview with the reference inspired monochrome health research layout.
- [x] Add anatomical exploration and core feature navigation while preserving existing account and chat access.
- [x] Verify desktop and mobile presentation and explain which health tools remain planned.

## Landing page redesign
- [x] Lighten and enlarge the mobile skull, shrink papers, and animate existing hero headings with Three.js.
- [x] Add automatic anatomy label/connection walkthroughs with ten seconds per organ.
- [x] Replace dashboard stand-ins with the landing anatomy artwork and verify both views.
- [x] Center a small wireframe skull, enlarge and frame every paper, and add sequential fading Three.js messages without changing existing hero text.
- [x] Apply white backgrounds across pricing and other pages while preserving controls and content.
- [x] Verify the revised hero on desktop/mobile and white public pages.
- [x] Replace the hero DNA with a large skull and animated outward data connections without changing the text or its positioning.
- [x] Verify the skull animation and unchanged hero layout on desktop and mobile.
- [x] Make all landing surfaces white and upgrade the hero to an interactive molecular ribbon scene.
- [x] Verify the white hero, animation, navigation and reduced motion on desktop and mobile.
- [x] Shorten body copy to concise editorial headlines and supporting sentences.
- [x] Replace the subtle hero typography with a visibly rotating, pointer-responsive DNA illustration.
- [x] Verify the revised hero and landing controls on desktop, mobile and reduced motion.
- [x] Apply the white fine-grain reference, preserve hero layout, and remove provider promotion.
- [x] Deepen product storytelling with visible hero, scroll, evidence and labelled anatomy animation.
- [x] Build a fine-grain enterprise landing page with new health intelligence copy.
- [x] Add browser-only Three.js typography, motion, and interactive evidence and anatomy previews.
- [x] Check desktop/mobile rendering, links, controls, and reduced-motion behavior.
## Current dashboard refinement
- [x] Make search wallpapers full-width on Search Explorer, Pathogen Mapping and Datasets.
- [x] Remove topic chips and listing source labels; keep attribution inside full reports.
- [x] Use five-column gapless post grids and varied multi-disease pathogen reports.
- [x] Add editable assistant chat history, new-chat flow and in-depth prompts.
- [x] Verify desktop/mobile search, pathogen, dataset and assistant interactions.

## Next: usable structured intelligence
- [x] Saved-paper basket: Add to Dataset, account-private storage, combined quote-checked JSONL/CSV export, verified live with a test account.
- [x] Paste a PMID, PMCID, DOI or PubMed link in Search Explorer to open that publication directly.
- [x] Training gate badge on every publication page (suitable / excluded with reason).
- [x] Clinical-scope guard plus the J01–J10 blind-pilot benchmark in the automated tests (`bun run test`, live rerun `bun run benchmark:pilot`).
- [ ] Gemini schema extraction (pathogen, cases, organs, mechanisms, treatments) on each ingested report
- [x] Saved searches in Search Explorer (account-private, verified with a test account). Collections beyond the basket not built.
- [x] Side-by-side comparison of saved papers on Datasets (from saved analyses only).
- [x] Dataset builder: pick saved papers and record types, export JSONL/CSV. Parquet not built.
- [x] Connect AI Assistant to open research with citations
- [x] Move pricing/account/login pages to white theme

## Publication pages (Nov 30 request)
- [x] Hide AI provider names; in-depth grounded overview; centered reader; publication details on overview; training suitability gate, charts and data test.
- [x] Save each publication's analysis so it runs once.
- [x] Cases: add linked official outbreak news reports (WHO).
- [x] Body anatomy: structures grouped by body region with a highlighted outline. Generated clinical-imaging illustrations not built (would not be evidence-grounded).
- [x] Drug development: rotating 3D reference structure for named small-molecule drugs.
- [ ] Search: Google/Bing-style topic report built from many sources (incl. Wikipedia) with feature image and training report.

## Codegeist: Jeradin for Atlassian (one step at a time)
- [x] 1. Jira issue panel showing open-access evidence for each task (installed on the KAN site, development version).
- [x] 2. Confluence research dossier macro (installed, development version).
- [x] 3. Rovo agent research action: implemented, six tests passed, live evidence retrieval checked, development deployment and both installations confirmed up-to-date.
- [ ] 3a. Confirm a cited answer in the Rovo chat on the user's site (requires the user's Atlassian login and Rovo availability).
- [x] 4. Production deploy, Marketplace listing and Devpost write-up done; demo video script not written.
