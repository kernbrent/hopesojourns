# Biblillion Mission Journey Passport

Original Hope Sojourns common-knowledge discovery game; no Krillion code, art or question sets are reused. Brent authorized public production release on December 3, 2026. The normal node cloudflare/build-test-site.mjs artifact includes /biblillion/, Resources navigation and the authenticated insights dashboard. Publish the same artifact to test and production, with isolated data and migrations. The historical test-only notes below describe earlier iterations and are superseded by this authorization; see the living developer guide for current release procedures.

Choose one of nine destinations. Correct answers press destination-specific ink stamps onto a passport. Seven stamps earn 150 bonus points. A completed current-bank round also earns a score-based travel reward (0/25/50/100/150), up to 1,000 total points. Skips reveal discoveries without stamps. Points and badges have no cash value or trip credit. Clear spelling mistakes receive full points and show the canonical answer; ambiguous names require confirmation.

The bank has 99 active prompts and 286 archived prompts (385 total), with reviewed canonical answers and aliases. Every round has three Bible/faith, two geography/travel and two care prompts. Seven daily questions form a 14-day deck using America/Chicago dates. Most active prompts accept 10+ distinct answers; every care prompt accepts at least 20. The everyday-needs example accepts 31 ideas, including clothes, shelter, warmth, cooling, shoes and coats. Food earns 35, love 85 and someone to talk to 100. These are editorial game scores, not measured rarity or rankings of human needs. Practice and daily progress remain separate. Legacy questions and scores restore unchanged. Bank 2026-11-25.4 retains .3 daily schedules for saved rounds. Browser localStorage and a scoped 180-day cookie allow account-free resume.

## Content and scoring

Bible answers have Scripture support; geography and care answers have clearly labeled background sources and original notes. friendly-bank.js and mission-bank.js define regular prompts; country-areas.js snapshots UN M49 country/area data. The free starting clue supplies one familiar answer. Community and belonging accept job, church and family for 35 while existing specific discoveries retain their higher points. Care-only possessives and everyday phrases count as equivalent wording; negative phrases are not typo-corrected into positive answers. Adding words alone does not earn more points. Unknown wording may still be valid. Staff can select regular/all/archived questions; non-Scripture devotional starters require a Bible passage chosen by the editor. See docs/content/biblillion-question-review.md for verification. The 35/50/65/85/100 point bands are editorial familiarity estimates within a prompt, not measured popularity or spiritual importance. Every prompt has a featured 100-point discovery. Add precise scope, accepted answers, references and collision-free aliases before changing a bank; bump BANK_VERSION when answers or scores change.

## Automatic anonymous statistics

Every new answer, skip and timeout is reported automatically without a sharing toggle or account. Payloads contain canonical results and round/destination metadata, with random event/round IDs; no raw guesses, names, emails, reflections or persistent player identity. reportingVersion=2026-11-25.auto1 identifies new reports without fabricating a consent choice. Existing opted-in queued payloads retain their original shape/signature. A bounded queue retries idempotently after connectivity returns; fetch omits credentials and uses keepalive. Clearing progress aborts pending requests and drops queued reports while preserving already recorded anonymous statistics; new play still reports automatically. Earlier unshared answers are not backfilled. Existing migrations 0074/0075 suffice. Detailed answers expire after 180 days; anonymous summaries/aggregates remain.

In test MMT, People & ministry > Biblillion insights requires Contacts read. Contacts edit permits private drafts. Staff can filter trends, inspect the bank, review recent anonymous rounds and download editable devotional starters. Saving never publishes or emails. Review Scripture and interpretation before use. Choice percentages reflect recorded answers only and never automatically alter editorial scores.

## Local checks

Use bundled Node. Set BIBLILLION_PREVIEW_PORT=4196 and run tools/start-referral-preview.cjs for the isolated fixture server. Open http://localhost:4196/biblillion/ and http://localhost:4196/admin/biblillion/. External providers are blocked; never upload the fixture database.

