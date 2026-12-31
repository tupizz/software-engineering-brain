# Reference Article Sections for `safe-agent-release-automation`

- Original source: https://www.babyloniantwins.com/blog/porting-a-1993-amiga-game-to-godot/

## 5. Deterministic Release Automation, Review Mining, and Irreversible Human Gates

- **Original heading:** Then it shipped it & The original, released
- **URL:** https://software-engineering-brain.vercel.app/articles/amiga-68000-assembly-to-godot#release-automation-review-mining-and-human-gates

> **Plain idea:** Beyond code porting, the agent automated the brutal multi-store shipping pipeline—rendering localized screenshots from the real game engine with real fonts, filling Steamworks forms via browser while leaving login and Publish clicks strictly to the human, and mining 15 years of Google Play reviews to expose a 15-year-old onboarding bug from a misspelled one-star comment.

### Full Theory & Reasoning

Shipping a cross-platform game across Apple App Store, Google Play, and Steam is notoriously evening-consuming: screenshots at five pixel sizes in eleven languages, a preview video, localized store text, and icons in six shapes across three storefronts that disagree on every specification. The agent automated this end-to-end with one strict engineering rule: **AI never renders the text in a store image**. Instead, the pipeline launches the real game at each store's exact pixel dimensions and target language, scripts the character to a chosen scenic spot, captures the real frame, and composites the caption band using the game's real font renderer and real translated strings. Even deterministic pipelines fail on edge cases—once, Russian and Korean captions came out as rows of empty tofu boxes (missing font glyphs), which Shihab caught by visually inspecting the output folder before uploading.

For store submission, the workflow adapted pragmatically to each platform's integration surface while maintaining a non-negotiable security and business boundary. Apple App Store and Google Play expose proper APIs, so the agent used them directly; Steamworks has far more form fields and no metadata-update API, so the agent drove a browser to fill store page fields, achievements, the demo checklist, and artwork uploads. Across every store, Shihab enforced a crisp human-in-the-loop gate: the human performs authentication (login) and personally presses every button that submits, publishes, sets pricing, or releases. The agent handles the repetitive form-filling drudgery; the human owns all irreversible external state transitions.

One of the highest-ROI automations was historical user-review mining. Because Google Play's official API exposes only the last seven days—useless for a title with fifteen years of player history—the agent pulled older reviews language-by-language via a public scraper, triaged all of them to separate genuine bug reports from noise, and presented a curated defect list for Shihab's approval. Buried in the pile was a misspelled one-star review most developers would scroll past: `'cant get through door on level one. opens but level dowsnt end'`. Read literally, it exposed a devastating 15-year-old UX defect missed by the author, testers, and two full rebuilds: opening an exit and walking through it are two separate actions, and the 11-language instructional prompt existed in only 2 of the 18 levels—missing on the very last free level, causing players evaluating whether to buy the full game to conclude it was broken. The fix shipped as v2.0.3 on both mobile stores.

Shihab closes the post with a model of epistemic transparency for AI-assisted engineering and technical writing. After 33 years, the original 1993 ADF disk image is free on itch.io (playable in FS-UAE, WinUAE, or real hardware), while the Definitive Edition is live on iOS/Android with a Steam demo and full Windows/Mac/Linux Steam release bundling the 1993 game. Just as Claude Fable 5 in Claude Code executed the port under his direction, it also drafted the blog post from his notes and both repositories before he spent a week editing it line by line. Confirming that all code, timestamps, and screenshots are real, he explicitly flags the single claim he never verified himself—the 108-byte post-run memory-snapshot explanation—reminding engineers that human accountability means surfacing uncertainty rather than polishing AI narratives into false certainty.

### Principle & Rule

