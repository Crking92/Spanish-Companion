# Spanish Companion 1.0.0 RC2.4

This is a test candidate based on RC2.3 at eaf351ba745f8948869abcd5ac5d58a62268b50e. Stable 1.0 remains on hold. The preserved Work GPT audit is on intelligence-baseline-rc2. This change leaves the release URL, service worker, model identifiers, model caches, review scheduler, lesson sequence, progress keys and backup format in place.

## What changed

- Follow-up translations can use the learner's last sentence. Meaning questions and replay requests use the companion's reply. A slow repeat affects only that playback. Short corrections can retain the preceding translation or definition request.
- Specific requests reach the language tools or the model before general help and identity rules. Asking for help during an order keeps the waiter at the current step.
- The local model receives up to three recent exchanges, a shorter instruction and the current question last. A length estimate limits older turns. A long prompt can still reach the model's 1,024-token limit. Prior personal remarks require a relevant request. Explicit subject changes clear the active conversation context. They leave saved facts available for explicit recall.
- The selected local voices can be changed under Extras & settings → On-device voices. Automatic keeps es-MX and en-US. The two preference keys are separate from progress. A missing selected voice falls back to the local default locale if available. No online speech fallback was added.
- After automatic send, “I heard” shows the last recognized line. Edit message pauses hands-free and prepares a draft. Sending an edit adds a new turn. The earlier sent message remains in ordinary local history, subject to the existing correction and deletion controls. The preview line has no separate transcript store. Private backups still need to be kept private.

## Evidence and limits

Run from the repository root with Node 24.

~~~sh
node tests/regression.cjs
node tests/audit.cjs
node tests/resilience.cjs
node tests/audio.cjs
node tests/context.cjs
node tests/continuity.cjs
node tests/voice-options.cjs
node tests/measure.cjs
~~~

The 32 targeted cases in context.cjs were written against RC2.3 before the fixes. RC2.3 passed 7 of them. The candidate passed 32. The cases include simulated model responses and request inspection. This measures regression coverage for selected issues. It cannot measure general conversation accuracy. The additional continuity checks were written during development. The existing audit covers 64 cases. The speech suites use simulated voices, input and callbacks. The browser workflow tests the app shell with the server stopped and no model weights.

## Device checks before stable approval

Keep the existing bookmark. Before any approved rollout, export the current progress backup and keep it private. Never clear website data. After an approved deployment, reopen online until the title shows RC2.4. Load the microphone and the default 0.5B model. Check both languages with Test voice.

1. Say “I’m thirsty”, then “How do I say that in Spanish?” Expect “Tengo sed.” Say “And hungry?” Check the next expression and its meaning.
2. Say “Practice ordering tacos”, “Dos tacos”, “No entiendo” and “Sí”. Check that she explains toppings before moving on to drinks. Try “Say it again slower.”
3. Ask a new open question, such as “My bus is late and the restaurant closes soon. What should I tell my friend?” Then say “Make it sound more casual.” Check the transcript, reply source, Spanish and English independently. Try the same question typed if the transcript was wrong.
4. Test a fictional name, correction, retraction and unrelated vocabulary review. Check automatic playback, stopping, editing, backgrounding and resuming. Repeat after a cold offline restart. Follow the longer iPhone and iPad acceptance checklist in RELEASE-1.0.md.

A GitHub branch link displays source. It does not install the candidate. If a test deployment must be rolled back, use a reviewed revert of the release merge, restore the RC2.3 files and reopen online. Preserve browser storage and model caches. Reverting app files does not reverse changes to local data.