- node --test tools/biblillion.test.mjs tools/biblillion-analytics.test.mjs
- node tools/check-biblillion-automatic.cjs: offline recovery, duplicate prevention, reset and automatically recorded MMT totals.
- node tools/check-biblillion-common.cjs: practical/relational answer scores, step labels, mandatory timer controls and regular/archive library.
- Worker: npm test -- --run, type/environment checks and test dry deployment.
- node tools/check-biblillion-passport.cjs: game, resume, spelling, stamps, celebration, consent, MMT drafts and mobile layouts.
- powershell -ExecutionPolicy Bypass -File .\Check-Color-Palette.ps1

## Test-only build and release

node cloudflare/build-test-site.mjs --biblillion-test creates site-dist-biblillion-test. Runtime game files become /biblillion/, with TEST PREVIEW, no-store/noindex headers and an output-only Resources link. Test MMT gains the private dashboard. Normal builds exclude game and dashboard. Canonical production navigation is unchanged. Colors use shared /styles.css tokens.

node tools/serve-biblillion.cjs --test-build previews the artifact at http://localhost:4195/biblillion/. node tools/check-biblillion-test-release.cjs verifies Resources navigation and exact runtime asset hashes; set BIBLILLION_TEST_ORIGIN to the canonical test URL after release.

Deploy only to hopesojourns-test Pages, branch codex/test-admin-portal. Apply migration 0074 only to test D1 and deploy only the test interest Worker. Upload private guide HTML only to test guide R2. Production Biblillion API routes return 404. Production deployment needs separate authorization.

## Stamps, pace and balanced questions

question-settings.js retains legacy difficulty metadata. Current rounds use only the 100 active easy-entry prompts. The three earlier banks retain their schedules, answers and scores. The previous balanced bank also retains its travel reward; original 14/210-question banks retain their 850-point maximum.

timer.js enforces 25 seconds of active play per question, pauses for hidden tabs/open help/privacy dialogs, saves remaining milliseconds and treats expiry as a zero-point missed discovery. There is no untimed option or timer-off control. Restored old untimed rounds become timed. Everyone reaches the chosen destination after seven questions, even with misses; the answer score determines the travel tier, including a layover for low scores. Migration 0075 already provides timeout counters; this revision requires no new schema. Analytics preserve legacy event signatures.

passport.css and passport.js draw distressed inline SVG customs-style stamps and a brief press animation. rewards.js defines the five travel tiers and shared server bonus calculation. Celebrations occur once at round end; high tiers use finite confetti. Reduced motion keeps static emblems/stamps. Run node tools/check-biblillion-fun.cjs for the timer, stamp and tier acceptance checks.

The passport now has an American-style navy/gold cover, original eagle/shield engraving and a cream visa page. Seven faint number watermarks replace outlined placeholders; each fades out as its stamp lands. Shared passport-navy lives in styles.css with its palette documentation. Listen, Learn, Pray, Notice, Care, Serve and Arrive remain visible alongside the passport, with the current step highlighted. Each earned stamp includes its corresponding step label beneath the date. Visa-page stage/result descriptions also remain available to screen readers.

## Open-ended answer checks and timer extensions

Selected open-ended prompts use Cloudflare Workers AI after local curated/spelling checks. See open-ended.js for the allowlist. Factual questions are unchanged. Test-only migration 0076 stores editorial reviews, immutable scoring receipts and a 100-call UTC-day inference budget. AI scores are provisional 35/50/65; MMT Contacts editors can approve/reject and assign future 35/50/65/85/100 points in Answer review. Existing receipts/scores are preserved. No paid fallback; 2.8-second server check deadline. Current free allocation is account-wide: monitor other account AI usage too. Unfamiliar short answers are disclosed as sent for checking and private editorial review; do not enter contact details.