- **Automate Deterministic Prep; Keep Humans on Irreversible Gates and Visual Sanity:** Generate localized release artifacts deterministically from real application fonts and strings, inspect output artifacts visually before upload, use browser automation only where APIs are absent, and strictly reserve login, pricing, submission, and release clicks for humans. *(Separating repeatable preparation from high-blast-radius external actions unlocks huge operational leverage without risking broken locales, credential leakage, or accidental public releases.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Release assets automated: screenshots at 5 pixel sizes in 11 languages, preview video, store text, icons in 6 shapes across 3 stores (App Store, Google Play, Steam).
- Rule: AI never renders text in store images; real game runs at target size/locale, walks character to spot, takes shot, composites caption band with real fonts and translated strings. Caught Russian and Korean missing-glyph empty boxes visually in output folder before uploading.
- Used official APIs for iOS/Android; drove browser on Steamworks (many form fields, no metadata update API: store fields, achievements, demo checklist, artwork uploads). Human handles login and clicks anything that submits, publishes, prices, or releases.
- Google Play official API only returns last 7 days -> agent scraped 15 years of reviews per language, extracted real defect reports for human approval.
- Misspelled 1-star review (`'cant get through door on level one. opens but level dowsnt end'`) uncovered 15-year-old bug: separate open/enter actions, 11-language prompt placed in only 2 of 18 levels, missing on last free level; fixed in v2.0.3.
- 1993 original ADF free on itch.io (FS-UAE, WinUAE, real hardware); Definitive Edition on iOS/Android + Steam (Win/Mac/Linux). Post drafted by Claude Fable 5 from notes/repos and edited line-by-line by author for a week; 108-byte snapshot claim explicitly flagged as unverified.

**What we infer for engineering:**
- Adding an automated glyph-coverage check (verifying every character in every localized string exists in the target TTF/OTF font atlas before compositing) prevents the Russian/Korean empty-box failure mode automatically.
- LLM triage over noisy, low-star historical support tickets or app-store reviews is a high-leverage blind-spot detector because LLMs read past poor spelling and emotional tone to surface literal product defects humans habitually skim over.

*The deterministic store-release & glyph-check pipeline below is an original blueprint codifying Shihab's real-engine screenshot rule, API-vs-browser split, and human approval gate.*

### Worked Example (Original Created Example): Deterministic Localized Store Pipeline with Glyph Gate & Human Publish Boundary

- **Scenario:** You need to ship localized store screenshots across 5 resolutions and 11 languages to App Store, Google Play, and Steam without AI-garbled text, missing Cyrillic/CJK glyphs, or accidental live publishes.
- **Implementation:** Check font glyph coverage for all locales first, capture screenshots from the real application using CLI `--level`/`--pose`/`--screenshot`, composite real font captions, stage uploads via APIs (or browser form-fill in draft mode), and pause for explicit human login and publish sign-off.

```text
# 1. Fail fast on missing glyphs (catches Russian/Korean tofu boxes before rendering)
python3 tools/check_font_glyphs.py --strings i18n/*.json --fonts assets/fonts/

# 2. Deterministic real-engine screenshot matrix (5 sizes x 11 locales)
for locale in en pt fr de es it ru ko ja zh ar; do
  for size in 1290x2796 2048x2732 1920x1080 1280x720 1080x1920; do
    ./game --headless --locale="$locale" --resolution="$size" \
      --level=palace_gate --pose="twins:hero_shot" --screenshot="out/${locale}_${size}.png"
    python3 tools/composite_real_font_caption.py "out/${locale}_${size}.png" "$locale"
  done
done

# 3. Upload drafts only -> HARD HUMAN GATE
# iOS/Android: official store APIs (draft track only)
# Steamworks : browser form-fill after human login
# FORBIDDEN FOR AGENT: login, submit-for-review, set-price, publish/release
```

- **Outcome:** Eliminates multi-evening manual screenshot and metadata drudgery while guaranteeing crisp localized typography and zero risk of unauthorized store releases.

### How to Apply Step by Step

1. Generate store visuals strictly by driving the real application via deterministic CLI flags and compositing captions with real game/app fonts—never use generative image models for UI/store text.
2. Add an automated glyph-coverage validator across all target scripts (Latin, Cyrillic, Korean, CJK, Arabic) plus a mandatory human visual spot-check of the output folder.
3. Use official APIs wherever available (App Store Connect, Google Play Developer API) and limit browser automation to draft form-filling on API-less dashboards (like Steamworks), keeping authentication and Submit/Price/Publish clicks exclusively human.
4. Run periodic LLM defect triage over full historical customer reviews (beyond short API lookback windows) and read low-star, poorly spelled complaints literally before approving fixes.

- **Where to use:** Multi-store mobile/desktop/game releases, localized marketing asset pipelines, browser-driven admin workflows lacking APIs, and historical user-feedback triage.
- **When NOT to use:** Fully unattended CI/CD release triggers where granting an AI agent live store credentials or publish authority would violate least-privilege and audit controls.
- **Verification check:** Verify zero missing glyphs across all 11 locales, inspect rendered screenshots in the staging folder, confirm the agent holds zero publish/pricing credentials, and ensure every triaged defect from review mining has human sign-off before shipping.

### Trade-Offs

- **Browser automation for API-less dashboards (Steamworks) vs. manual form entry?** Browser automation is more brittle than REST APIs when web UIs change, yet pairing agent form-filling with human login and final Submit/Publish clicks saves hours while keeping blast radius near zero.
- **Full-history review scraping + LLM triage vs. relying on 7-day official store API?** Scraping older public reviews adds a small ingestion script, but uncovers chronic conversion-killing bugs (like a missing exit prompt on the last free level) invisible in a rolling 7-day window.

### Common Mistakes & Anti-Patterns

- Letting generative AI paint localized text onto app-store screenshots instead of rendering real fonts from the live application.
- Giving a browser-driving agent unchecked permission to log in, set prices, or hit Publish—or publishing AI-generated forensic claims without flagging which parts were never human-verified.

### Knowledge Connections

- **[updates] ai-engineering** (ai-architecture-user-feedback): Shows a concrete 2026 feedback-loop pattern: using an LLM to mine 15 years of noisy, misspelled 1-star user reviews to discover a high-impact product defect missed by all internal testing.
- **[confirms] pragmatic-programmer** (pragmatic-projects): Confirms Pragmatic Programmer's automation discipline: automate deterministic, repeatable release pipelines (real-engine screenshots, API uploads) while preserving clear human accountability at release gates.

