# Spanish Companion 1.0.0 RC2 · SC-FINAL-AUDIT-001

**Disposition — hold for owner testing.** This is a review candidate. No merge, deployment or change of Pages URL is authorized by this report.

| Revision | Evidence |
|---|---|
| [Production and rollback point](https://github.com/Crking92/Spanish-Companion/commit/167f11ec0e729be5691a863604b97e544603bc29) | 167f11ec0e729be5691a863604b97e544603bc29 on main. [Pages deployment lookup](https://github.com/Crking92/Spanish-Companion/actions/runs/50727459707) returned success. RC1 application commit immediately precedes this documentation change. |
| [Audited executable and tests](https://github.com/Crking92/Spanish-Companion/commit/401c43476f5094f34d1a7aa4ed554376424ba5e0) | 401c43476f5094f34d1a7aa4ed554376424ba5e0 on sc-final-audit-v1. The subsequent release report commit changes documentation only. |

## Reproduction and scope

Read GitHub main and its history, verified downloaded source, vendor and data Git blob IDs, ran RC1 before editing and forked at the production SHA. Reviewed four existing workflows, both bundles, manifest, all shards, UI and worker. The GitHub connector provided file and commit access. No full repository clone or independent rebuild of upstream bundles was performed. Production was read only.

The recent push run history contains 12 successful Release regression runs **including** [RC1](https://github.com/Crking92/Spanish-Companion/actions/runs/50725761565) and one [earlier failure](https://github.com/Crking92/Spanish-Companion/actions/runs/50724015237). It does not establish 12 passes before RC1. The final RC1 documentation commit did not trigger that workflow. All original tests passed locally on Node 24.24.0, including the real FSRS round trip. The original checks remain unchanged.

Run from the repository root with Node 24.

```sh
node --check sw.js
node --check vendor/webllm.mjs
node tests/regression.cjs
node tests/audit.cjs
node tests/resilience.cjs
node tests/audio.cjs
node tests/measure.cjs
```

For matched RC1 checks, create a detached worktree at the baseline SHA, copy only tests/audit.cjs and tests/measure.cjs into its tests directory and run there. The [red baseline](https://github.com/Crking92/Spanish-Companion/actions/runs/50726614546) passed 43/64. RC2 passed 64/64, comprising 51 authored dialogue scenarios and 13 state and boundary checks. These use the complete inline module and Send handler with simulated DOM, storage and selected responses. They are regression cases used during development, not an unseen evaluation. Additional suites exercise 23 lessons, scheduler, backup, lifecycle and caching. The 315-turn loop exercises bounds, not hours of audio. Descriptive probe output is separate from assertions.

Optional browser harnesses require Python Playwright 1.51.0 and a Chrome path in CHROMIUM. Run python tests/browser.py for local HTTP shell testing, python tests/voice-probe.py for a real initial speech download and offline restart, or python tests/model-probe.py for synthetic turns on a compatible test adapter. Disposable profiles only. The software adapter flags are confined to the isolated probe. Never use personal profiles. The two download probes are opt-in in the audit workflow. The standard regression workflow uses Node only.

## Findings and changes

| Reproduction on RC1 | Expected and implemented RC2 behavior | Evidence |
|---|---|---|
| Ask for a saved name, clear, then replay or resolve an outstanding reply | Reset text, scenes, lesson, audio and feedback. Discard stale inference completions. Remove identified personal recall echoes from vocabulary while retaining unrelated progress. | audit, browser |
| Correct a name or favorite, ask again, retract during a lesson | Prune recognized superseded facts and their short context. Unsupported food or color corrections stop obsolete answers. Retraction wins over a drill. | audit, resilience |
| Broken saved JSON shape, hostile import keys, failed second write | Preserve unreadable stores until explicit replacement, show a warning, validate records and dates, reject dangerous keys, attempt to restore prior strings after partial failure. Optional lesson position travels in version 1 backups. | audit, resilience, browser |
| Save a labeled password, reuse an instruction-like remark, or return model markup | Block common sensitive labels, filter recalled hints, keep user vocabulary out of system instructions, reject suspicious model text and retain textContent rendering. No HTML execution demonstrated in RC1. | audit, resilience |
| Say sí during taco ordering, change topic or say Just chat | Accented affirmative advances. Explicit exits end the scene. Negation suppresses conflicting coaching, questions avoid irrelevant fatigue prompts, a garden bed no longer ends chat. | audit |
| Ask for I am hungry, a bilingual translation, or chamba, then repeat hello | Handle contraction variants, Spanish translation requests, contextual definitions, greeting variation and conservative fallback. | audit |
| Begin a lesson, ask for a hint or answer using a different valid construction | Prompt in English first. Offer a first word, model answer or chat exit. Selected alternatives and gender variants match. Assisted use does not count as delayed recall. | audit, resilience |
| Late microphone grant, hidden page, duplicate utterance callback or playback timeout | Stop tracks, cancel playback, discard stale work, release recording buffers, guard callbacks and avoid a simultaneous 1.5B voice setup. | audio simulations, source review |
| Missing cached asset, storage quota error or temporary server failure | Refill successful asset misses, keep a working online response even when cache writes fail, prefer cached navigation on server errors. Limit CDN paths and retain existing model caches. | original tests, resilience, browser |
| Builder invoked on a development branch | Removed direct main pushes from all three builders. Manual read-only artifact builds replace automatic publication after approval. Regression coverage now includes data and bundle changes. | workflow review, YAML parse. Manual builders not rerun |

## Capability classification

| Capability | Classification | Boundary |
|---|---|---|
| Shell restart, both module imports, 10,000 rows, offline phrase response | Independently verified | Real Chrome persistent profile, new process with offline mode and server shut down. Width checks at 390 and 820 CSS pixels. |
| Whisper Tiny q8 initialization after restart | Independently verified | Chrome in CI. No recording or transcription score. |
| Earlier iPad AI cold startup around 3.5 s and hands-free operation | Owner verified | Earlier build only. |
| Candidate Qwen 0.5B inference and optional 1.5B | Not testable in the available environment | Standard Chrome had no adapter. [Software adapter](https://github.com/Crking92/Spanish-Companion/actions/runs/50727326253) lacked shader-f16. No model completions measured. |
| Deterministic dialogue, review scheduling, selected browser actions | Independently verified | Production functions, real scheduler and separate browser checks. |
| Full microphone lifecycle, silence detection timing, playback and interruptions | Simulated | 100 bilingual callback cycles, timeout, permission and visibility checks. VAD thresholds, acoustics and actual synthesized audio remain unverified. |
| Local import recovery, transient HTTP and quota faults | Simulated | Injected failures. Multi-key rollback is best effort, not crash atomic. |
| Alternate answers, adaptive prompts, delayed use and due notices | Implemented but unverified | Mechanics checked. Long-term retention, pedagogical gain and regional naturalness need learner evaluation. |
| Complete linguistic certification, physical Apple acceptance, battery and sustained GPU use | Not testable in the available environment | No such claims. |
| RC1 independent audit | Failed | 21 failures were reproduced and subsequently repaired. |

## Language, corpus and learning

The 149 curated records include 129 distinct Spanish strings. Some alternate glosses deliberately overlap. Review covered representative grammar, translations and expressions, not independent native-speaker certification. Uses of tú and usted now have clearer guidance. Normalization preserves ñ. Accent-insensitive matching still conflates some words, so a match describes wording, not spelling, pronunciation or proficiency.

[El Colegio de México on chamba](https://dem.colmex.mx/Ver/chamba) supports informal work or job. [Ahorita](https://dem.colmex.mx/ver/ahorita) can include a delay. [ASALE on órale](https://www.asale.org/damer/%C2%A1%C3%B3rale%21) supports surprise, encouragement and agreement. [ASALE on troca](https://www.asale.org/damer/troca) supports a freight vehicle sense in northern Mexico and the southwestern United States. That evidence does not establish a single usage across the Texas border. The remaining general corpus carries no regional certification.

All 10,000 CC BY 2.0 France pairs retain contributor IDs, source links and the original manifest. SHA-256 of compact UTF-8 JSON in shard order matches 104054daf63fb4ca0ffc40fc4b55e0c4ea61f8132a8bc2c4b6747cf6a07c2ef6. Structure and uniqueness passed. Automated screening and targeted sampling checked language, number and negation differences, ambiguity, explicit content and instruction-like strings. RC2 omits 52 flagged examples and one spelling error (Tatoeba #3039204, missing accent on está) at lookup time. This conservative filter has false positives and misses. Of 9,881 Spanish and 9,754 English normalized keys, 66 and 178 respectively are ambiguous and withheld from exact lookup. Ambiguity can still reach model inference. No upstream texts changed or new corpus imported.

The original 18 positions stay in order. Five additions cover quantities and prices, directions, adjective agreement, an informal past-tense sequence and regional register. Scheduled recall uses Good for an unaided match and Again for explicit answer requests or assisted practice, with basic fallback. An unmatched alternative receives an example without a correctness judgment. Recognition and reuse remain proxies. New generated replies outside the curated bank are no longer automatically saved as vocabulary. This limits personal spillover and also limits rating of novel generated phrases. Previous vocabulary remains except identified personal echoes on correction or clearing. Legacy browser-local stores stay in place.

## Offline inventory and privacy

| Asset | First source and persistent path | Remaining dependency |
|---|---|---|
| App, WebLLM 0.2.79, FSRS 6.0.1, corpus | Same-origin index, vendor modules, ten data files and manifest in spanish-shell-v08 | Healthy service worker and origin storage. Old tabs can delay activation. Only v07 is retired. |
| Qwen2.5 Instruct q4f16_1 MLC | Hugging Face mlc-ai repositories for 0.5B or 1.5B, model configuration, tokenizer, weight metadata and shards. GitHub raw binary-mlc-llm-libs web-llm-models/v0_2_48 Qwen2 WASM libraries | Vendored WebLLM defaults to Cache Storage webllm/config, webllm/model and webllm/wasm. IndexedDB option is off. Retained paths and identifiers. A missing file, unsuitable adapter or eviction requires recovery. |
| Transformers.js 3.7.2 and ONNX Runtime | jsDelivr pinned entry and dist/ort-wasm-simd-threaded.jsep.mjs and .wasm in spanish-runtime-v01 | Existing URLs preserved. Initial setup needs CDN availability. |
| Whisper Tiny | Hugging Face onnx-community/whisper-tiny configuration, tokenizer, preprocessor, generation config, quantized ONNX encoder and merged decoder, Transformers browser cache | Requires complete initial download. Weights are not duplicated in the shell. |
| Speech output, mic | OS local es-MX and en-US voices, MediaRecorder, AudioContext, permission | Voices and device permissions must exist. No network voice fallback. |
| Memory and preferences | localStorage for conversation, phrases, lessons, rate and auto-send | Plaintext origin storage, no sync. Exports contain memory, vocabulary and lesson positions, not model files or device settings. |

No new model, app package, telemetry, account or paid service. Playwright is CI-only. No production service calls for inference were added. Initial downloads reveal normal network metadata. External modules execute with page privileges, some upstream URLs are mutable, and build actions still use version tags. No comprehensive dependency vulnerability scan, immutable upstream integrity proof or security certification. The app uses plain text output, but prompt filtering cannot guarantee trustworthy model answers. The [shared origin](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API) permits sibling Pages scripts to access localStorage. The application path is not an isolation boundary. Conversation clearing cannot erase downloaded backups, every paraphrase in legacy vocabulary, or stale state in other open tabs. Close other tabs before restore or erasure. The sensitive-word filter is deliberately limited. Avoid entering secrets. Real browser storage eviction can remove code, weights or progress. Export regularly and reconnect to refill lost assets. Never clear all site data as an upgrade step.

## Performance

Alternating baseline and RC2 in three fresh Node 24 processes each, same 100-turn warmup and 101 measurements per process. Median of the process medians. Model response stubbed. Memory figures are single heap snapshots per process, subject to garbage collection.

| Measurement | RC1 | RC2 |
|---|---:|---:|
| First general postings build, ms | 139.09 | 141.32 |
| Warm corpus lookup, ms | 0.009 | 0.009 |
| Curated retrieval, ms | 0.726 | 0.031 |
| Send with simulated completion, ms | 2.837 | 1.415 |
| Final prompt characters, not tokens | 1,615 | 1,257 |
| Heap snapshot range, MiB | 26–34 | 18–26 |

Curated search keys are now computed once. Prompt assembly avoids duplicate memory ranking and repeated instructions. The initial postings cost remains and can interrupt a first query. No proven cold startup gain. No real end-of-speech, first audio, tokens per second, CPU, GPU, battery or sustained memory readings. The current silence setting alone waits about 2.4 seconds after detected speech. Reducing it without beginner pause tests risks cutting off answers.

[Final Release regression](https://github.com/Crking92/Spanish-Companion/actions/runs/50727693206) and [final browser, speech and deterministic checks](https://github.com/Crking92/Spanish-Companion/actions/runs/50727693282) both passed on the exact executable revision above. Chrome warm DOMContentLoaded medians over three process restarts were 59.3 ms RC1 and 60.8 ms RC2. Single cold observations were 344.5 and 52.3 ms in fixed order, highly sensitive to runner warm-up. RC2 real Whisper initialization took 2.756 s online and 2.103 s offline in this run, with no matched RC1 speech timing. Earlier RC2 timings varied. Measurements apply to Linux CI only.

## Files and release procedure

- index.html and sw.js contain the runtime changes. No vendor, model or data files changed.
- tests/audit.cjs, tests/resilience.cjs, tests/audio.cjs and tests/measure.cjs cover the deterministic tests and measurements. tests/browser.py, tests/voice-probe.py and tests/model-probe.py contain the separate browser evaluations.
- .github/workflows/release-regression.yml, sc-audit.yml, local-ai-runtime.yml, fsrs-candidate.yml and corpus-candidate.yml govern testing and artifact staging. RELEASE-1.0.md is this report.

### Physical acceptance on both iPhone 16 Pro and iPad

Use an isolated HTTPS test origin serving the audited tree, with explicit owner permission for any preview publication. GitHub branch pages show code. The production bookmark continues to load RC1 until approval. An isolated origin requires its own downloads and cannot see production data. Test with fictional data. Do not paste backups into issues or logs.

- [ ] Confirm the RC2 heading, voice availability, readable controls in portrait and landscape, large text and VoiceOver. Try both Safari and the browser used daily.
- [ ] With Wi-Fi, load microphone and default 0.5B AI. Record time to ready. Check both languages. After setup, close all tabs and quit the browser. Disable Wi-Fi and cellular, reopen from the exact bookmark, load both engines, ask a new open question and verify the AI indicator. Repeat twice.
- [ ] Speak for at least 20 minutes. Include quiet pauses, noise, a 30-second recording, Spanish and English turns, corrections, a topic change and stopping while thinking or speaking. Background, lock and resume. Confirm microphone indicator turns off and no delayed replay or duplicate turn occurs.
- [ ] Measure ten turns from final syllable to displayed answer and first audible output. Note missed words, clipped pauses, echo, battery change, heat and voice failures. Use a stopwatch without retaining recordings.
- [ ] Check a greeting, order with sí, contrast, an unknown preference, a correction, a retraction, and a new subject. Rate relevance, bilingual accuracy, unsupported claims and repetition separately from routing.
- [ ] Try each level with an unaided answer, alternative, hint, reveal and Just chat. Revisit after 24 hours and one week without a hint. Check progress and due dates. Do not treat transcript matches as pronunciation grades.
- [ ] Export fictional progress, reload, restore, correct, forget, clear and restart. Confirm unrelated vocabulary survives. Try a malformed backup. Check the optional 1.5B only in a separate text-only session if desired.
- [ ] On an isolated test origin check upgrade from RC1 with saved state and both caches. Reconnect and reload after an interrupted download. Do not clear production storage.

### Approval and rollback

No action is needed to roll back this audit. Main remains unchanged. Hold stable until the owner accepts both devices and reviews real Qwen output. After approval, verify main has not moved, review the comparison and merge via a reviewed PR with a merge commit. Keep the same repository, Pages source, path and model IDs. Confirm Pages reports the approved revision. Close old tabs before testing the updated worker. A stable version label requires a separately checked version change.

If a deployed merge must be reversed, create a repair branch from the current main, run `git revert -m 1 MERGE_SHA` using the actual merge commit, rerun the original regression and review the reversal through a PR. If a squash was used, revert the squash SHA without -m. Avoid resetting main or deleting caches. Confirm the restored app and worker match the baseline when there were no other intervening changes. Reopen online to pick up the previous worker. Browser-local modifications do not roll back with Git. Export before upgrading and restore only a trusted backup if necessary.