The 25-second clock adds up to five seconds for distinct unrecognized answers longer than four non-space characters, capped at 15. Repeated answers add nothing. Typing before zero grants one three-second cushion without further bonuses. The clock continues during checking and honors an answer submitted in time. Run tools/biblillion-timer.test.mjs, Worker test/biblillion-judge.test.ts and tools/check-biblillion-judge.cjs.

## Shared question history and daily renewal

New browser-history-v1 rounds share a browser-local seen-question cycle across Daily and Practice, including skipped questions. Displayed slots are saved; future dealt slots do not count. All 100 regular prompts appear before repeats; the topic mix can vary at the end of the pool. Completed daily games renew on the next Central-time date; unfinished older games offer an explicit replacement invitation. Existing current-bank saves migrate without changing displayed questions; older bank schedules remain compatible. Previously discarded games cannot be reconstructed. Clearing browser progress also clears history. Automatic result payloads may contain the current-bank selection marker; the Worker validates active IDs and keeps legacy schedule/signature checks for unmarked events.

All active care prompts and the open-ended travel allowlist use AI for unmatched safe answers, including spelling ambiguities and normal punctuation. Responses distinguish AI, cached and editor decisions. Prior pending non-valid judgments can be rechecked under policy flex2. Existing editor decisions and earned receipts remain valid. Run tools/biblillion-history.test.mjs and tools/check-biblillion-history.cjs. Local changes await release approval.

## Scripture and continent additions

100 active prompts / 386 catalog entries. friendly-number accepts 26 source-backed numbers in digits or words. Existing color and miracle prompts are broadened rather than duplicated; miracles include both Testaments. Leviathan and Unicorn earn 100 each; Unicorn and translation-specific colors use explicit KJV sources. The original “Name a continent.” question is retained; the hint mentions continental groupings, with extra accepted names and context left as discoveries, including separate Oceania, Pangea/Pangaea, America, Eurasia and Zealandia. Existing fixed daily decks exclude the appended number prompt so prior schedules remain stable; personalized browser-history games consume all 100 active prompts before repeating. Local additions await release approval.

## Adventure release

New rounds use journey-v1, latest-answer risk choices, an animated route, themed selection without dropping questions, original reflection moments, destination phrases, local 60-postcard journal/PNG downloads and device/copy/email friend invitations. Only final answers are recorded. Test migration 0077 adds database editorial cloud rankings and per-question hashed browser contributions; public cloud frequencies replace editorial weights at 25 contributors. See the developer guide for privacy and compatibility details. Run tools/biblillion-adventure.test.mjs and tools/check-biblillion-adventure.cjs plus existing regressions. Release is authorized to test only after validation. Companions and cooperative group play are deferred.

## Mobile focus and scoreboards

Next now banks the tentative score and advances; ReTry gives it up and resumes. Secondary game content uses real disclosure buttons; timeout continuation is highlighted and questions focus the answer field. Mobile uses a compact route/score strip with a passport dialog. Bubble clouds center their largest weighted circle in a stable non-overlapping scatter. Personal best-five scores persist separately from postcards; global posting is optional and derived from server-recorded complete journeys with a round-specific private proof. Migration 0078 adds leaderboard/name-review storage. Unreviewed names appear as Traveler until a Contacts editor approves them in MMT Player names. Run mobile unit/browser checks plus the updated adventure check and Worker regressions. This revision is local and uncommitted; no release is authorized yet.

## Opening preview

opening.js/opening.css provide the silent 11-second destination/scoring/passport sequence, with Skip intro, Pause/Resume and Play now. Reduced motion uses a static overview. Automatic display is once per Central-time day via hs-biblillion-opening-v1 and bypasses unfinished journeys in either mode; Help > Watch the opening replays without changing game state. Demo scores come from the curated bank, and nothing from the preview is reported to MMT. Run tools/biblillion-opening.test.mjs and tools/check-biblillion-opening.cjs (also --webkit) plus existing game checks. No schema or backend change. Test-only release is authorized after validation.
