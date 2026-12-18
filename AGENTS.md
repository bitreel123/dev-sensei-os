# Architecture

Use the shared HealthDashboard for the health overview on /chat and /app; retain the existing intelligence conversation at /chat?view=assistant so the visual pivot does not silently replace existing analysis logic.
Keep the health overview presentation separate from clinical processing; anatomical artwork is an educational preview, and unconnected research or simulation tools must not claim live medical results.
Keep the public landing page's sand theme scoped to `.jeradin-landing`; dynamically import its Three.js typography after mounting so the rest of the website retains its theme and server rendering.
Keep landing motion illustrations separate from research processing; animated evidence and anatomy are educational presentation, not generated clinical results.
Use LandingImageArt for uploaded landing storytelling images: lazy-load its Three.js image-plane animation, preserve a static-image fallback, and pause offscreen or for reduced motion so presentation stays accessible without implying data processing.
Keep the reason statement and structured-intelligence copy within one LandingImageArt wrapper so they share a continuous animated background.
Bridge older hardcoded dark presentation classes to semantic light tokens under the root white-page scope, excluding the already token-based landing and health dashboard, so legacy pages remain readable without changing their behavior.
The hero exposes dev-only window.__jeradinHero.setTime(seconds) to inspect sequential message fades at a fixed scene time; data-scene-ready signals the loaded skull.
Use AnatomyWalkthrough for landing Three.js overlays and DashboardAnatomy for autonomous ten-second report tours; both use the same uncropped educational atlas instead of procedural stand-ins so organ indicators align with the artwork.
Render the hero's network-human artwork (background removed, edge-faded) as a Three.js plane that forms from sampled particles and streams data from the hand autonomously, with no pointer input; derive its top from the unchanged copy's measured height and suspend motion offscreen or for reduced motion.
Landing anatomy tour uses CSS keyed 10s cycles: organ label fades in, then its explanation, then both fade out before the next organ.
Article anatomy highlights only citation-backed organ mentions; the atlas remains educational and never implies causal findings. Assistant and legacy report content remain unconnected.
Keep Search Explorer on /app (also /chat overview) and Pathogen Mapping on /pathogen with independent feeds; share only the dashboard shell and anatomy renderer so reports are not mixed by navigation shortcuts.
Render additional dashboard pages inside HealthDashboard's content slot with explicit active navigation; datasets use complete cached evidence records, not illustrative catalogue entries.
Keep /assistant as a temporary multi-chat UI composed from installed AI Elements: new chats, session history, renaming and message edits, without model calls or persistence; leave /chat?view=assistant processing unchanged.

Keep report downloads out of overview actions; expose full organ explanations through Read full report and place unavailable dossier downloads only at the report end.
- Full reports open at /reports/$kind as news-style articles inside the dashboard shell, reusing DashboardAnatomy; data lives in report-articles.ts until research is connected.
Keep live Search Explorer sources separate from educational reports: /evidence/$id opens permitted complete articles directly in Overview; exclude teaser feeds and verify reusable full manuscripts before listing live research results.
Use public read-only source catalogue access and bounded Europe PMC searches; only the authenticated managed hourly callback writes deduplicated RSS and research feed entries, preserving cached records when providers fail.
Cache licensed article blocks and media only in the authenticated hourly ingestion; public reads use read-only catalogue access and signed media URLs, while uncached permitted articles are retrieved without privileged writes.
Keep article media storage private with no client SELECT policy; server signing must first verify the exact figure path against a complete supported article read through the public catalogue, so unrelated files cannot be exposed.
Parse article XML and approved CDC syndication separately from presentation; preserve original structure and require CC BY, CC BY-SA or public-domain reproduction terms, excluding NC/ND restrictions without implying commercial AI-training rights.
Use deterministic citation-backed mention extraction with block indices for structured evidence and anatomy; keep extraction unreviewed and training rights unassessed, and export full text, tables and figure references with provenance rather than binary images.

Payment checkout carries a server-signed userId (checkoutSig) verified by the webhook, so plans are only credited to the account that started checkout.
GitHub push webhooks require a per-repo webhook_secret; unsigned deliveries are rejected.

Use the shared BingSearch component (health-only suggestion list, wallpaper hero) for Search Explorer and Pathogen Mapping search; the dashboard has no sidebar: page links and sign in/sign up sit in a Bing-style top bar at every width.
Post cards without a publisher figure use openly licensed Wikimedia Commons photos from topic-photos.ts, rotated per card; never AI-generated images. Listing cards omit source and image-credit labels, while full reports retain attribution and reuse terms.
Search Explorer has no topic chips; its five-column desktop listing is gapless and collapses to fewer columns on smaller screens.
Publication analysis (Overview report, Body anatomy, Cases, Molecular lab, Biotech, Drug development, AI training data, PDF report) runs server-side on the configured Gemini models but is presented only as "Jeradin Evidence Engine" (ENGINE_NAME); every item must carry a verbatim quote that groundAnalysis verifies, or it is dropped. Training data is shown only when isTrainingSuitable passes, and the in-browser data test reuses validateTrainingRecords.
Publication pages accept ?tab=; Pathogen Mapping links open the Body anatomy tab and Search Explorer links open Overview. Sources for all AI sections are listed under Publication details.
The /assistant chat answers through askResearchAssistant: it retrieves open-access Europe PMC abstracts first and the model may only cite those numbered sources, so answers stay grounded; chats remain temporary and the engine name stays hidden.
Publication Cases append official WHO Disease Outbreak News reports matched from extracted pathogen names or the title, kept visually separate from publication-quoted cases so outside reports are never presented as the paper's findings.
Pricing, login, signup, account and password pages use semantic background/foreground tokens instead of hardcoded black/white so they follow the white site theme.
Keep the Atlassian Forge app self-contained in atlassian-forge/ (own package.json, excluded from the web app build); deploy with forge CLI using FORGE_EMAIL plus the ATLASSIAN_API_TOKEN secret so no browser login is needed.
Keep the Forge Rovo agent read-only with a separately exported action and dependency-injected Europe PMC retrieval; only returned abstract excerpts support citations, so research assistance never implies clinical verification or changes Jira/Confluence content.
Cache successful publication analyses in publication_analyses (service-role only, keyed by evidence id) and serve them before calling the engine, so each paper is analysed once; failed analyses are never cached.
Store dataset baskets as account-owned publication references with RLS; export only authenticated saved IDs using canonical sources and cached analyses, never regenerate during export, and require suitable analyses, permitted reuse terms and literal quote validation so saved papers do not imply training rights or verified findings.
Pass every fresh and cached analysis through applyScopeGuard so teaching methods are never drugs and learner outcomes never trial results, whatever the model returns; the benchmarks/pilot-j01-j10 test must stay green.
Pasted PMID/PMCID/DOI references resolve read-only to /evidence/$id; abstract-only records are analysed and badged but never exported.
