# Hope Sojourns developer guide

Version 5.61

Last reviewed: December 29, 2026

## Finance dashboard income breakdown

The authenticated /admin/finance/records summary includes gross_giving, net_giving, journey_payments, other_income, income and expenses. The read-only SQL aggregates all records matching existing filters, not just the displayed page; internal transfers are excluded. Gross giving remains the recorded charitable amount. Net giving allocates actual receipt cents to charitable portions proportionally when gross is known, otherwise up to the recorded charitable amount. Non-charitable trip payments and linked journey fees are separate from other income. These three net buckets reconcile in cents to total income. No schema, ledger or charitable classification changes are made. Deploy the Worker before the versioned finance page assets.

## Consolidated CSM and HS portal

Session metadata and server routing both use src/portal-features.ts for the consolidation flag. Explicitly enabled production sessions must report consolidated_portal=true, otherwise mounted CSM pages redirect to the HS People screen and the shared CSM navigation is hidden. The original CSM controller tolerates legacy sidebar links being replaced by the shared sidebar. Validate the authenticated session in both test and production modes and open /admin/csm/#/giving; the Pull recent PayPal activity button must remain visible and send a CSRF-protected request to /api/interest/admin/csm/paypal/sync. Use a simulated provider response during verification. Preserve the current deployed Worker bundle/settings and Pages asset manifest when releasing this correction so later grant-tracker and public-site changes are retained. No schema or business-data change is required.

The consolidated portal is approved for test and production on December 14, 2026. CSM, Hope Sojourns, and Ministry Finances share one sign-in and expandable navigation. Contacts and inboxes retain their existing boundaries. Bank connections remain off until Brent explicitly requests connection.

Test uses only the isolated test Worker, test D1 namespaces and test upload bucket. Production uses hope-sojourns-interest-production and the private ConsolidatedCsm entrypoint on the existing christian-steps-admin-api Worker. That entrypoint delegates identity to ConsolidatedIdentity; public CSM requests retain their original CsmIdentity authority. A browser cannot select the private authority through headers or URL parameters. CSM membership, finance permissions, CSRF and same-origin checks still apply.

The original CSM operations and bookkeeping tables are preserved in csm_ops_ and csm_books_ namespaces inside HS production D1. Both the previous CSM API and the mounted CSM application use these same tables after cutover. Original CSM database bindings remain retained for rollback, and the original databases are not deleted. Existing CSM attachment keys continue to use christian-steps-ledger-attachments-production. Payment-provider bindings, production secrets and ministry-delivery integrations remain on the existing CSM Worker. No test business records, credentials or uploaded files are copied into production.

Migrations 0079 and 0080 add the namespaced CSM schema, shared finance views, assignments, bank review and audit tables. Migration 0081 preserves personally received Check/Cash records, their evidence, movements, history and exception metadata. Migration is rehearsed against private production snapshots and every source CSM value is compared after restoration; triggers are restored after historical import. Native D1 export cannot handle the HS search virtual tables, so the private backup uses schema/row snapshots plus a verified SQLite restoration, including FTS content. Freeze live writes and scheduled jobs before taking the final cutover snapshots.

The original deployment is archived privately under Documents/General/Website Backups/HopeSojourns/2026-12-14-before-consolidation, including production Pages ID, Worker versions/bundles/settings, all three database snapshots, a restored HS SQLite backup, prior source archive, private guides and checksums. The rollback instructions identify the previous Pages deployment and both Worker versions. Before rollback, pause writes and take a new snapshot; reconcile any post-cutover writes into the legacy databases before restoring the old CSM Worker. Never overwrite current data with a pre-release snapshot merely to revert application code. Uploaded-file buckets and old databases must not be removed.

Shared finance entries retain original source IDs, gross, fees and net amounts. Assignments scope HS/CSM visibility; JBB and other partner balances use net receipts and recorded payouts. Imported bank rows require review and exact matching before they affect reports. Internal transfers do not create a second donation. Original donor restrictions remain recorded, and reassignments/corrections retain audit history.

## Public Biblillion release

Brent explicitly authorized the December 3, 2026 production release. This supersedes the historical test-only restrictions below. The normal site-dist artifact now includes the runtime allowlist at /biblillion/, its Resources menu link and /admin/biblillion/. Public builds use BIBLILLION and the normal Hope Sojourns title, without prototype labels or game noindex metadata. The optional --biblillion-test build remains a labeled, noindex review artifact. Deploy the same normal artifact to test and production.

The Interest Worker accepts Biblillion routes in the named test and production environments. Authentication, Contacts permissions, CSRF, origin/rate checks, immutable answer receipts, server scoring and name moderation remain enforced. Apply migrations 0074–0078 separately to each environment; production required all five and test was already current. Use Cloudflare D1 Time Travel recovery before migration; do not export or copy business data between environments. Production receives its own BIBLILLION_AI binding and the same existing bounded answer-check policy (100 calls per UTC day, no retry or paid-provider fallback); general Knowledge AI budgets remain disabled. Each environment has independent game records, review queues, names and scores.

Run all Node game regressions and Athens queue tests, Worker tests/type checks, environment isolation, both dry deployments, the palette checker, the public catalog builder and the allowlisted site build. Verify exact public asset hashes, successful cloud/scoreboard reads, rejection of unauthenticated MMT access, game navigation and an actual seven-question browser journey. The public repository must exclude private guides and local QA output. Upload identical final private user/developer HTML to their respective isolated guide buckets on release.

## Athens ministry interview collection

The Athens branch of destinations-public.js lazy-loads trips/athens/ministries.js after rendering public CMS content. The module adds the invitation and interview collection, loads its scoped ministries.css, and reads interviews.json. The same branch supports /trips/athens/ and /destination/?destination=athens. Other destinations retain their existing behavior. The manifest contains collections with ministry identity, city/country, recording date, poster, full-interview YouTube ID, and ordered question records with IDs, full questions, durations and caption-review status. Add only verified interviews; no fictional ministry groups are shown. The selected group opens and the others collapse when an episode is selected.

interview-queue.mjs owns the provider-independent countdown. Only matching ended events for questions before the final question schedule continuation. Selection, replay, cancellation, disabled automatic advance and page exit invalidate a pending timer. The final question and full interview never advance to another ministry. The YouTube adapter uses the official iframe API with youtube-nocookie.com, origin, native controls and caption preference; the first playback requires a viewer action. Automatic-playback rejection leaves a Press Play instruction. External Volume and Mute/Unmute controls call the official iframe or native media API; a 500 ms read synchronizes built-in control changes. Page-local sound settings survive media selection. Destroy/pagehide clears the synchronization timer. Phones and tablets retain device volume controls. All nine edited videos are public on the Hope Sojourns channel (UCOD5ESemVtbar5PeN79CO5g), with timed English captions; interviews.json stores the verified IDs. Question videos retain unique Scripture endings and the World English Bible explanation.

The loopback-only tools/serve-athens-ministries.cjs server on port 4286 serves allowlisted public files, a saved public destination response and explicitly mapped finished local MP4 files with HTTP range support. It injects local media URLs into the manifest response only for this preview. Native media URLs are accepted only on localhost/127.0.0.1 and are never published in the manifest. The server has no write routes and serves no portal, private guide or secret files. Preview fixture files remain under ignored outputs. This Athens feature requires no backend schema or private data changes. Set ATHENS_PREVIEW_YOUTUBE=1 and ATHENS_PREVIEW_PORT=4287 to check real YouTube playback locally.

Validate with node --test tools/athens-interviews.test.mjs, the color-palette checker, tools/build_knowledge_site.py and cloudflare/build-test-site.mjs. node tools/check-athens-interviews.mjs reports missing media/caption readiness; add --release to fail the release gate until all nine YouTube IDs and nine caption reviews are complete. Browser review must cover five-second advance, cancel, final-question stop, manual selection, disclosure, keyboard focus and mobile overflow. YouTube upload/publishing requires explicit authorization separately from website release. Keep the full question and speaker context below the player when adding more ministries.

Prayer Portal access-request and My account gender selectors have exactly three choices: male, female and undisclosed (Prefer not to say). New API submissions reject another; empty strings remain accepted for older optional-field clients. Existing blank or retired profile values display Prefer not to say in the editor and become undisclosed only when the user saves. No existing demographic data is automatically rewritten. Resource audience controls now offer male, female and undisclosed; new resources cannot select another. Existing resources retain any retired another restriction during edits, preventing an unchecked removed control from widening visibility. Resource access continues to match stored gender values exactly. Legacy audience metadata is labeled Legacy restricted audience.

## Public walkthrough and preparation handoff

The public /mission-journey/ build entry contains the walkthrough, seven original preparation days, download, privacy/reset controls and versioned browser resume. Its first-party cookie now uses Path=/mission-journey/ with SameSite=Lax and Secure on HTTPS; reflections stay in browser storage. No sign-in, cross-device identity or passive tracking is introduced. Shared script.js navigation includes the Resources entry and a single invitation for /trips/* and /destination/; a scoped observer reattaches the invitation after dynamic main-content replacement. /trip/index.html retains a separate invitation within the public trip article. Homepage, Interest and About Us have static contained invitations. Future public trip/destination pages must retain the shared template rule in AGENTS.md. Public pages use the November 24 mission cache revision.

Migration 0073 creates mission_preparation_requests and expiring hashed rate-limit counters. POST /api/interest/public/mission-preparation requires the same Origin, bounded JSON, a UUID request key, valid email, explicit outline consent and the dated consent version. Optional profile sharing and contact permission are distinct booleans; only allowed name/city/church/interest fields are stored. Game answers, preparation checkmarks and private notes are excluded. No contact is automatically created or linked from unverified email. Email-only successful requests stay out of the profile-review list. Limits allow 10 new requests per IP/hour and three per email/day; exact idempotent retries reuse one immutable outbox message. Changed-key reuse is rejected. The server imports the same outlineText used for the download, preventing content drift.

The existing inquiry_emails outbox and deliverInquiryEmail deliver the immutable outline through the configured Resend provider. Redirects are never followed. Existing atomic claims, stable provider keys and 23-hour uncertainty guards apply; test captures without outbound mail. The public response distinguishes sent, captured and unconfirmed/failed delivery without erasing a saved profile. Production RESEND_API_KEY is already configured; no new secret is introduced. MMT Inbox routes preparation profiles and email issues to /admin/discovery/#preparation. GET /admin/mission-preparation returns 50 permitted review entries per page; POST /:id/review and /:id/retry require Contacts edit and CSRF. admin/mission-preparation.js displays only safe text and consent metadata. Mark reviewed does not create a contact or grant outreach permission. Failed email-only requests appear solely for operational delivery review.

Validate mission-preparation tests, the complete Worker suite, TypeScript, isolation, both dry builds and the static asset/catalog build. tools/check-mission-journey.cjs exercises public links and both destination templates, browser resume, all preparation days, download, email-only and shared-profile capture, MMT visibility, reflection exclusion, mobile layout and Resources keyboard behavior. The local fixture remains isolated on localhost:4193; private review output is ignored. Apply only pending migrations 0072 and 0073 independently in test and production. Publish the same site-dist build to hopesojourns-test and hopesojourns, and deploy both Worker environments. Upload identical final private user/developer guide HTML to the separate guide R2 buckets through authenticated routes. No business data, sessions, uploads or environment secrets are copied.

## Interest referral source and local homepage review

Migration 0072_interest_referral_source.sql adds nullable referral_source and referral_detail columns to interest_submissions and a contact_referrals view over accepted inquiries. The source uses seven stable values from src/referral-sources.ts; detail is bounded to 240 characters and requires a source. Existing records remain NULL without invented attribution. The linked contact sees the same authoritative saved answers as dated referral history; do not maintain a second copy that could diverge. Deleting an inquiry removes its projected contact entry. source_page remains the independent technical referring URL.

The public interest form serializes referralSource and referralDetail, renders tailored optional follow-ups and clears stale details after category changes. Server validation rejects unsupported source values, invalid types, orphan details and excessive lengths. Fingerprints include supplied referral answers while old payloads with no referral answers retain their prior fingerprint shape. The normalized intake payload retains answers during duplicate review; acceptance writes the inquiry once, rejection does not attach contact history, and review replay cannot duplicate an entry.

src/admin.ts exposes referral fields on submission list/detail and contact submission history, plus a contact referrals collection. src/inquiries.ts returns source, label and detail. The existing Contacts permissions and authentication apply. admin/admin.js, admin/inquiries.js and admin/interest-review.js display escaped text and source-inquiry links without adding editing or permission flows. The changed scripts and public form stylesheet references receive the November 24 referral cache revision. Regenerate the public knowledge catalog after changing the form HTML. No homepage production file is changed.

Run node tools/start-referral-preview.cjs for http://localhost:4193/interest/, http://localhost:4193/admin/#requests and the homepage concept at http://localhost:4193/. The server uses .tmp/referral-preview.sqlite, forces test email capture, blocks external fetches, serves only allowed static file types and rejects unsupported writes. The fixture staff session is local only. data-local-interest-api-base overrides the traditional port 8787 form-service fallback only for local hostnames; the preview injects /api/interest. Public production configuration is unchanged. The homepage invitation is injected by tools/referral-preview.ts and styled by preview/mission-homepage/home.css; both the invitation and One Step Beyond preview remain outside publicEntries.

Validate referral-source, interest-review, inquiries and index tests; run the full Worker suite, TypeScript, environment isolation, test and production dry builds, the public static build and palette check. node tools/check-referral-preview.cjs verifies the complete local form-to-MMT flow, optional prompts and clearing, attribution displays and mobile homepage concept. QA images and private guide renders belong in ignored outputs/referral-source-qa and outputs/referral-source-docs. Apply migration 0072 independently to test and production only in a separately authorized release; do not copy data or deploy this local fixture server.

## Mission Journey local prototype

The buildless /preview/one-step-beyond/ route contains index.html, game.css, game.js, content.js and state.js. It is excluded from the explicit publicEntries build list and has no homepage link. Run node tools/serve-mission-prototype.cjs for http://localhost:4192/preview/one-step-beyond/. The loopback-only read-only server serves an exact asset allowlist, rejects writes, and never serves guides, source, authenticated APIs or live integration routes. Run node --test tools/mission-prototype.test.mjs, node tools/check-mission-prototype.cjs (bundled Playwright and installed Chrome), and the palette check. QA captures are under outputs/mission-prototype-qa/.

Versioned localStorage hs-one-step-beyond-v1 stores chapter choices, completion, active preparation day, seven checkmarks and optional reflections. A SameSite=Lax first-party hs_mission_progress cookie, scoped to /preview/one-step-beyond/, holds a compact progress checkpoint without notes or contact fields; Secure is added on HTTPS. Both have a rolling 180-day lifetime. Restore validates version, allowed choices, chapter bounds and timestamps, preferring the newest valid record. Cookie-only mode preserves progress without reflections; blocked storage reports that progress is temporary. Reset removes only this feature storage and cookie. Same-origin tabs receive storage updates. No user identifier or account exists; progress does not follow another device. Production must set the final route cookie path deliberately.

Email delivery and MMT ingestion are intentionally simulated for local review. The complete seven-day outline downloads as text. The email form requires an outline-only consent; a separate unchecked sharing opt-in enables optional name, city, church and interest fields and a separate contact permission. Preview uses textContent, shows exact email contents and supplied profile fields, and performs zero network writes. Profile payloads exclude game answers, daily progress and private reflections. Contact details stay in screen memory, outside persisted state, and disappear on navigation or reload. Before a future release, implement validated server endpoints, rate limiting, consent audit and transactional delivery, contact duplicate review and appropriate MMT permissions in isolated test/production environments. Do not expose MMT credentials or treat an unverified email as proof of identity. No live integration, database migration, deployment configuration or existing prayer trivia code was changed by this prototype.

The Prayer Challenge adds migration 0020_prayer_trivia.sql, src/trivia-questions.mjs (versioned, stable question/choice IDs and server-only answer keys), src/trivia.mjs (authenticated API), and public/trivia.js (accessible game UI). GET /api/trivia returns personal completion/resume summaries; GET /api/trivia/leaderboard?round=1|2 returns at most 100 active full-member results without emails or user IDs. POST /api/trivia/start accepts round and display_name; GET /api/trivia/attempts/:id resumes an owned, unexpired attempt; POST /api/trivia/attempts/:id/answer accepts question_id and choices keyed by part ID; POST /api/trivia/attempts/:id/abandon discards an unfinished attempt. All writes inherit origin/CSRF validation and recheck account access. Server-generated Fisher–Yates orders are independent per attempt. Keys, explanations and sources are withheld until submission. Sequential validated answers update a revision-guarded attempt; final completion and server-calculated ranking insert share one atomic transaction. Exact answer retries are idempotent. Only the first completed attempt per user/edition/round ranks; later completions are practice. Each round is 100 points, with 5 per Rhoda part. Incomplete attempts never create results or return scores; resume expires after 24 hours. A new start removes that user’s older unfinished/expired attempts. Round 2 requires a completed round 1, whose score survives abandoning round 2. Account deletion removes attempts/results; suspended and provisional accounts cannot play or appear on leaderboards. The current edition is prayer-challenge-1; version it when changing scored content. Browser reloads retain session and offer resume, while in-portal navigation confirms abandonment. No external research request occurs during gameplay. Include trivia.js in the static allowlist and both tables in health readiness. Run npm test against both D1 and Durable SQLite adapters, npm run check, palette validation, local browser QA and both deployment dry runs. Release only with explicit approval to prayer-test.hopesojourns.com and prayer.hopesojourns.com; preserve independent data.

Migration 0019 adds stored_size and storage_encoding to attachment metadata, backfilling existing files without rewriting objects. New non-audio uploads of at least 1 KB are gzip-compressed only when at least 5% smaller; audio remains unchanged for native seeking. size remains original bytes for upload/quota validation; stored_size is actual R2 bytes. Downloads transparently decompress and serve original MIME, filename, bytes and ranges. R2 keys remain private. Existing uploads are not recompressed. Admin GET /api/admin/files supplies global original/stored totals and paged metadata, searchable by filename, prayer title and uploader, with wall/written/audio/archived filters and largest/newest/oldest ordering. POST /api/admin/files/:id/delete requires an active full admin, a reason and DELETE confirmation; it records delete-requested before R2 removal, keeps failed removals listed for retry, and removes metadata plus marks the audit delete after success. If metadata finalization fails after R2 succeeds, retry to finish the operation. Deletion leaves prayer text/history intact and cannot be reversed by restoring a text version. The global Prayer Portal footer states that administrators may remove any item for any reason.

The browser loads public/api-client.js before app.js. It retries transient GET failures once and replaces malformed or non-JSON responses with a readable recovery message. Writes and uploads are never retried automatically, preventing duplicate changes when an acknowledgement is lost. A failed transport alone does not clear the session; expired authentication retains its normal handling. Run the browser API regression tests for malformed responses, transport loss, GET retry and write non-replay.

Prayer wall card footers place audience and update metadata on their own full-width lines. Action buttons keep whole labels, a consistent 44 px minimum height and natural widths, wrapping as complete buttons onto additional rows. Use the shared forest/paper palette and visible keyboard focus; never shrink buttons to fit one row.

## Visitor discovery interviews and insights

The homepage hero uses content-driven height and a responsive action grid so its controls cannot be clipped by a fixed height. Service principles are noninteractive list text. The homepage loads discovery.js and discovery.css; both are explicit public build entries. The browser keeps six enumerated answers in memory until the visitor explicitly consents to share the completed interview. No cookies, persistent visitor IDs, free text, marketing subscriptions, or passive page tracking are introduced. Reloading discards an unsaved interview. Reopening the dialog preserves its in-memory progress. Editing an already shared interview starts a new record if shared again; counts are interviews, not unique visitors.

Migration 0071_discovery_interviews.sql creates discovery_interviews and an hourly rate-limit table. Apply independently to test and production only with release authorization. POST /api/interest/public/discovery stores consented anonymous answers. Reject invalid enumerations, missing consent, and bodies above 8 KB. UUID insertion is idempotent. The database stores the six answers, consent version, timestamp, and optional contact association; raw IP addresses are not saved. An hourly hash of the Cloudflare client IP limits saves to 30 per hour and expires at the next hour.

GET /api/interest/admin/discovery-self uses the existing restricted-path MMT session cookie to check a signed-in account. POST on the same route requires CSRF and uses only mmt_users.hs_person_id for identity. No email, name, or visitor-supplied contact ID can authenticate a visitor. The browser rechecks sign-in before sharing. Shared trip passwords and private trip-account links do not identify visitors for this feature. Without a linked signed-in MMT account the interview remains anonymous. No automatic retrospective matching is performed.

GET /api/interest/admin/discovery returns aggregate answer counts and 50 paged interviews, joining current age range, occupation, and church from traveler_profiles for linked contacts. /admin/discovery/contacts?q= searches existing contacts for authorized staff. POST /admin/discovery/:id/link requires Contacts edit access, CSRF, an existing contact ID or null, and writes an audit event atomically. Staff must verify identity before association; linking does not overwrite contact demographics. Contacts read access permits insights but not association changes. No interview or contact lookup is public.

The private workspace is /admin/discovery/, labeled Visitor insights under People & ministry. Local review: node tools/start-discovery-preview.cjs serves http://localhost:8798/ and its staff workspace using an isolated .tmp/discovery-preview.sqlite fixture, without hosted credentials or outgoing messages. Do not use sample portal access on a hosted server. Run npm run check and npm test in cloudflare/interest-worker, the palette check, the public knowledge catalog rebuild, and the static build. The discovery regression tests exercise consent, validation, duplicate saves, permissions, CSRF, verified association, demographics, audit history, and rate limits.

## Metro Relief developing journeys

Migration 0070_metro_relief_journeys.sql adds published Camino de Santiago and Kilimanjaro destination records and active trip-camino-de-santiago / trip-kilimanjaro opportunities. It creates no dated departure or traveler/financial records. Apply independently to isolated test and production after release authorization. The seed is idempotent and preserves later staff edits. Public routes /trips/camino-de-santiago/ and /trips/kilimanjaro/ use trip.js and destinations-public.js; the destination catalog links to them. Metro Relief’s journeys hub and both detail pages link to /interest/?type=trip&opportunity=trip-<slug> on Hope Sojourns. The existing opportunity loader preselects the journey; submission uses the existing contact review, inquiry, acknowledgment, and follow-up flow. Dates and costs remain pending. Destination images are reused from Metro Relief’s existing journey pages in assets/metro-journeys/.

Local QA: node tools/start-metro-journeys-preview.cjs serves public pages and the real interest route at http://localhost:8787 using in-memory SQLite and no hosted credentials or mail integration. Requests disappear when stopped. Run the metro-journeys, trip-destinations, interest-review, and index Worker tests plus TypeScript and environment isolation checks. Metro Relief uses its normal build and link check; generated WebInOne transfer fragments must accompany an authorized release to metrorelief.org, as well as the metro.careersteps.net source site.

## Mexico City host content and reusable journeys

The evergreen destination at /trips/mexico-city/ and ministry briefing at /trips/mexico-city/gods-kitchen/ describe the partnership for every Mexico City departure. They must not hard-code one departure’s dates, weekdays, or activity counts. destinations-public.js loads overview.js, overview.css and the generated experience.js for Mexico. The overview links to the destination’s actual departures; each retains its own public page and Traveler Portal. God’s Kitchen uses the normal Hope Sojourns navigation and footer with its own source-inspired presentation inside the page.

tools/build_mexico_host_content.py generates experience.js from the reviewed public host briefing and trips/mexico-city/photos.json. Shared destination/portal material uses only the reusable gallery, ministry introduction and proposed-itinerary notice. Never insert the dated briefing’s schedule or optional spending amount into every Mexico City journey. trip/trip.js and journey/journey.js identify Mexico by opportunity_id or Mexico City location; the shared section links to the ministry briefing and captioned destination gallery. Daily schedules remain individual trip_content records.

Migration 0069_mexico_host_briefing.sql updates evergreen destination wording and its real outreach photo, plus the January 9–14, 2027 trip’s six existing daily entries and two ministry/preparation links. It is content-only, scoped by exact trip slug, dates and location, and idempotent. Apply independently to isolated test and production only after release authorization. Preserve each environment’s visibility settings, traveler credentials, finances, packing, devotionals and other trips. All six daily records explicitly label the itinerary proposed and subject to change before and during the journey. Monday’s overlapping evening times and the flight-dependent transfer remain unconfirmed.

assets/mexico-host-2026 contains optimized, proportionally scaled host photography and the foundation logo. No public photo credits or original email attachments are published. Private source, extraction and provenance material stays in ignored outputs/mexico-moises-2026-11-16. The primary Mexico tile uses outreach-meal-service.webp. Keep photos.json alt text, contextual captions and dimensions aligned with the assets. Native gallery disclosures expose 17 photos; full-image links preserve the complete image. Do not imply a reserved room, bed or vehicle seat.

Validate with the Mexico host-briefing and destination Worker tests, Worker type check, public build and palette check. tools/start-mexico-host-preview.cjs launches a loopback-only, read-only synthetic-data review on port 4208; it never authenticates to hosted portals or copies real traveler records. This change remains local pending release authorization.

## Prayer Portal responsive navigation

setupMobileNavigation in public/app.js uses matchMedia at 900 px to move the single #portal-navigation node between #portal-sidebar and the native #portal-menu dialog. Moving the existing node preserves current-page state, pending counts and role/provisional filtering without duplicate navigation controls. The header Menu button has aria-controls, aria-haspopup and synchronized aria-expanded. Native showModal supplies focus containment, background inertness and Escape dismissal; Close and backdrop click dismiss it too. showView closes the drawer and focuses the destination heading after loading. Breakpoint changes close the dialog and move navigation back on desktop; sign-out closes it and hides the trigger. No database or API changes are needed.

The common button rule and component overrides provide 44 px minimum targets, intact words, wrapping action rows and consistent palette-based states. Mobile header/grid, input sizing and dialog padding avoid document overflow; admin tables intentionally scroll within their regions. Verify menu open/close, keyboard dismissal and focus, destination changes, resize transitions, provisional visibility, and page/button geometry on narrow phone, larger phone, landscape and desktop sizes.

## Prayer Portal sessions collaboration and file storage

The independent Prayer Portal restores a valid HttpOnly session through GET /api/me on browser reload. It does not store credentials or tokens in application storage or extend the existing seven-day server expiry. Refresh content reloads the current workspace. A minute-by-minute /api/health version check offers Load the update when RELEASE_VERSION changes, preserving unfinished work until the user explicitly reloads. Set RELEASE_VERSION on every authorized release. Remember me still delegates password saving to the browser; logout and revoked/expired sessions require fresh sign-in.

Migrations 0016–0018 add post editing revisions, prayer_comments, unique comment_hearts, written_prayers and immutable written_prayer_versions, private prayer_attachments metadata, and soft archive fields. Apply separately to each prayer environment; prepare regenerates schema.mjs for the Durable Object migration runner. The main website and MMT data are not involved. Posts default to group editing unless author_only is enabled. Edits require current full membership, parent visibility and either original authorship, admin authority, or approved group membership with the lock off. Only authors/admins can change the lock. Edits never change audience, group or original author. Optimistic revisions reject stale saves. History retains original and saved versions with editor identity. Comments/hearts inherit the exact parent audience; removed group members lose access. Admins can moderate comments with an audit reason. Admin Accounts includes all group memberships and statuses, including unlisted groups, without exposing them in the member directory.

The Written prayers workspace uses /api/written-prayers for text search, exact normalized custom-tag filtering, and pagination. Full members create and edit their own prayers; admins may moderate any entry with a reason. Published entries are available to all signed-in users, including provisional users; hidden entries and their files/history are limited to author/admins. Every edit saves a version; hidden historical versions are omitted for other readers. This is independent of the daily devotional and resource libraries.

Private file routes are /api/posts/:id/attachments and /api/written-prayers/:id/attachments. POST accepts multipart file uploads; GET lists metadata or downloads an authorized file; DELETE requires current edit permission. Limits are 8 MB/file, 10 files and 25 MB/parent. Documents and images download as attachments. Written-prayer recordings accept MP3, WAV, OGG, M4A and WebM with container-signature checks. Audio uses native controls, lazy loading and authenticated byte ranges for seeking. Every file read rechecks the parent's visibility, including archive state. Files are attached to the prayer, not individual text versions.

Before an authorized release, create private R2 buckets hope-sojourns-prayer-files-test and hope-sojourns-prayer-files-production and bind each as PRAYER_FILES only to its own environment. Never enable public R2 access, share buckets, or copy prayer data between environments. Local preview uses hope-sojourns-prayer-files-local. The outer Worker bounds attachment bodies at 9 MB and other request bodies retain their prior limits. Failed metadata writes remove the uploaded object; explicit file, parent, group and account deletion removes associated objects. If an R2 removal fails after a committed metadata deletion, the object is unreachable through the portal; reconcile unreferenced objects privately by comparing R2 object keys against prayer_attachments before removing them.

Admin-only POST /api/admin/posts/:id/archive accepts archived and a required reason. Archiving preserves the entire prayer and associated records but hides it from the wall and all non-admin reads, notifications, reactions, conversations and downloads. Admin All prayers provides Active and archived, Active only and Archived only filters. Restore reinstates the original audience. Archiving reduces active-wall clutter; it does not reduce stored bytes. Permanent deletion remains a separate, confirmed action. Run npm run prepare, npm run check, npm test and the palette check; verify refresh restoration and file playback in the local preview before release.

## Outreach, task state and navigation counts

tools/build_mmt_user_guide.py keeps the alphabetical index compact at 9.5 points with single spacing; regenerate from Markdown and verify cached contents destinations against the final PDF. If Word PDF export stalls even for a one-page document, use the document skill’s LibreOffice renderer; no site release is needed for local guide rendering.

The private /admin/outreach/ workspace uses admin/outreach/outreach.js and outreach.css with the shared palette, navigation and session. src/outreach.ts serves /admin/outreach list/create, /import, /:id, /:id/matches, /:id/activities, /:id/workflow and /:id/convert under /api/interest. Contacts read/edit permissions apply, with CSRF for writes, bounded input and optimistic revision guards. Migration 0067_outreach.sql creates outreach_prospects, outreach_people, outreach_activities and per-user ministry_inbox_reads. Apply it separately to each environment before releasing the code.

Prospects are separate from people/ministries. Positive-response conversion atomically creates or reuses matching records, links only selected people, assigns ministry_contact, records conversion and preserves all history. Multiple person matches require explicit selection. Existing contact fields are not overwritten; stage does not automatically become Active partner. Converted records remain accessible in Outreach with workflow and activity updates; edit main person details through Contacts. Imports accept up to 50 records/1 MB, skip stable source keys, and never replay email. Private prepared church data and mailbox replies must never enter public migrations, assets, Git or test/production data copying. Import real records only into their intended production environment; use synthetic records in remote test. This release has a privately prepared set of 25 prospects, 24 outbound histories, four replies and Faith Tabernacle phone follow-up. The importer does not synchronize mailboxes automatically.

POST /admin/planning/tasks/state changes status only with the existing atomic revision guard and source-specific taskAccess permission checks. It preserves inactive/disabled owners, related IDs, notes and original dates, avoiding the full editor's active-owner validation for a simple completion. Stale saves return 409. Deleted tasks must be restored before changing status.

GET /admin/ministry/counts returns accessible open undeleted task count and the current user's unread visible inbox count. POST /admin/ministry/inbox/read writes or removes that user's source fingerprint; read permission suffices with CSRF. Changes to relevant source content make the notice unread again. No read receipts exist before migration, so existing notices initially count unread. Reading does not complete a workflow. Shared mmt-navigation refreshes badges on mount/hash/action/visibility and every 60 seconds; client buttons cannot replace server authorization. Mark read controls remain available to read-only Inbox users.

admin/admin.js remembers only the opted-in username and preference, resumes a valid remembered session, and leaves browser-filled credentials intact when showing login. No password is saved in localStorage or sessionStorage. Password manager/Windows identity verification cannot be bypassed by this application. Explicit logout still revokes the session. Shared changed assets use revision 2026-11-16.outreach1.

Validate with Worker TypeScript, the complete Worker tests (including real SQLite conversion rollback, imports, permissions, stale updates, disabled-owner task completion and read/count isolation), the color checker, environment isolation, both Worker dry-runs and the static asset build. Browser-review Outreach, task complete/reopen and Inbox read/unread on desktop and a narrow viewport. Keep local preview data private. Release identical code/schema to isolated test and production only after approval, then import the prepared private church records into production and verify counts without sending email.


## Public newsletter archive and resource category links

The December 29, 2026 issue is resources/newsletters/2026-12-29/index.html, adapted from the approved Growing Together newsletter, with its final PDF and local copies of the four approved photographs. Preserve the earlier December 14 route and November edition. resources/newsletters/newsletters.js updates the direct issue link and PDF download from each selected option. The archive has no iframe. Each issue opens as a full page with normal document scrolling; no embedded parameter or frame navigation behavior is needed. Every issue remains independently readable without JavaScript. Three PDF files provide issue-specific downloads. Keep source contact exports, payroll documents and email delivery state private and outside the public build. No API or schema change is involved.

resources/newsletters/index.html lists editions; resources/newsletters/2026-11/index.html is the November 2026 public web edition. resources/newsletters/newsletters.css scopes the editorial layout and uses styles.css palette tokens. Both pages load /styles.css and /script.js. Source content was verified against the sent November 9 newsletter and General/HopeSojourns-Newsletter/newsletter-2026-11.json. Preserve all approved sections, journey dates, estimated pricing and conditions when converting future issues. Exclude email envelope details, private recipient lists and email-only unsubscribe controls. Preserve images without cropping.

script.js renders a native details/summary Resources disclosure, closing on Escape, outside click, focus leaving the disclosure, mobile Menu closure or link selection. styles.css supplies desktop positioning and an inline, scrollable mobile treatment. Category links use /resources/?type= with an encoded known type; resources/resources.js validates the requested type against available categories before rendering the selected filter. resources/resources.json registers the issue as a featured Newsletter resource. Footer navigation keeps its direct Resources link. Shared CSS/JS already use must-revalidate caching; no blanket cache-version rewrite is needed.

For an issue update, edit its public HTML, update the archive and resources.json, run Check-Color-Palette.ps1, check local links and image loading, and verify desktop/mobile dropdown behavior, keyboard dismissal and category filtering. Rebuild tools/build_knowledge_site.py and run node cloudflare/build-test-site.mjs plus the asset verifier regression tests. Public newsletter pages are included by the existing resources build allowlist. No schema, secret, email-delivery or DNS changes are required; publication remains subject to explicit release approval.

## Destination photo metadata

destinations-public.js does not render image_credit on public destination pages. Preserve the existing field and stored source/license metadata for administration; no schema or record changes are required. The Mexico City loader uses the November 11 cache revision. Public pages must never display photo credits.

## Release asset verification

The static build runs tools/verify-site-assets.mjs after copying the release directory. It verifies every local JavaScript and stylesheet reference in generated HTML, plus the phone-ui.js formatter. Missing assets must fail the build: Pages can otherwise return homepage HTML with HTTP 200 for a missing script. Run node --test tools/verify-site-assets.test.mjs for the regression check and node tools/verify-site-assets.mjs site-dist to inspect an existing artifact. After release, compare phone-ui.js bytes and JavaScript content type on test.hopesojourns.com, hopesojourns.com and www.hopesojourns.com. Rebuild tools/build_knowledge_site.py whenever public resource listings or pages change, then run node cloudflare/build-test-site.mjs. Deploy the same artifact to both Pages projects; release the regenerated public knowledge catalog through both isolated interest Workers. No database migration is required for the guided readings or asset repair.

## Guided story readings in Resources

The public routes /resources/red-juice-box/ and /resources/john-on-a-bench/ republish the original six-scene readings and reflection prompts from preview/preview.js. tools/build-guided-readings.mjs extracts those trusted source literals and generates static HTML; resources/guided-readings.js switches #moment-N scenes with native hash history and focus management. The shared resources/guided-readings.css uses styles.css tokens. resources/resources.json indexes both as Guided reading resources. No redesign homepage, backend, schema or private data changes are required. The two-page handout links directly to these routes. Rebuild with node tools/build-guided-readings.mjs; verify direct entry, six moments, Previous, browser Back, reflections, mobile overflow and no-JavaScript reading before deploying identical static assets to isolated test and production Pages projects.


## Meetings and relationship tracking

The simplified tracker is approved for release to test and production. Earlier meeting records retain their relationships and history. Finishing a meeting (Held plus archived) atomically updates attendees, active task-linked contacts and unconverted, non-canceled introduction contacts. Last Contacted uses the America/Chicago meeting day, including all-day dates; Last Contacted Notes uses Meeting: plus the title, bounded to 50 characters. Exclude deleted/canceled tasks and indirect ministry members. Preserve newer contact dates. Re-saving a finished meeting updates only newly linked contacts so manual notes remain intact; restoring or canceling does not erase contact history. Contact audits and field updates share the meeting revision guard and transaction. No schema migration or automatic historical backfill is required. The complete contact profile displays Last Contacted as a calendar date without a UTC day shift. `/admin/meetings/` uses the authenticated `/api/interest/admin/meetings` API, contacts read/edit permissions, CSRF, existing session cookies and shared navigation. `src/meetings.ts` handles validation, snapshots, relationships, atomic saves and revision guards; `src/meeting-calendar.ts` retains the earlier calendar parser for compatibility. Calendar-file import controls are hidden in the simplified UI; no external calendar service is connected or changed.

Migration `0064_meeting_relationships.sql` created meeting, participant, introduction, contact-key and operation records, extending shared ministry_tasks with meeting/contact/introduction references. Migration `0065_simplify_meeting_introductions.sql` adds converted_task_id to legacy introductions and creates one ordinary task per legacy introduction with a stable ID. Promised, Made and Outreach pending become open; Connected/Closed become completed; Canceled stays canceled. Target links, original rows, introducers, dates, notes and next action are preserved. Existing action tasks remain untouched. Converted introductions no longer create duplicate Inbox notices; their follow-up is managed through the shared task row. The earlier introduction snapshot remains read-only in More details. API attempts to edit a converted introduction receive a conflict.

Tasks & follow-up and meeting task lists render compact summaries with independent down/up buttons, aria-expanded and unique aria-controls. Expanded task IDs are retained in page-session Sets; toggling one row updates only its hidden details. Meeting task bodies keep their input state while collapsed; invalid required fields expand before focus and read-only users can expand them. New tasks start expanded. Created reads the existing immutable ministry_tasks.created_at, formatted in America/Chicago; unsaved tasks show On save, unavailable legacy dates show Not recorded. No API or schema changes are needed for the date/disclosure presentation.

Migration 0066_task_deleted_at.sql adds ministry_tasks.deleted_at. POST /admin/planning/tasks/delete and /restore enforce existing task permissions, CSRF and optimistic revisions, with atomic audit/guard batches. Default dashboard, meeting, Inbox and trip-readiness queries exclude deleted tasks; dashboard?includeDeleted=1 includes permitted deleted tasks for the Deleted tasks filter. Deletion retains status, notes, original created_at and source links; Restore reuses the same row. Normal task and stale meeting edits cannot resurrect deleted rows. Meeting task Delete is staged as delete:true until Save/Finish, supports Undo in the draft and commits in the meeting transaction. Unsaved task Delete removes only that draft row. Open contact is a native button using the same authenticated navigation intent as the prior link.

The compact form sends simplified:true with ordinary tasks and an empty introductions list, retaining historical introduction rows. For compatibility with an unconverted record, the editor derives a stable task from its introduction ID; saving links converted_task_id in the same atomic batch. Native task editing preserves task revisions, directions and source links. The direct POST /admin/planning/tasks endpoint continues to edit, complete, cancel and reopen meeting tasks, synchronizing Inbox status. Concurrent stale meeting/task saves return 409 and cannot partially write.

Save preserves the record’s meeting outcome and scope. Finish meeting sends simplified:true and finish:true; the server atomically sets occurrence_status=held, follow_up=closed and archived=1 and retains all open work. The button help states this retention explicitly, replacing the previous multi-step closure and checkbox. Restore meeting resets archived/follow_up on Save. Upcoming & recent includes all unarchived records plus archived records dated within the previous 90 days; Past meetings selects archived records and All meetings removes that scope filter. Dates alone never prove attendance. Each grid row maintains independent client-side expansion state; reload starts collapsed.

Named people are selected through the existing similar-name search or explicit Add as a new person. New selections send createReminder:false by default; selecting the reminder checkbox sends true. The server still creates the minimal contact and stable contact key atomically. Omitting createReminder retains older-client behavior. Only explicitly requested reminders are added by the simplified UI; unknown contact details stay blank and the saved contact link allows later completion. Contact/ministry relationships do not imply attendance. The current person-name search remains in contact-name-search.ts and is shared with related-contact matching.

The When field supplies the required start; the end defaults to one hour and remains available under More details. Start changes retain the existing duration. Type defaults to Coffee. Optional all-day dates retain exclusive end dates. America/Chicago wall times reject DST gaps; ambiguous fall-back times use the earlier instance. Notes, existing source/calendar snapshots and legacy history survive simplified saves. Directions use only the saved street address.

Run `node tools/start-meeting-preview.mjs` from the repository root after installing Worker dependencies. This loopback-only preview serves `http://localhost:4192/admin/meetings/`, applies migrations only to ignored `.tmp/meetings/local-v2.sqlite`, and uses synthetic practice data and local authentication. It cannot send live mail or access hosted databases/calendars. Keep it running while testing; restart preserves practice records. Never deploy the preview server, fixture database or bundled `.meetings-preview.mjs`. Validate with Worker `npm run check`, `npm test`, `npm run validate:environments`, and root `Check-Color-Palette.ps1`. Worker-runtime tests require local socket access.

## Newsletter contact category

Migration `0062_newsletter_contact_type.sql` adds `newsletter` to the constrained `contact_types` table without enrolling existing contacts; the separately staged migration 0063 handles the requested one-time audience. It preserves rows, timestamps, indexes, donor-classification triggers, managed Portal Access guards, and volunteer-access triggers. Apply independently in each environment before releasing the updated UI/API. `src/admin.ts` exposes and validates Newsletter in contact options and filters; `src/contact-import.ts` accepts Newsletter imports; `admin/admin.js` supplies its label. Other categories remain supported. Staff can filter People and use the existing email workflow; this is a recipient category, not an automated newsletter service.

Migration `0063_initial_newsletter_enrollment.sql` performs the user-authorized initial enrollment only when deployed: exclude missing/whitespace-only email, recorded non-US countries, Ahrmad/Ahmad/Ahmed, James with an unknown surname, Moises/Moises with an accent, Nassus/Nassos/Nasos, Artur Cipllaka, and Dimitris Kontopoulos. The release preflight identified James Bryant separately; Brent explicitly authorized enrolling him. James is excluded only with a blank, ???, or Unknown surname. The other incomplete first names and listed variants remain conservatively excluded. Blank country is eligible; recognized US forms are USA, US, U.S., U.S.A., United States, and United States of America. Named exclusions are case insensitive; Artur surname matching handles the cedilla variant. Existing Newsletter assignments on excluded contacts are removed. Only Newsletter membership changes; additions/removals are audited without storing email content. Later manual removals are not undone by a recurring job. Run independently in test and production; do not copy contacts. The migration runs once through D1 migration tracking; it must not be rerun after manual category edits.

Contact email attachments are included in the existing composer and backend workflow. **Attach files (optional)** accepts up to five files, at most 5 MB each and 10 MB combined; multipart uploads, authenticated private downloads, integrity hashes, and exact-payload retries are covered by the attachment tests. No email is sent during tests.

The contact-email sender remains fixed at `admin@hopesojourns.com`. Resend requires verified owned-domain senders. Future selectable senders need an authorized sender allowlist; personal Gmail sending needs a separately authorized Gmail delivery integration. Reply-To alone does not change From.

## Independent prayer portal

Invite someone now calls the admin-only POST /api/invites and sends a seven-day member invitation through Resend in production. Migration 0015 adds invitation_deliveries with sending, sent, captured and failed states; no raw token is stored there. The invitation, replacement expiry and sending row share an atomic batch with a fresh admin guard. Sending happens only after commit, uses a 15-second timeout, no redirects and a per-invitation idempotency key; 20 attempts per admin per 15 minutes limits bursts. GET /api/invites returns admin-only send metadata. Sent means provider acceptance, not inbox delivery. Test/local never call the provider. A failed or uncertain send retains the one-time private backup link; another invitation replaces the earlier link. Legacy access-queue approval links remain manually delivered. The configured sender and reply-to for automatic invitations and password recovery is prayer@hopesojourns.com; the active Cloudflare Email Routing rule forwards incoming mail to christianstepsministries@gmail.com (a forwarding address, not a separate mailbox). On authorized deploys, explicitly set PRAYER_EMAIL_FROM in both prayer environments because --keep-vars retains dashboard settings. Preserve PRAYER_RESEND_API_KEY as a production secret. No MMT mail or data integration changes.

The prayer app default logo is /assets/prayer-portal-logo.png, packaged from cloudflare/prayer-worker/public/assets by prepare.mjs. Both the initial HTML and siteConfig fallback use it; the image alt text identifies the Prayer Portal. Custom PORTAL_LOGO_PATH remains supported. The prayer build no longer copies the shared website logo into its assets. Root assets/hope-sojourns-logo.png and main website/MMT references remain unchanged; no schema or permission changes are needed.

How it Works is a signed-in SPA view in public/index.html and public/app.js. Full, provisional and admin accounts can open it; no API or schema change is required. renderHelp builds searchable plain-text topics with native details rows and the account’s Expanded/Collapsed preference. The first topic explains provisional review, email verification, follow-up, same-account approval and Refresh access. Published devotionals remain available to provisional users. Quick links follow current membership; admin guidance appears only for admins. Help rendering clears on sign-out and search does not send queries to the server. A topic list at the top lets readers jump to each matching section; choosing a topic opens its instructions and moves keyboard focus to its heading. The list follows search results and hides admin topics from non-admin accounts.

Migration 0014 creates the independent devotionals and devotional_reads tables and three original, clearly labeled sample readings dated before installation. The migration runs once and never restores deleted samples. GET /api/devotionals/today selects the latest published reading due on the viewer’s calendar date, using profile time zone or America/Chicago. If today has no entry the UI labels the latest reading clearly. GET /api/devotionals provides bounded search, private read/unread filters and 20-row pagination; direct item reads enforce the same publication boundary. Provisional accounts may read and mark their own readings, but have no curation access. Draft, hidden and future readings stay server-restricted. Admins manage all states under /api/admin/devotionals, with optimistic revisions, mandatory audit reasons, typed permanent-deletion confirmation, and one published reading per date. Atomic guards recheck active admin authority; deletion cascades private reading markers and account deletion clears them before anonymization. Content is plain text with escaped DOM rendering; Scripture links open Bible Gateway. No MMT data or notification delivery is involved. The global Expanded/Collapsed preference also covers devotionals. Tests now run 69 per adapter, 138 total. The three original sample devotionals are for test/local use only and are removed from production; authored readings are preserved.

Prayer Remember me stores only the successful username or email in localStorage. After an explicit successful login, supporting browsers receive a PasswordCredential through navigator.credentials.store; the browser controls saving and autofill. Unsupported or declined password saving falls back to standard username/current-password autocomplete and never blocks login. Passwords are never written to application storage. Startup fetches site settings only and never restores a signed-in view from /api/me; opening or reloading always requires the Sign in form. Browser-session cookies retain a seven-day server bound regardless of remembered details; there is no 30-day session option. Logout still revokes sessions. Eye controls reset on form reset or auth-mode changes. Inclusive Christian copy and the admin attention panel retain their reviewed behavior. Tests cover non-extension and logout revocation, 65 tests per adapter, 130 total.

Migration 0013 adds users.list_view with expanded as the default, plus post_hearts and resource_thumbs keyed uniquely by item and user. POST /api/preferences changes only the authenticated account’s expanded/collapsed preference and supports provisional accounts. The UI applies that saved preference across card lists, pagination and future sign-ins; individual native details rows can still be opened independently. Mutation observers enhance only direct list children and do not replace existing form handlers. Audit reports retain their compact table.

POST /api/posts/:id/heart and /api/resources/:id/thumb accept an explicit boolean active and are idempotent. Full membership, session/Origin/CSRF checks, throttling, current account authority, the common prayer visibility predicate and resource audience rules guard mutations. Counts and the viewer’s own selection are attached only to authorized feed, notification, admin and resource rows; reactor identities are never returned. Unavailable items return 404. Provisional users see tallies but cannot react. Item deletion cascades reactions; account anonymization removes the user’s given reactions. A single grouped query decorates each page after visibility filtering. The test suite now runs 64 tests per storage adapter, 128 total.

Migration 0012 adds users.access_level (full/provisional, existing users full) and posts.is_global (existing prayers remain non-Global). Password-bearing access requests atomically create a provisional regular-member account, a pending linked request and a session. Passwords are hashed and excluded from the stored request profile. Existing accounts and duplicate pending requests cannot be overwritten; older requests without passwords retain the invitation workflow. Provisional accounts may GET their own account, Global prayers and eligible resource lists/categories/images, and POST their profile or logout. All other authenticated routes are blocked before dispatch. Resource moderation, gender and age checks still apply. Provisional identities remain outside the member directory and group invitations. Account approval checks current authority and revision, promotes the linked active account to full membership, and completes the request without changing its password. Decline suspends the account and revokes sessions and reset links. Reactivation alone never grants full membership; role grants require prior approval. Public enrollment does not establish email ownership; admins must verify it before approval.

Global prayers are visible to all signed-in accounts, including provisional users, without group or demographic restrictions. The common read/notification predicate gates every other prayer on full membership and its original audience. Creation requires global=true, members audience, no group and no selected recipients; a database CHECK enforces the group/audience invariant. POST /api/posts/:id/global requires an active full author or current admin, a reason and confirmed=true. It atomically audits the change, clears group/recipient restrictions and removes old notifications. Limiting a Global prayer returns it to all full members, without restoring older restrictions. GET /api/posts?global=1 filters the wall. The suite now runs 58 tests per adapter, including provisional route denial, resource image restrictions, approval/decline, conversion and transactional rollback.

Legacy requests without a password use src/portal-requests.mjs, src/password-recovery.mjs and additive migrations 0010/0011. Public same-origin JSON POST /api/access-requests validates all existing profile fields, stores no password or role, and creates a pending private request rather than an account. IP/address throttles, duplicate suppression and a bot field limit abuse. Admin-only /api/admin/portal-requests and /count provide pending badges, status/search/cursor review, required reasons and atomic audit guards. POST /:id/approve|decline|reissue checks revisions and active admin authority; access approval requires explicit email-ownership verification and issues a seven-day member invitation. POST /api/invitation-details accepts the fragment token in the body to prefill name/username; enrollment atomically copies optional profile fields and alert settings. Links are hashed and shown once for manual private delivery. Account deletion removes associated request profiles before invitations. Health checks twelve required tables.

POST /api/password-help automatically emails a one-hour, single-use reset link only to the canonical email of an active account, including the primary owner. Known/unknown accounts receive identical confirmation; no password or session changes until reset consumption. Production uses Resend through PRAYER_RESEND_API_KEY, PRAYER_EMAIL_DELIVERY_MODE=live and PRAYER_EMAIL_FROM=admin@hopesojourns.com. Configure that separate Worker secret before release; no key is copied from MMT. Nonproduction always captures without external mail, regardless of delivery mode. Background delivery uses the Worker/Durable Object context, a per-attempt idempotency key and a 15-second timeout; never log/store raw links or provider credentials. Transport failure invalidates the undisclosed token and remains pending for verified manual follow-up; another attempt closes the failed record and retries. Admin review shows sent/captured/failed state. Another admin cannot manually reset the owner. Successful reset invalidates all other reset links and sessions. The suite runs 52 tests per storage adapter, including provider mocks, capture enforcement, one-time links and field privacy.

Migration 0009 adds The Connection Codes with authenticated packaged cover delivery and four relationship tags, and replaces the two existing seed descriptions with original paragraphs. It changes only descriptions, timestamps, and revisions on those existing books; visibility, moderation state, audiences, images, and order remain intact. Migration tracking prevents later admin edits or deletions being undone. The expanded suite runs 43 tests on each storage adapter.

The prayer Admin audit view renders the existing latest-100 audit response as a semantic table with Date / time, Admin, Action, Item type, Item, and Reason columns. Text is inserted through textContent, timestamps retain account time-zone formatting, and the focusable container supports horizontal and vertical scrolling with sticky column headers. No audit API, ordering, storage, or authorization changes are required.

The local recommendation/audience revision adds POST /api/resources/recommend for active regular members. Recommendations create real pending resources with forced hidden/unfeatured status, submitter metadata, normalized tags, and optional images; members cannot read them, including their own submissions. Admin-only /api/admin/resource-review-count supplies pending badges on Resources and Admin, refreshed at sign-in and each minute. Review filters expose pending/approved/declined states; audited POST /api/admin/resources/:id/approve or /decline requires a reason and current revision. Approval publishes to the configured audience. Ordinary edits cannot publish pending items. Recommendations are capped at ten attempts per 15 minutes and twenty pending items per member. Migration 0007 adds review metadata and resource_images, and seeds the two book covers without restoring deleted resources. Image files use JPEG/PNG/WebP signatures and a 256 KB stored limit; the browser resizes uploads proportionally, while image-bearing resource JSON is bounded to 400,000 bytes. Files are stored with the resource atomically and served only through authenticated /api/resources/:id/image with no-store. Packaged covers are internally read from ASSETS; direct public paths are denied. No remote image URL is fetched for member content. Migration 0008 adds optional private gender/birth_date fields and resource gender audiences/min_age/max_age. src/resource-access.mjs applies the same approved/visible, gender, and inclusive age predicate to member rows, totals, tags, and images. A missing/invalid birth date denies every age-restricted resource, including a minimum age of zero. Unknown/undisclosed gender cannot match a gender restriction. Admin review bypasses demographic restrictions. Birth dates use valid ISO calendar dates and birthdays on the UTC calendar; these are member-supplied profile entries rather than verified ages. Profile fields never appear in the people directory and are cleared by account anonymization. Legacy edits preserve omitted demographic restrictions. External provider links remain controlled by their providers.

The local resource-library revision adds authenticated GET /api/resources and /api/resource-categories, plus audited admin create/edit/delete routes under /api/admin/resources and /api/admin/resource-categories. Migration 0006 creates resources, categories, normalized tags, and search/order indexes and seeds Wild at Heart by John Eldredge and Not Even a Hint by Joshua Harris once per isolated installation. Categories start with Books, Music, Sermons, Articles, Prayers, Podcasts, Videos, Devotionals, Bible studies, Courses, Tools & worksheets, and Other. Admins can add, rename, order, and delete empty categories. Resources store title, creator, description or prayer text, optional HTTPS link, category, up to 20 tags, member visibility, featured status, and numeric order. Featured items precede other items in recommended order; lower order values appear first. Search covers title, creator, description, category name, and tags; combinable category/tag/featured filters and title/newest sorts use server queries with 50-item pagination. Hidden items and their tags/counts are excluded for members; admin visibility filters reveal them. External resources open directly at the provider, with no upload, remote fetch, or embed. All writes require an active admin, origin/CSRF validation, reason, and an atomic audit guard; revision numbers reject stale edits. Deletion also requires typed DELETE. In-use category deletion is blocked until resources move. Resource changes do not send prayer notifications. The same additive schema applies independently on both prayer hosts; no live data or deployment is changed during local development.

The authorized admin/profile revision adds account administration and profiles. Migration 0004 appends active/suspended/deleted account status and primary-owner protection, identifies the enrolled initial owner, creates hashed one-use password resets and admin audit events, and makes all unused invitations member invitations. Migration 0005 adds unique case-insensitive usernames and optional phone/time-zone/introduction/master-notification fields. The original owner at kernbrent@gmail.com becomes username admin, retains email/password, and receives display name Admin only when the old name was that email. Roles are not inferred from username; every ordinary invitation and enrollment creates a member regardless of supplied or legacy invitation role. Admin delegation occurs explicitly after joining. Both migrations are additive and apply independently to each authorized environment; no live accounts were changed during development or testing.

`src/admin.mjs` handles admin-only user/content lists, unlock, suspend/reactivate, role and username changes, one-hour private reset links, introduction removal, account deletion, prayer/group deletion, and a recent audit feed under `/api/admin/`. Mutations insert an authorized audit guard and perform dependent writes in one atomic batch. Fresh actor/target status and last-active-admin checks prevent stale concurrent actions. Self-removal/demotion and primary-owner account changes are blocked. Account deletion removes authored content and access artifacts, transfers owned groups to the acting admin, anonymizes the user into a disabled tombstone, and preserves minimal audit references. Other members' group prayers remain. Moderation audit entries do not retain private prayer text or passwords. The legacy author-delete route directs admin deletion of another person's post through audited moderation.

`POST /api/reset-password` consumes hashed, expiring, single-use tokens for active accounts and revokes sessions. Admin links are shared manually; no email is sent. `POST /api/profile` updates only the authenticated user's display name, username, private phone/time zone, public introduction, and master request/update/answered preferences. Roles, status, ownership and email fields in a profile payload are ignored. Username/email login shares one canonical email failure bucket, which unlock clears without removing network protections. The member directory never exposes phone/email/time zone; it shows introductions and non-email usernames. New alerts require both a valid follow/group subscription and the matching master preference. Existing alerts remain. Interface additions are Admin, My account, username-or-email login, optional invitation usernames, public/private field disclosures, and explicit destructive/role-change confirmations.

The authorized prayer release uses `prayer.hopesojourns.com` for production and `prayer-test.hopesojourns.com` for a separate test installation. Cloudflare's existing account had reached its D1 database quota, so hosted environments use separate SQLite-backed Durable Object namespaces instead of allocating or reusing D1 databases. `src/prayer-store.mjs` owns each organization's storage; `src/sqlite-database.mjs` implements the existing query interface and synchronous atomic batches. Cursors are fully consumed before awaiting. `src/worker.mjs` buffers API request bodies up to 64 KB before forwarding them to the object and returns a generic unavailable response on storage failure. Local development still supports the original D1 adapter; hosted environments have no D1 binding. No MMT/public-site data is copied, and no plan upgrade or existing-database deletion is part of this release.

Canonical SQL migrations are compiled into `src/schema.mjs` by prepare and applied once in each namespace using `_prayer_migrations`. Migration 0003 adds `initial_admin_setup`. The authenticated `scripts/initial-admin.mjs` operator command stores an environment-specific `INITIAL_ADMIN_SETUP` Worker secret containing an invited email, token hash, and seven-day expiry. The raw fragment link is returned only to the operator. Its recipient sets their own password through `/api/accept`. Atomic SQL permits initial-admin enrollment only while the organization has no users, prevents replay, and preserves normal invitation rules. There is no public endpoint to generate initial setup tokens. Never store bearer links in Git or share one environment's link with the other. Test and production have independent accounts. The test portal displays a persistent environment banner.

Run prepare, check, the forty-two-test suite against both storage adapters, the root palette check, and dry runs for both hosted environments. `scripts/validate-environments.mjs` checks distinct Worker namespaces, custom hostnames, absence of hosted D1 bindings, and schema/source consistency. Apply the same prepared source and full `RELEASE_VERSION` commit SHA to both environments. Public `/api/health` checks required tables and reports release/environment without account data. Verify private API reads reject anonymous requests after deployment. See the component README for complete commands and storage limits. For Windows guide rendering, prepend C:/Program Files/LibreOffice/program to PATH before running the bundled render_docx.py with the bundled Python runtime. Required rendered review, MMT page-reference refresh, and document-library syncing must finish before distributing regenerated editions. The guide generator uses compact, readable two-column map lists so the list stays with its heading instead of leaving an almost empty page.

Migration 0002 adds groups, membership approval/invitation states, per-group notification preferences, and nullable post group IDs without modifying existing posts. `src/groups.mjs` implements `/api/groups`, `/api/groups/:id`, `/join`, `/leave`, `/preferences`, `/members`, and `/members/:userId`. Members can create listed or unlisted groups. Listed metadata is discoverable after login; unlisted groups return 404 to unrelated users. The leader or portal admins approve pending requests, invite existing users, revoke invitations, and remove members. Invitations require recipient acceptance. Only current approved members can post to a group. Members can leave; owners remain members. Group editing, archiving, and ownership transfer are deferred.

The post visibility predicate now combines approved membership with the selected audience for group posts. Group leaders cannot bypass restricted audiences. Authors retain their own posts after leaving; portal admins retain all-post access. Selected group recipients must currently be approved members. Approved new members can read existing group-shared posts; departure/removal immediately removes access to other people's group posts and joined notifications. Fan-out uses the same predicate for both group subscriptions and person follows and deduplicates overlapping subscriptions. Request/update/answered preferences are independent for each source. Membership invitations/status use the groups workspace rather than prayer-post alerts. `/api/posts?group=:id` filters before cursor pagination; notification reads join current membership and post access.

`src/site-config.mjs` and public `/api/site` separate organization name, tagline, logo asset path, community focus, welcome copy, and permission to create groups from the application logic. Hope Sojourns keeps its original branding. `scripts/prepare.mjs` optionally copies a customer-supplied local logo into `/assets/organization-logo.png`; runtime configuration selects that asset. See the prayer component README for all `PORTAL_*` variables. This is a reusable single-organization deployment model: each future customer requires a separate Worker, database, hostname, and secrets. Groups are not customer tenants. Commercial billing, self-service customer provisioning, and shared multi-tenant hosting are not implemented.

The interface adds My groups & invitations, Discover groups, a searchable People directory, group details and membership controls, group notification settings, and a group-aware prayer composer. The directory lists all users, including the viewer, with available groups each person leads. It does not expose email addresses or other people's private group memberships. Dialog submission errors are displayed inside the open modal. The client discards responses from an earlier signed-in session and finishes initial data loading before displaying community controls. Apply both migrations independently in each authorized prayer environment; keep synthetic preview data local.

`cloudflare/prayer-worker/` has no MMT identity, contact, session, data, or email integration. Its local-only D1 binding retains a placeholder ID. `src/index.mjs` implements the JSON API; `public/` holds the accessible interface; `scripts/prepare.mjs` copies assets and the root palette into ignored `dist/`. Migration 0001 creates users, invitations, sessions, posts, explicit recipients, follows, notifications, and durable login attempt limits.

The API covers `/api/login`, `/api/accept`, `/api/me`, `/api/logout`, `/api/people`, `/api/follow`, `/api/posts`, `/api/posts/:id`, `/api/notifications`, `/api/notifications/read`, `/api/invites`, and `/api/invites/:id`. All community reads require a prayer session. Only admins create/revoke invitations, including admin invitations. Bearer invitation links are single-use, expire after seven days, and carry tokens in the URL fragment. Only token hashes are stored. Admins manually share links with the invited email owner; there is no outbound delivery or email ownership challenge in this version.

Passwords are salted PBKDF2-SHA256 with 100,000 iterations and 12–128 character input bounds. Sessions use random tokens stored as hashes, seven-day expiry, a host-only Secure/HttpOnly/SameSite cookie, and per-session CSRF tokens. Mutations also require an exact matching Origin. Login and invitation acceptance attempts are limited in the durable database. Public static files use an allowlist; responses are no-store, no-frame, and protected by a restrictive CSP. Invitation acceptance and post/recipient/notification writes use atomic database batches.

Every post independently selects members, selected people, or admins only. The author and all admins always have read access. The SQL predicate enforces access before feed pagination and again when reading notifications; follows never grant access. Notifications reference posts without storing duplicate prayer text. Fan-out honors per-person request/update/answered preferences and post visibility. Deleting a post as its author or an admin cascades recipients and notifications. Updates and answered prayers are independent posts, not threaded updates. Stable cursors include timestamp and post ID.

From the prayer Worker directory run `npm run prepare`, `npm run check`, `npm test`, and `npm run migrate:local`. `npm run dev` starts the local preview on port 8791 using the existing interest Worker's Wrangler installation. The optional `scripts/seed-preview.mjs` creates synthetic accounts in the local database only. The local admin bootstrap reads credentials as JSON on stdin. See the component README for instructions and limitations. Test coverage executes the real migration/queries with a D1-compatible SQLite adapter and exercises permissions, invitations, preferences, sessions, and CSRF boundaries. Runtime migration and browser checks are separate.

Do not deploy the local placeholder database configuration or copy local preview data. Self-service email recovery, verified email changes, invitation email delivery, email/push notifications, post editing, threaded replies, and attachments remain future work. Admin-issued recovery and account/content moderation are implemented above. Releases require explicit user authorization.

## Public corporate journeys and leadership curriculum

`index.html` presents three service offerings before mission destinations and links to `/corporate-journeys/`. The new corporate landing page and `/corporate-journeys/curriculum/` are static HTML served with shared `/styles.css` and `/script.js`. The curriculum HTML is the maintained public source; it contains eight 90-minute modules, facilitator preparation, executive scenarios, a 90-day plan, and voluntary feedback guidance. It introduces no registration, stored journals, new forms, or external services. Planning links use the existing `/schedule/` route.

`script.js` supplies corporate navigation, the expanded footer, and independent expandable card groups. Initialize each `.approach-tabs` group within its own section; never query all panels globally. The service group controls `path-detail-shell`; Our approach retains its separate shell. Switching cards shows one panel, while Minimize and Escape collapse only that group and return focus. Hidden shells are inert. Validate group independence, panel switching, keyboard activation, focus restoration, equal desktop heights, and mobile overflow.

Service and corporate styles use scoped classes; navigation gap/wrap applies across the public site. The labeled collage is `assets/journey-collage-labeled.png`, displayed proportionally with source attribution. Its Halifax panel uses `assets/halifax-england-beacon-hill.jpg` by Tim Green, CC BY 2.0; source metadata is in `docs/content/journey-collage-sources.json`. `cloudflare/build-test-site.mjs` includes corporate pages and assets. Run `tools/build_knowledge_site.py`, then `--check`, palette and syntax checks, and the static build. Never deploy just to review these pages.

For local review, run `tools/serve-public-local.py` with the bundled Python runtime at `http://127.0.0.1:4186`. This loopback-only server serves allowlisted public files and proxies read-only public destination GET requests without credentials. `LOCAL_DESTINATION_OVERRIDES` replaces England's image URL, alt text, and credit in list/detail responses with the reviewed Beacon Hill photo. It never writes live records. Private paths and form submissions remain unavailable. The static build does not contain this override; an authorized release must separately apply `docs/content/destination-releases/england-2026-10-26.json` to each environment's destination record after its asset is available. MMT steps, permissions, schema, and business data are unchanged.

## Traveler vetting and optional applications

Destination interest intake saves optional ageRange, occupation and church in traveler_profiles.details_json through src/interest-profile.ts. Accepted new contacts get the supplied values; matching contacts require explicit approval for each key. Profile merges preserve other keys and enforce the reviewed profile revision. Age values are 5-15, 16-17, 18-25, 26-40 and 41+. These fields do not record guardian consent or approve travel.

Migration 0055_traveler_rejections.sql adds per-departure rejected_at/rejection_reason flags and immutable contact_traveler_review_notes. Reject requires contacts/trips edit access, a current workflow revision and a nonempty suitability/eligibility reason. One atomic batch records the dated, attributed contact note and trip-title snapshot, hides the departure membership, revokes unfinished application links and records an audit event. General contact notes, submitted applications and financial history remain unchanged. Waitlisted represents capacity and never creates a rejection note.

The active roster and Team workspace omit rejected travelers. The Rejected filter permits explicit Re-add selected, returning them to Received while retaining review notes, application answers and screening history; revoked links stay revoked. A rejection affects only its departure. People exposes retained notes under Traveler review notes, and all departure rosters show prior-rejection counts with full cross-trip notes in Review / details. Ordinary Team edits cannot bypass rejection; new application invitations and screening sends/retries are blocked until re-add. The API returns rejected_at and a derived rejected stage without adding a rejected value to the legacy membership enum. Migration 0055 is applied separately in test and production; local preview uses its isolated sample database.

Migration 0054_traveler_vetting.sql adds traveler_profiles (private reusable contact details), traveler_workflows (per-departure stages, application exception, next action/date, optional background screening and revision), traveler_applications (hashed, expiring, per-person application links and submitted snapshots), traveler_screening_emails (frozen, per-recipient branded email deliveries), and traveler_screening_previews (authenticated ten-minute email previews). Existing records are not rewritten. Migrations 0054 through 0060 were applied separately in test and production for the authorized release. Cloudflare Time Travel recovery points were verified before migration; no business data was copied between environments.

/admin/trips/:id/vetting lists all active traveler members and connected prospects together. Read requires contacts and trips read; writes require both edit permissions plus CSRF. Bulk changes validate every selected person and revision before an atomic batch. CHECK-protected revision updates roll back stale writes. Stages map to existing member statuses; only confirmation calls assignTravelerBudget. Earlier stages grant no directory sharing, account, charges or portal access. Existing financial records survive backward moves. A submitted application or recorded skip reason is required before new approval/confirmation. Existing approved/confirmed members remain usable without retrospective applications. Pending screening prevents confirmation until resolved.

/admin/trips/:id/vetting/:personId returns private answers/history. POST .../request-applications creates separate links for a selected group atomically; POST .../:personId/invite returns a one-time-visible private /application/#token link lasting fourteen days; unfinished old links are revoked. The fragment is removed from browser history before requests. /public/traveler-application uses X-Application-Token with no account cookie and returns only the allowlisted application fields for that traveler while the link is open. Legal name always comes from contact first_name plus last_name, and citizenship always comes from contact country (ISO region codes expand to English names). Stale profile copies never override these fields. Other known saved application fields, including birthdate and emergency contact, are prefilled. No general notes, rejection history, finances or internal metadata enter the bearer-link response. Opening an invitation atomically claims it and returns a separate application-session token, held only in page memory. The original URL cannot be reopened. Both entry and session tokens are hashed in traveler_applications. Opening never changes contact details; an authenticated application session can retry its submission and read only its receipt after success. The authenticated profile editor shows these two fields read-only; change them in the main contact editor. Profile saves discard both keys, including reviewed application saves. Missing skills defaults to the contact background/experience field; missing church/ministry defaults to contact organization. Every saved application field is reused. People displays the profile in a default-collapsed Additional data section in both contact detail and editing views; Edit additional data opens its explicit save dialog and refreshes the section afterward. A new contact must be saved first. Entry/session tokens are hashed at rest and never placed in API paths or audits. Application invitation mail payloads contain private links and are therefore AES-GCM encrypted at rest using a key derived from ADMIN_SESSION_SECRET; rotating this secret requires review of outstanding invitation deliveries. Delivery history APIs never return payloads or link tokens. Application submission validates real birthdates and consent and saves a snapshot; it never overwrites contact details. An authorized reviewer explicitly saves selected application details through /admin/traveler-profiles/:personId with its own revision check. People exposes the same private traveler profile editor. No passport, medical, payment or investigation reports belong in these records.

Optional background screening tracks not requested, not needed, requested, in progress, cleared and needs review per departure. Requested requires an https form/provider URL; Cleared and Needs review require a decision note. Not needed saves without extra fields. Conditional required fields are labeled in the dialog; save errors receive focus and scroll into view. The administrator enters any vendor URL plus a traveler-facing explanation. Email screening invitation previews and sends separate personalized portal messages, with the shared HS MMT logo, WitLooL closing and CID signature attachment from private branding storage. POST .../vetting/screening-preview does not send; its authenticated GET renders a sandboxed preview with email-only inline styling and no script access; POST .../vetting/screening-emails atomically freezes every recipient payload before sending. Stable send IDs, immutable payloads, atomic claims, provider idempotency and a 23-hour uncertain-delivery retry window prevent duplicates. GET .../screening-emails shows bounded delivery history; POST .../screening-retry retries only the saved email. Unresolved deliveries block replacements. Test always captures without network calls. Sent means provider acceptance, not inbox receipt. The portal tracks screening outcomes manually; it does not conduct the investigation. The existing Team editor synchronizes recorded vetting stages and honors pending screening. Store only status and a decision/reference, not sensitive investigation details.

admin/trips/vetting.js renders a searchable all-traveler table, stage counts, bulk stage/skip/follow-up/screening actions and application review. admin/traveler-profile.js shares dialogs and fields with People; application/application.js handles private submissions. Shared styles use only existing palette tokens. tools/start-traveler-vetting-preview.cjs starts localhost:4190 with a persistent isolated .tmp sample database, automatic local administrator and no external services; never publish that server, fixture or database. Start from the project root using the bundled Node runtime. The /admin/trips/?view=vetting&trip=<id> link opens the board. Validate with TypeScript, Vitest, tools/check-traveler-vetting.cjs and Check-Color-Palette.ps1. The static build includes application and admin assets and excludes private guides, outputs, tools and .tmp. The application directory is excluded from the public search catalog. Build releases from the Git snapshot to exclude unrelated local files.

## Potential travelers and contact journey history

Trip workspace returns potentialTravelers from active people with prospective_traveler and contact_trips matching the departure opportunity_id. It omits approved/confirmed members and non-traveler roles. Contacts read permission gates the list; contacts and trips edit gate promotion. POST /admin/trips/:id/members with fromProspect=true revalidates eligibility, confirms a traveler, preserves existing consent/notes/organization, and atomically saves membership, category changes, audits, and existing budget/account assignment. Repeated confirmed requests return without duplicate account creation. Prospective category remains for other contact journey links. No migration is required. Person detail returns journeyHistory and canViewJourneyHistory, gated by trips read permission; contact interests remain separate. admin/trips/planning.js groups the new Potential travelers subtab under Travelers; admin/trips/trips.js renders the list and confirmation. admin/admin.js renders dated membership history and authenticated trip links.

## Verified recovery email and concurrent login protection

Migration 0053_account_security.sql adds mmt_email_changes. account-email-change.ts stages a one-hour, hashed, single-use confirmation token bound to the active user's original email and revision. My profile requires the current password for an email change; reserveLoginAttempts also throttles this reauthentication. Send the old-address warning first, then the new-address verification link, and enable confirmation only after both provider acceptances. Test/capture mode and delivery failures fail closed with the recovery address unchanged. Never return confirmation links or raw tokens to the initiating session. The link opens /admin/access/#emailToken= and is stripped from history before an explicit POST to /public/account/verify-email. Confirmation atomically claims the token, updates only the recovery email, increments revision and revokes all shared sessions and old reset links. Password, access and volunteer grants are preserved. Stale, canceled, expired and replayed tokens fail. Ordinary profile/access updates never write the existing recovery-email column; administrator forms show it read-only. /admin/account/email-change DELETE cancels the signed-in user's own proposal with CSRF protection. Existing accounts change recovery email through the owner verification flow; administrator access changes remain separate.

Login admission now reserves attempts atomically before password hashing, allowing five attempts per account and twenty per source IP in a fifteen-minute window across shared HS/CSM logins. Conditional upserts with RETURNING enforce the limits under concurrent requests. Successful authentication releases only its own matching-window reservations, retaining other failures. Blocked attempts return 429 with Retry-After; limits expire normally without extending under blocked requests. Session duration and inactivity behavior are deliberately unchanged. Validate using account-security.test.ts, the complete worker suite, and a local mocked-mail browser flow. Apply migration independently to test and production before releasing the Worker; do not send real confirmation email during smoke testing.

## Volunteer time and certified reports

Migration 0052_volunteer_time.sql adds mmt_users.volunteer_access and isolated volunteer organizations, access assignments, preferences, monthly records, immutable report snapshots and delivery attempts. Apply the same migration independently to Test and Production before the new Worker. Do not copy business data or uploaded files between environments. Existing linked Volunteer contacts receive the entitlement; contact-category triggers keep it synchronized. Shared user saves preserve preexisting contact categories when volunteer_access is omitted.

/admin/volunteer/ loads the shared styles and navigation, placing Volunteer Time immediately below Finances. The Worker dispatches /admin/volunteer and its child routes to volunteer.ts. Every request authenticates; writes require CSRF. Only HS Admin or Volunteer may enter. Nonadmins can target only their own identity. hasPortal permits volunteer-only HS login without hs_access; effectiveUser strips section permissions and local administrator authority when general HS access is disabled. CSM audiences cannot use these endpoints. Ordinary portal members remain unable to access Volunteer Time unless assigned Volunteer. The Volunteer User Only account preset blocks other HS sections, clears local/admin selections, leaves general HS access off and enables Volunteer. Contact matching and the one-use account setup process remain shared.

Time uses integer tenths of an hour, never minutes. The browser adds a leading zero to fractional input on focusout and before save, so .5 becomes 0.5 without relaxing API precision validation. Monthly report fields remain editable; the send checkbox controls required organization selection and delivery intent, never whether a user can type. API inputs accept 0.1 through 24.0 with at most one decimal; dates must be real, nonfuture Chicago calendar dates in the selected month. A daily sum may not exceed 24.0. Monthly saves support multiple activities, up to 310 rows within 28–31 dates, with optimistic revision checks. Draft/returned records can be edited; submitted/approved records must first be returned or reopened. Reopening invalidates approval for future reports while preserving issued snapshots. Approval stores reviewer identity and timestamp. Returned records require a review note. Audit events preserve changes and decisions.

Organizations can link to the existing ministries table without duplicating a ministry. New ministries enter the organization directory automatically; linked names and active state follow the ministry. Classification supports ministry partner, school, court, government, business and other. Admin assignments restrict service and report dropdowns and server validation. An empty assignment list allows all active organizations. Volunteers receive only permitted organization names/classifications, never the broader ministry/contact directory. Reporting organization and service organization are separate selections. Preserve inactive organizations and historical names rather than deleting them.

Each recipient control has a distinct context-qualified name, ID and section-mmt-... email autocomplete token. The monthly, preferences and report forms use separate scopes. Collect recipients by data-report-recipient rather than a repeated name so browser autofill does not group independent email addresses.

Monthly submission can request automatic delivery after approval. Reports otherwise issue from approved hours only, with daily detail, monthly subtotals, one-decimal totals, explicit date boundaries, organization, issue time, report ID and version. Calendar, fiscal, school and custom periods use the same validated inclusive range, limited to one year. Fiscal/school start dates are editable because recipient organizations differ. Reports preserve original HTML, plain text and data snapshots; report retries use client request identifiers and version uniqueness. Original report pages are authenticated, no-store/noindex, script-free and support browser Print / Save as PDF. This first edition does not attach a separate PDF to email.

volunteer-report.ts reuses givingEmailFooter from gift-email-template.ts and the existing private branding/brent-kern-signature.png in each environment's RECEIPTS bucket. Never expose a public signature URL. Certified wording is emitted only for approved hours. Each of up to three recipients receives a separate message; CC uses the volunteer's account email and admin@hopesojourns.com, deduplicating against To. The immutable issued signature and report text are retained on resends. The signature must be configured before a certified report can issue.

Production delivery uses the existing Resend configuration and stable per-attempt idempotency keys. Persist payload before sending, claim each delivery atomically and distinguish provider acceptance from confirmed inbox delivery. Timeout state is uncertain; retry the same payload/key within 23 hours. After that window, verify with the provider before another attempt. The administrator-only delivery resolve action records provider verification and a required note; confirmed unsent attempts are retained as verified_not_sent and receive a fresh, separate retry attempt. Resend refuses unresolved attempts so it cannot create duplicate deliveries. Test captures payloads without calling the provider. Reports/delivery history show captured, accepted, failed or uncertain state. Do not turn on Test live email as part of release.

The workspace retains selected volunteer/month in sessionStorage scoped by signed-in identity; only administrators can restore another volunteer selection. It stores navigation context only, never service data. The local launcher tools/launch-volunteer-local.cjs opens .tmp/volunteer-local.sqlite through the test fixture’s optional persistent database path and migration ledger. New local preview sample identities are seeded only when missing; sessions are renewed without resetting service records. The default automated fixture remains in memory. The compatibility command node .tmp/launch-volunteer-local.cjs delegates to the durable launcher. Restart the old in-memory server to enable file-backed storage, recognizing that preexisting in-memory samples do not migrate automatically. Local responses use no-store. Regression checks cover browser refresh with the same volunteer/month and closing/reopening the file-backed database.

Validate npm run check, test/volunteer.test.ts, shared account/contact/giving regression suites, browser review at 1440/768/390/320 pixels, and Check-Color-Palette.ps1. Release both Workers, static portal assets and identical private guide HTML after document render/reference checks. Keep preexisting working changes intact; never deploy a repository-root directory containing private documents or QA files. See Volunteer-Time-Implementation.md for the authorized scope and release checkpoint.

## Private developer guide in the portal

The shared MMT footer shows MMT developer guide directly below MMT user guide for portal administrators. GET /admin/developer-guide requires an authenticated portal administrator and serves mmt-developer-guide.html from the environment-specific private GUIDES bucket with no-store, noindex and restrictive CSP headers. Ordinary members receive 403. Build with the bundled Python runtime and tools/build_mmt_developer_guide_web.py; it generates a clickable contents list, unique section anchors, tables, code blocks and Back to contents links from this canonical source. On an authorized release, upload the identical .tmp/mmt-developer-guide.html to both isolated guide buckets. Never place generated HTML in public website assets. No schema changes are needed.

## Live Knowledge & FAQ workspace

The review-card reuse action toggles between approve and withdraw from reuse_approved. Approval requires approve_reuse; withdrawal accepts either approve_reuse or the existing edit_answers right. The server remains authoritative. Withdrawing continues to unpublish the FAQ and clear privacy/reuse approval through the existing decision handler. No schema change is required for this toggle.

Migration 0051_knowledge_trash.sql adds nullable knowledge_candidates.trashed_at and an index. GET /admin/knowledge/trash requires view_queue; trash and restore decisions require edit_answers, session, CSRF and a current revision. Trash rejects active reuse/published/pinned settings unless undoApprovals is explicitly true, then clears them atomically with moving the entry. Restoring clears trashed_at and returns pending without reinstating those settings. Editing or other decisions on trashed entries are blocked; public FAQ and curated-answer queries exclude trashed_at rows. Source corrections cannot return a trashed entry to the queue. Existing 30-day retention of unreviewed visitor wording still applies; no permanent-delete control is added. Apply migration independently before releasing the Worker in either environment. script.js adds FAQ in the shared header and Questions & answers in the footer; affected public pages refresh the shared-script cache version. Regenerate the public knowledge manifest after page changes. Validate with the Knowledge integration suite, tools/check-knowledge-bulk.cjs, responsive public/portal browser checks and the palette check.

The public FAQ markup in faq/index.html delegates the header/footer to script.js; never add another static site header. Load /styles.css, /knowledge/widget.css and /faq/faq.css. knowledge/faq.js renders reviewed answer cards, source navigation and nonzero popularity counts with safe textContent. Request sequencing prevents older search responses from overwriting newer results; changing the popularity window refreshes results. Loading, result counts, empty/error states and aria-busy remain accessible. The full privacy notice stays in a native details disclosure. Validate desktop/mobile layout, one header, search and disclosure behavior before release.

Bulk approval in admin/knowledge/knowledge.js calls the existing source-save or candidate-decision endpoint sequentially with each captured revision and verified review confirmation. Existing CSRF, exact-right, evidence, provenance and stale-edit checks apply to every item. Source payloads preserve visibility, full body, transcript segments and provenance. Already approved records are excluded; source filters clear hidden selections. Failures do not stop subsequent records and remain selected after refresh for review. No batch API, schema migration or automatic FAQ publication is introduced. Validate selection, cancellation, partial stale failures, filtering, permissions and private visibility with node tools/check-knowledge-bulk.cjs.

Question controls are small circular question marks inside their content host, absolutely positioned so they cannot become extra grid cells. A shared tooltip lives outside clipped cards and describes interaction on hover and keyboard focus; accessible labels name the item. For details hosts, mount the button in the direct summary instead of the hidden details body. Capture the pathway title for context. Context clicks do not open underlying photo links or toggle disclosure cards. Mouse and keyboard checks cover every pathway while closed and open. The floating page control is also a question mark. The widget script version is 2026-10-18.2; its stylesheet remains 2026-10-18.1.

Migration 0050 adds catalog state, synchronization leases and manual source pauses. tools/build_knowledge_site.py generates knowledge-site-content.ts deterministically from the public build allowlist; it reads original HTML and linked local public documents without crawling external sites. Run it before validation. --check detects stale input; cloudflare/build-test-site.mjs also rejects stale hashes or new pages missing from the manifest. Generated content never scans private guides, arbitrary uploads, portal pages or AI FAQ answers.

knowledge-ingest.ts synchronizes this manifest on the first public search/FAQ request after a release, and refreshes published API projections within five minutes or on the existing ten-minute scheduler. Data changes invalidate discovery state; existing visibility triggers immediately exclude old managed evidence. Only current public projections are eligible. Manual pending/private/withdrawn sources pause synchronization; subsequent refreshes preserve that decision. Legacy literal website excerpts lose approval if no longer present in the released originals. Source changes revoke dependent FAQ approvals, which still require explicit reviewer action. The portal action is now Refresh public website catalog. FTS retrieval ranks the actual question terms first, context next, then full-text relevance; it uses original text passages and timestamps. Paid AI remains off, so responses are exact curated answers or clearly labeled source excerpts.

The October 16 release supersedes the preview-only restriction for the new live implementation. Test and production receive identical code and migration 0049, with separate D1/R2 data. The fictional preview stays separate. Brent explicitly requested test/production deployment and chose to keep paid services disabled. Both Worker environments therefore set KNOWLEDGE_AI_ENABLED=false and daily/monthly provider limits to zero. No recording is downloaded or transcribed, no OpenAI call is made, and no partner crawler or external search is enabled by this release.

The public /faq/ route and knowledge/widget.js provide contextual question buttons across public content, source citations, private feedback, deletion, and a same-tab handoff to the existing interest form. The assistant identifies itself as AI, states when live AI is off, and returns attributed approved extracts or exact curated answers rather than fabricated narrative. Private /journey/, /trip-account/ and /admin/ pages are excluded. A random browser ID estimates unique visitors; cross-device/shared-browser limitations are disclosed. Raw questions, answers, comments and unreviewed candidates expire after 30 days. Aggregate events remain for all-time popularity, with explicit visitor deletion removing that browser’s events. Reviewed generalized FAQ entries remain independently editable.

The authenticated /admin/knowledge/ workspace appears as Knowledge & FAQ in the shared left menu. Existing user configuration adds knowledge.view_queue, edit_answers, approve_reuse, publish_faq, manage_sources and view_analytics. Missing grants default to blocked; portal administrators have access. Every server action checks its exact right, portal, session and CSRF; the aggregate menu permission is not an action grant. Reviewers generalize wording, select original evidence, check privacy, approve reuse, and separately publish. A helpful rating never approves. Topic aliases, merges and individual candidate reclassification support grouping/splitting; analytics recompute distinct-browser counts after correction. Pins precede popularity; search relevance precedes pins and popularity. Ties use total questions, then question title. Recent means 30 days; all-time begins with release.

knowledge.ts owns /public/knowledge/{config,faqs,ask,feedback,conversation} and /admin/knowledge/{access,queue,sources,candidate,decision,topics,analytics,refresh}. knowledge-policy.ts validates evidence, safe same-site links, topics and rights. Migration 0049 creates sources, FTS5 search, questions, events, candidates, topics, transient limits and conservative usage reservations. Source corrections, visibility changes, withdrawals and deletes revoke dependent approvals. Managed public journey sources are immediately marked pending on upstream content/visibility changes; Refresh public journey catalog reprojects the same public API output and withdraws missing sources. Imported captions/text require review; video entries remain transcript_missing until complete segments are supplied. Never ingest raw portal records, contact/financial data, broad R2 listings, or AI answers as source evidence.

Source managers may add or correct full original text, captions, and complete timestamped transcripts; import WebVTT, SRT or JSON segments {start,end,text}. Approval requires original provenance, complete transcript segments for video/audio, and human verification. Corrections invalidate reuse/publication. Starter FAQ data in docs/content/knowledge-starter-faqs.json is checked against canonical pages by tools/seed_knowledge_faqs.py. Apply its idempotent SQL independently to each authorized environment; it preserves subsequent editor changes. No fictional fixtures are migrated. The public catalog now covers released public HTML text and image descriptions, linked local PDF/Word/text documents, resource descriptions, and published destinations, journeys, notes and stories. Public publication authorizes this original text for source search. Private pages, unpublished data, AI FAQ output and external embedded recordings are excluded. Videos require reviewed transcripts; scanned pages without text need OCR or approved descriptions. No paid processing is enabled.

The optional Responses adapter uses server-side OPENAI_API_KEY, pinned gpt-4.1-mini-2025-04-14, store:false, bounded evidence, strict structured output, original-source revision validation and no external tools. It is inactive. A future paid launch requires explicit authorization, separate test/production keys and positive limits. reserveKnowledgeUsage atomically reserves a conservative USD 0.02 per bounded text request before calling the provider, across concurrent calls, checking UTC day and calendar month. Failed calls retain reservations. Public questions are limited to 5/minute and 30/day/browser, plus 60/hour/IP. API billing is separate from ChatGPT; provider retention is separate from local deletion. Microphone transcription, automatic recording jobs, spoken OpenAI output, semantic embeddings and approved partner search remain disabled/unimplemented in this no-paid release; browser read-aloud is optional and disclosed.

Validate with tsc, vitest, tools/check-knowledge-live.cjs and Check-Color-Palette.ps1. The local QA server uses an in-memory database and synthetic admin and is never part of the build allowlist. Build tracked files only, apply migration 0049 independently to both D1 environments, deploy the same Worker and Pages version to both, and upload the same private guide HTML to isolated guide buckets. Confirm health, FAQ evidence, AI disabled, unauthorized queue rejection and public question/citation behavior after release. Unpublishing an FAQ or withdrawing a source takes effect immediately without redeployment. An application rollback must preserve the additive schema and not roll back business data.


## Internship knowledge assistant preview

Brent authorized commit, push, and deployment of the interactive mock version to preview only. `preview/knowledge/samples.mjs` supplies six explicitly fictional topics, sample FAQ entries, and synthetic visitor counts; bedding starts at 50 example visitors. `Use fictional sample answers and example FAQ counts` is on by default. Sample sources and dependent FAQs are unusable when it is off. The browser uses a new v2 storage key; Clear my demo removes both preview keys and restores starter examples. Mock approval remains confined to the preview, never official ministry evidence. The demo allows 20 questions/minute and 50 interactions/tab; no paid API, real transcript processing, or server permissions are enabled.

The same contextual entry point is demonstrated on photo captions and information cards using data-ask-source. The AI assistant concept remains identified as AI rather than a live person. Unknown answers offer the existing journey-interest form with no private question in the URL and no automatic submission. Extending this across site content and reusing the actual inquiry workflow is planned; intake must succeed before promising follow-up.

Brent authorized a separate tile on preview.hopesojourns.com. The working route is `/intern-assistant/`, built by `tools/build_knowledge_preview.py` through the existing public preview allowlist. `preview/knowledge/` contains the page, palette-based stylesheet, browser domain model, controller, and public-only source catalog. Current context includes the internship page, selected video, destination, and ministry; explicit question wording can override page context. The existing illustrative internship catalog is not evidence. The initial source lookup quotes three public website excerpts and lists 26 public journey videos with transcripts explicitly missing. No paid AI, microphone, external search, MMT write, or schema migration is enabled.

This is a sessionStorage demonstration, not authenticated MMT administration or server enforcement. Feedback cannot publish; proposal editing, evidence/privacy confirmation, reuse approval, and FAQ publication are separate. Source correction/withdrawal revokes dependent approvals. Topic aliases, correction/merge, distinct demo-visitor counting, all-time/30-day ordering, relevance, pins, analytics, and audit are demonstrable within one tab. Clear my demo removes that tab's data. No raw questions or feedback are transmitted. Do not enter private information into the publicly accessible demo workspace.

See `docs/architecture/Knowledge-Assistant-Preview-Plan.md` for verified stack/access, proposed isolated preview Worker/D1/R2 and granular server rights, full transcript processing, source versions and cache invalidation, retention, operating-cost assumptions, hard usage limits, and incomplete production gates. `tools/inventory_knowledge_videos.py` reads public catalog metadata without downloading recordings; the first scan found 28 unique video URLs with no catalog failures. Private recordings and out-of-catalog embeds need additional inventory. Run `tools/test-knowledge-preview.mjs`, `tools/check-knowledge-preview.cjs <origin>`, and the color check. Build the public allowlist, then deploy only to hopesojourns-preview on branch preview. Run Wrangler from preview/ to retain its existing public destination gateway in preview/functions. Do not deploy this exception to test or production; do not commit/push without a new explicit request.

## Mexico destination cooperation statement

destinations-public.js adds a Mexico-only cooperation statement and linked logo under Ministry partners when the public destination slug is mexico-city. Existing published partner text still comes from MMT. assets/metro-relief-circle.png is the unmodified image downloaded from https://www.metrorelief.org/images/MetroReliefURLIcon.png on October 8, 2026. styles.css defines the wrapping destination-partner layout and wraps long photo-credit URLs; the Mexico route and generic destination route refresh their relevant stylesheet and script cache versions. No database, API, permission, or portal editing changes are required. This local change is pending release.

## Combined portal release

Brent authorized committing, pushing, and deploying all pending application changes on October 8, 2026. Release revision 2026-10-08.1 combines inquiry follow-up and portal email, phone-entry formatting, Home layout, shared sign-in styling, and donation-contact association. Back up each database separately and apply only migration 0046 to each environment, then deploy the same Worker and allowlisted public artifact to test and production. Keep captured test email, disabled test shared sign-in and callbacks, private guide buckets, and live production integration settings isolated. Exclude private donor cleanup records and staff guides from Git and static public builds.

Home's layout is scoped by the ministry-home body class in admin/ministry/ministry.css. admin/planning.js renders the journey date badges and stacked follow-up panels; admin/ministry/ministry.js supplies the shortcut and Next actions containers. The existing Home finance component remains responsible for financial totals. All changed shared frontend resources use the October 8 cache revision. No additional financial or contact schema changes accompany the association fix.

## Donation contact association

Payment inbox review always offers Find an existing contact through the authenticated, paginated `/admin/people?search=` collection, without a Donor filter. The administrator chooses the result in Associate this gift with a contact; approval sends its personId and confirmDonor:true through the existing CSM approval route. Selection disables the new-contact fields. The gift attaches to the selected Person and the gift-save triggers promote Donor while removing only Potential Donor. Existing contact details and other relationships remain unchanged; correct a contact's primary email separately after verification.

In `src/csm-distribution.ts`, suggestions include full name, preferred first name plus surname, email, normalized phone, and saved CSM links. Automatic matching remains conservative. Individually confirmed new-donor details reuse a unique name-and-email or name-and-phone identity; US phone punctuation and a leading 1 are normalized. Conflicting evidence requires explicit contact selection. Name-only, phone-only, or other possible matches block creation unless the administrator separately confirms a genuinely different person with confirmNewDonor:true. This confirmation cannot bypass multiple strong identity matches. No financial, inbox, donor-link, or contact write occurs for a rejected approval. Tests cover changed email, ambiguous identities, explicit out-of-suggestion association, and genuine new donors. No schema migration is required. Application changes are included in the authorized October 8 paired release.

For authorized duplicate cleanup, first back up both contacts and enumerate all relational and JSON references. Preserve the established Person ID and history, move the gift, financial transaction, inbox match, and CSM donor link together, retain previous email details in private notes, and record before-images in audit_events. Guard against stale records and unexpected references; rehearse against SQLite before applying a transaction. Keep source payment payloads and all amounts unchanged, and verify the surviving contact, classifications, giving totals, and links afterward. Clean each environment independently; never synchronize business data.

## Inquiry workflow and portal email

Migration 0046 adds inquiry_workflows and inquiry_emails without altering contacts or financial records. A submission trigger creates an open follow-up with an available active administrator and a two-business-day deadline. Existing submissions are backfilled without sending historical emails; completed historical interests remain closed, while repeat submissions without an interest row remain open for review. Dated-trip acceptance links its workflow to the journey. Pending duplicates continue through the existing match review.

The authenticated /admin/inquiries collection and /admin/inquiries/:id routes require contact permissions. Journey linking or invitation transitions additionally require trip edit permission. Open inquiry updates require an eligible owner, real calendar date, and next action; closure requires a reason. Transactional revision guards prevent stale writes. Linking uses Interested/Invited membership without budget assignment, directory visibility, or access grants. Existing membership statuses are preserved. Future-list and conversation history remain available after linking.

admin/inquiries.js supplies request detail and the grouped/filterable interest-list dialog. admin/planning.js shows follow-ups from /admin/planning/dashboard. Inbox requests remain actionable until explicit inquiry closure; generic completion/deletion cannot bypass this. Existing general-task behavior is unchanged.

inquiry-email.ts uses the existing Resend configuration and configured sender/reply-to (default admin@hopesojourns.com). New intake acknowledgment delivery occurs only after the intake transaction commits; failures do not roll back intake. Test always captures. POST /admin/submissions/:id/replies requires a stable client sendId, stores a frozen payload, and sends directly. Sent status means provider acceptance. Failed delivery is retryable; uncertain delivery retains the same payload/key and cannot retry after 23 hours without provider verification. Concurrent sends use an atomic claim. /admin/inquiries/:id/emails/:emailId retries only a matching inquiry email. Credentials and provider error bodies are never exposed. Legacy email-client replies retain their manual sent action.

Only saving a traveler as Confirmed invokes assignTravelerBudget. Earlier Interested, Invited, Applied, Approved, and Waitlisted statuses create no automatic account/charges. Existing accounts and charges are preserved; status changes never delete financial history. Acceptance and portal credentials remain deliberate separate operations.

The public interest form progressively masks US numbers, preserves international +country numbers, and submits to the existing canonical phone validation. Its handler is excluded from the shared completed-number formatter. Automated tests cover the workflow, idempotent/uncertain delivery, permissions/CSRF, and financial separation; the browser check covers actual phone input and responsive inquiry controls. Local pending release; apply migration before deploying Worker and frontend together.

## Home financial summary

`admin/ministry/home-finance.js` loads included operating ledger totals from the existing authenticated `/admin/finance/records` endpoint for the America/Chicago current calendar year and all time. Server aggregates include every matching record, not only the first page; transfers and excluded/needs-review records are omitted. Income uses net ledger amounts. Ministry Home calls the helper after planning renders; stale detached responses are ignored. Finance Through-date queries use an exclusive next-day boundary so timestamped December 31 records count. No schema or financial-record changes. Links open the full Income/Expenses lists, with their normal filters.

## People column filtering

`admin/contact-column-filters.js` supplies the People list header checklists and local selection matching. `loadPeople` continues to retrieve every page matching the main search/filter form before supplying records to the column filters. Choices come from those records, with selected values retained when the main search changes. Match any selected contact type, match the selected organization, and require both columns when both are active. Blank values are selectable. The list count and alphabet navigation use the resulting records; zero matches retain filter controls. A form reset clears both selections. People CSV downloads retain the existing server-generated columns and escaping, then filter complete CSV records by the selected contact IDs, including quoted multiline notes. Selections last only for this page session and apply to the People list, not Contact spreadsheet or other workspaces. No API, schema, record, or permission change is required.


## Itinerary categories and compatibility

Migration `0041_itinerary_categories.sql` adds `itinerary_category`, JSON `itinerary_tags`, public JSON `itinerary_details`, private JSON `itinerary_private`, `end_date`, `end_time`, and an optional `ministry_id` foreign key to `trip_content`. It backfills existing travel subtypes as transportation and leaves existing IDs, content, travel fields, timestamps, devotional links, visibility, photos, and other records intact. Other existing itinerary records default to daily. Apply the additive migration before the matching application release; migrate test and production independently, without copying business data.

The editor now selects Type Itinerary followed by category: daily, transportation, lodging, meal, ministry, worship, meeting, activity, rest, or general. `admin/trips/itinerary-form.js` keeps the `HSTravelForm` interface used by the Content form. Date and title suffice for a quick itinerary; transportation still requires departure location. Existing API/workbook travel types remain accepted and are mapped to `content_type=itinerary` with `itinerary_kind=travel`, retaining migration 0040 visibility triggers. Admin/traveler APIs still expose travel types for legacy compatibility. Explicit reclassification away from transportation clears old transport fields, as before. Departure and arrival times are local; cross-zone date ordering is not rejected.

`src/itinerary.ts` validates category tags and allowlisted public/private detail fields. `saveContent` writes metadata and content in one database batch. Omitted new metadata is preserved on legacy edits and old workbook imports. Current workbook exports include all metadata, including private fields for authenticated staff; do not share those workbooks with travelers. Templates retain category/tags, exclude transportation, and omit booking details and ministry links. Readiness permits itinerary items with an empty optional description.

Authenticated `GET /admin/trips/:id/itinerary-ministries?q=` requires Contacts read access. POST requires Contacts editing plus trip editing and CSRF. Search uses names, city/region, email, phone, and website. Creation normalizes names, compares similar names and email/phone/site, blocks an exact normalized name, and returns possible matches for explicit review. A review token is bound to the proposed details and catalog version. The insert is conditional on the catalog remaining unchanged; concurrent changes require a new check. No automatic merge occurs. Creation is audited and links the selected ministry ID only when the itinerary is saved.

`journey/itinerary.js` supplies category labels, safe text rendering, category tags, and date grouping shared with the admin planner and traveler packet. Devotionals always belong to worship regardless of legacy metadata; existing devotional anchors remain stable. The traveler portal offers All sections, By day, and populated category views. Lodging appears through check-out; transport appears across departure/arrival dates. Private booking JSON and linked ministry IDs are excluded from the portal response. The renderer only uses the allowlisted public details. Publication status and audience checks remain in force.

Validate migration against pre-0041 fixtures, legacy travel CRUD, quick entry, date validation, duplicate ministry review, publication privacy, templates, workbook round trips, and traveler category/day rendering. Preview against an isolated fixture database. Never use live business data as a test fixture. Update cache versions for the shared helper and dependent scripts together.

## CSM direct-bank donation review

CSM Ledger remains the source of record for direct-bank income. Its ledger migration `0009_income_donation_delivery.sql` adds `income_kind`, optional `donor_email`, and frozen HS delivery payload/status columns to the existing `income` table. Existing entries default to `other` and must be explicitly classified as donations; no data are migrated or sent automatically. The CSM Income form and list support this classification and the **Send to HS review** action. The CSM Giving activity list remains PayPal plus personally received gifts and links to Ledger Income for manual donations.

Authenticated, CSRF-checked `POST /api/admin/records/income/:id/send-to-hope` accepts only included, paid, HS-designated donations with exactly one full-amount recorded payment. PayPal/Venmo/Zelle sources are rejected to avoid duplicating the existing giving workflows. An explicit confirmation rejects an already recorded CSM gift. The Worker stores a frozen message before the service-binding call; retries reuse `HopeSojourns:ledger-income:<income-id>` so an uncertain response cannot create another HS inbox item. CSM refuses edits/deletes to the source income and payment once queued. Approval and denial callbacks update the CSM income delivery status and audit trail.

Both CSM and HS distribution contracts accept `LEDGER_DONATION` only with matching `ledgerIncome.incomeId`, source ID, positive USD amount, zero fee, completed status, and Hope Sojourns destination. HS uses the existing secret-protected inbox, donor matching, approval, financial transaction, and ledger write. The inbox displays the CSM payment method/reference and explicitly explains that approval is a second ministry view of the same CSM bank receipt. No CSM business data are copied to HS test. Apply the CSM ledger migration before deploying the CSM Worker/assets; deploy matching HS contract/Worker/assets to isolated test and production. Validate retry/idempotency, finance permissions, donor attribution, and absence of duplicate bank income.

## Scripture links and Day 1 hymns

`journey/content-format.js` recognizes canonical book names, chapter and verse ranges, and same-book shorthand such as `Revelation 21:1–7; 22:1–5`. It builds individual Bible Gateway passage URLs with the NIV version using DOM text nodes and anchors, not HTML substitution. Links open in a new tab with `noopener noreferrer`. The formatter is shared by the traveler portal, past-trip stories, and downloaded traveler packets; the admin trip content cards, day planner, and devotional library metadata use its link helper. Editor text remains plain text. Keep the formatter loaded before the dependent scripts and update asset versions when changing it.

Migration `0039_day_one_hymns.sql` inserts the user-supplied To God Be the Glory and Amazing Grace section before the closing prayer in the Day 1 Feast Bible Study master and its existing trip copy. The migration targets those two IDs, preserves the surrounding content and visibility, and skips an existing hymn section. Apply the same migration separately to isolated test and production databases only as part of an authorized release. It does not synchronize later edits between master and trip copy.

## Ministry Home presentation

Local redesign pending separate release. admin/ministry/ministry.js scopes the Home presentation with the ministry-home body class, clears it on other routes, and places the planning region after the action shortcuts and before Next actions. admin/planning.js retains the existing dashboard and readiness APIs, trip eligibility, permissions, task links, and session-only recent trips. It adds date/status markup and accessible native progress indicators with text counts. Missing dates show Dates pending. No business records, readiness states, routes, or database schema change.

All added styles are scoped to ministry-home in admin/ministry/ministry.css. The ministry HTML versions its stylesheet and both changed scripts as 2026-09-24.3. Validate desktop and mobile layouts, non-Home route styling, syntax, and the palette. Refresh the private user guide's page-reference fields from its final rendered PDF using tools/refresh_mmt_guide_page_references.py before synchronization.

## Expense purpose and transfer review

Release authorized September 24, 2026. Migration 0038 adds nullable finance_review.expense_purpose: operations, outreach, trip, ministry_support. Existing rows stay unclassified. A trigger defaults only new operating expenses without a source trip or trip_expense purpose to operations. No business data are copied between environments.

Finance bootstrap includes trip status. Selecting Trip expenses requires a draft, recruiting, confirmed, or full trip. API checks and database triggers enforce this. An unchanged previously classified trip remains reviewable after completion. Source-linked trip expenses keep their original trip. Expense purpose is separate from category, source transaction purpose, report status, and reimbursement flags. Purpose filtering applies to list totals, CSV, and printed reports.

POST /admin/finance/review/:id/transfer requires finance edit permission, CSRF, current ledger/review timestamps, confirmation, and a reason. Only operating expenses without a source trip/account or charitable amount can be reclassified. The atomic update and audit retain the record, source, receipts, and review flags. Internal transfers remain in the full ledger and are excluded from operating totals. Review saves also check timestamps to prevent stale overwrites.

Validation: finance-workspace regression tests, complete backend suite, TypeScript, browser controls, and color palette. Apply migration 0038 before the matching Worker and finance assets during an explicitly authorized release.

## Authenticated MMT user guide

The canonical operating manual remains `docs/user/Hope-Sojourns-MMT-User-Guide.md`, with a private mirror in `ChristianStepsDoco/HopeSojourns/UserGuides`. The GitHub repository is public, so its Markdown and Word copies are Git-ignored. Update this guide with every change and verify its refreshed page references against the final rendered pages before syncing or releasing. Running `tools/build_mmt_user_guide.py` regenerates the Word edition and escaped `.tmp/mmt-user-guide.html`. Never commit any of these files or place the guide HTML in the public Pages artifact or Worker source bundle. For an authorized release, upload that same generated file to `mmt-user-guide.html` in the private `hope-sojourns-guides-test` and `hope-sojourns-guides-production` R2 buckets. The `GUIDES` bindings are isolated from each other and from expense-receipt storage; neither bucket may have a public development URL or custom domain.

Authenticated GET `/api/interest/admin/user-guide` runs the existing MMT session check before retrieving the private R2 object and requires an active Hope Sojourns account with its temporary-password change completed. `/admin/user-guide` maps to the self-access section, so any signed-in member can read it without receiving an unrelated work-area permission. The response streams the object without caching and disables indexing, framing, scripts, and form actions. An unauthenticated or expired session returns 401 without guide content; a missing guide object fails closed with 503. There is no website edit route; Word and Markdown remain the editable sources outside the portal.

`admin/mmt-navigation.js` places one guide link in the footer of each authenticated workspace and removes it on sign-out. The original admin page reuses its existing footer; other workspaces receive a shared footer. `admin/mmt-navigation.css` aligns it beside the sidebar and on phones. `admin/mmt-user-guide.css` styles the read-only HTML from shared palette tokens. Only portal workspaces link to the guide. Release the updated Worker, Pages assets, and private guide objects to the two isolated environments together only after explicit authorization; no database migration is needed. Test a copied URL in a signed-out browser and with an expired session, then verify the footer and guide in each signed-in workspace.

## Contact giving history

GET /admin/people/:id includes a giving object for viewers with Finances read or edit permission (or administrators); other contact viewers receive giving: null. The existing Contacts permission remains required. src/contact-giving.ts reads donation_gifts by person ID, joining trip titles, without changing financial records. This shared view preserves each split donor's original gift date and charitable share and avoids counting the parent donation again. Pending payment inbox items, unlinked gifts, expenses, and noncharitable trip payments are not included. Existing approved CSM, manual, and imported gifts are included when linked to the contact and assigned a charitable amount.

The rolling date window starts two calendar years before today and includes today in America/Chicago. A leap-day start is clamped to February 28. Future gifts are excluded. All matching gift rows are returned, newest first, with no silent result limit; totals sum rounded integer cents. The response supplies startDate, endDate, total, and gifts with date, amount, paymentMethod, category, purpose, note, and tripTitle. admin/admin.js renders the card with existing responsive components and safe text nodes. No migration is required. Released to test and production September 23, 2026.

Validate with the contact-giving, donation-splits, and contact-card-disclosure test suites, TypeScript checking, JavaScript syntax checking, and Check-Color-Palette.ps1. Coverage includes the inclusive period boundaries, Chicago date rollover, leap days, unrelated contacts, unlinked gifts, noncharitable payments, split attribution, pre-fee totals, empty history, and finance permission filtering.

## Portal planning and contact review

Version 4.9 planning and contact review reached both portals on September 23, 2026. test.hopesojourns.com manages a one-time copy of live business records in a separate D1 database and private R2 bucket. Business data in test never synchronize to production. Live sessions, passwords, reset links, invite tokens, and email queues are excluded. Test email and Christian Steps callbacks are blocked in application code, shared sign-in is disabled, and production routes remain unchanged. The copied trips require independent traveler credentials before portal access. Future authorized releases deploy the same application to both portals until Brent says otherwise; data and environment settings remain isolated.

Migration 0035 adds ministry_tasks, trip_reviews, and trip_templates. The authenticated /admin/planning APIs provide a permission-filtered dashboard, task editing with optimistic revisions, explicit readiness approvals, and reusable templates. Task access requires access to every linked workspace; a task linked to a contact and trip requires both. General tasks use Inbox permission. Tasks support active MMT owners, due dates, completion, cancellation, and reopening. Contact profiles link to their follow-up tasks. No automatic emails are sent.

Readiness separates record entry from explicit human review. Team, content, logistics, and budget reviews record the reviewer, timestamp, note, and a fingerprint of the relevant data. Changing that data invalidates the approval. Placeholders, unpublished traveler drafts, missing team members, open tasks, and unfinished estimates prevent the corresponding review. A budget can be Not applicable only while there are no active monetary costs, charges, or received payments, and requires a reason. A Completed trip with future end dates produces a warning; no existing trip statuses are automatically changed.

Templates snapshot only explicitly selected non-admin content and optional budget structure. Creating a new trip shifts dated content relative to the new start date, makes copied content traveler-only drafts, and resets cost estimates and actuals. It copies no travelers, accounts, payments, notes, credentials, media, or approvals. Content body text must be reviewed for destination-specific details before saving a template. Archived templates do not affect existing trips. A template that exceeds the new trip duration is rejected atomically.

The shared admin/planning.js and planning.css provide task forms and home planning cards. admin/trips/planning.js supplies grouped trip work areas, daily content planning, readiness, templates, and traveler packets. Legacy trip overview links redirect to the single Trips workspace. Financial imports remain accessible within Finances. Home includes upcoming trips, open tasks, preparation counts, and session-only recent trips. The shared journey/traveler-packet.js downloads escaped, self-contained HTML for offline reading and browser printing or Save as PDF. Only published public/traveler content is included; selected admin-exported contacts honor directory visibility. Links require connectivity and a saved packet does not update automatically.

### Interested submission review

Migration 0036 adds a staged interest_intake and one-decision-per-submission ledger. Potential duplicates never create a people row, change contact types, or attach interests until reviewed. Matching compares nonempty normalized email OR phone, irrespective of names. Email comparisons trim surrounding spaces and ignore case; phone comparisons ignore formatting and equivalent US leading country codes. All matching contacts are returned with email, phone, or both as the reason.

The legacy people uniqueness constraint is replaced with a partial unique index applying to ordinary contacts. An explicit approved_duplicate flag permits an intentionally separate, identical contact after review. The migration preserves contact types, languages, areas, trip links, ministry links, tasks, and nullable financial/account person references during the table rebuild. Run it transactionally with deferred foreign-key checks and validate existing relationships before release. Never apply only fragments of this migration.

A contact revision counter and transactional guard recheck the contact set before a normal insertion or review approval. A racing insertion causes a fresh match pass; stale review screens return a conflict. Idempotency keys and request fingerprints deduplicate submissions. Each approval decision is inserted under a unique intake key in the same transaction as contact edits and interest attachment, so a retry cannot apply it twice. Public confirmation is identical for matched and unmatched submissions and does not disclose contact existence. Original submitted values remain in the intake snapshot; invite tokens are excluded from that snapshot.

The /admin/interest-reviews/:id endpoint requires contact read/edit access, with trip edit access additionally required when approval attaches a dated trip. Add as new requires explicit separate-contact confirmation. Update existing permits choosing any current match and selecting a strict allowlist of submitted fields; unchecked fields and unrelated history remain unchanged. Reject changes no contact. Audit history records reviewer, action, selected fields, decision time, and resulting contact. Pending reviews appear as actionable Inbox items and cannot be dismissed using generic Complete or Delete. A review decision resolves that item; any attached interest keeps its normal follow-up workflow.

Validation includes normalized and conflicting matches, all three decisions, intentional identical contacts, stale screens, concurrent matching, retry protection, permissions, CSRF, migration preservation, template isolation/date shifting, readiness invalidation, and escaped packet exports. Local previews use synthetic records only and must never enter a deployment bundle.


## Trip memories and public trip stories

The shared media viewer in journey/memories-view.js opens both photo and video tiles in a native modal dialog. The collection passes its final sorted or preserved mixed-media sequence to the viewer. Previous/Next and left/right arrows wrap within that sequence; arrows on native video controls retain their normal seeking behavior. Close and Escape unload active video sources, remove the dialog, restore background scrolling, and return focus to the opening tile. The heading labels the dialog; captions, credits, an announced item counter, and media-error messages update for each item. memories.css uses proportional contain sizing and a sticky header for full-frame display on phones. Cache versions are synchronized in traveler, dated-trip, past-story, and staff-trip pages. No API or database changes are needed.

Additional destination associations use migration `0048_trip_destinations.sql`. `trip_destinations` supplements `trips.opportunity_id`; it does not replace the primary opportunity or duplicate trip, traveler, media, or publication records. The public destination list, individual destination departures, opportunity-filtered trip list, and destination-filtered published-story list match either the primary destination or a supplemental link. EXISTS predicates prevent duplicate cards when both match. Hidden supplemental destinations are excluded; existing trip visibility and published-story checks remain in force. The story keeps its original destination snapshot and canonical URL. A Traveling trip does not become a past story automatically: completion, elapsed end date, and explicit story publication still apply.

Additional links currently require staff maintenance rather than a new portal control. After an authorized release, apply migration 0048 independently to each environment, validate destination and trip IDs in the target environment, and insert only the specifically requested production associations with an audit event. Keep test business data separate; do not seed this trip or its summaries in the migration. Back up the relevant trip and link rows before a change. Removing a supplemental link removes only that association; it does not delete the trip or its story. Run `trip-destinations.test.ts` with the destination, trip-following, and trip-memories tests. Released to test and production on October 15, 2026.

The viewer recognizes an explicit numbered title suffix such as “Light Group interview — Part 1 of 3.” When that video ends, it starts only a uniquely identified next numbered video with the same normalized title prefix, recording date, and part total in the current collection, even if other media appears between the parts. Final parts, missing or duplicate part numbers, unrelated videos, and photos do not auto-advance. The bottom-of-popup continuation note uses semantic emphasis inside parentheses and is hidden unless the same next-part lookup succeeds for the displayed item. Stale ended events after manual navigation or closing are ignored; autoplay rejection retains the Press Play fallback. No API, schema, or business-data changes are required. This local change is pending release.

This feature adds administrator-managed trip photos and dated notes. Open a trip, choose Photos & memories, upload images or write notes, then choose Show in traveler portal for each item. Removed items can be restored. Traveler submissions are not enabled in this version.

Migration 0032 adds trip_memories and trip_publications. Photo bytes use the existing private RECEIPTS bucket under trip-memories/{tripId}/; metadata stays in D1. Browser uploads resize to 2000 pixels and encode JPEG, stripping original metadata. The API accepts signature-checked JPEG, PNG, and WebP up to 6 MB. Original images remain on the uploader's device. A trip supports 300 active memories; each upload batch supports 30 photos. Server text limits and publication size limits bound storage and responses.

The authenticated /admin/trips/:tripId/memories routes list, upload, edit, soft-delete, restore, and serve images. Mutations require trip edit permission, CSRF, and revision matching for existing records. Portal sessions return only visible, active memories; /portal/trips/:tripId/photos/:id enforces the session's exact trip and current visibility. Object keys are never exposed to browser responses.

Story memory_ids are ordered: buildDraft resolves the submitted IDs in their exact sequence after validating availability and uniqueness. The editor restores draft order, appends newly available memories, and moves existing DOM rows without changing selections or unsaved narrative fields. HSTripMemoriesView.story passes preserveOrder to collection; live feeds keep chronological ordering. No schema migration is required. Cover reverse-date draft/published ordering in trip-memories.test.ts.

Past-trip story provides section-scoped Select all and Clear all buttons for content_ids and memory_ids in admin/trips/memories.js. The content selector excludes itinerary_kind=travel to match the publication endpoint. Save progress and errors appear in both story status regions. Buttons change enabled checkboxes only, preserve gallery order, and do not submit, save, or publish. Both controls are disabled for empty sections and read-only users; the handler also checks read-only access.

Past-trip story lets administrators select a published destination, write a title and summary, and choose specific memories and published traveler/public content. Save and preview stores a private snapshot through /publication/draft. Publish this version uses /publication/publish and requires Completed status and an elapsed trip end date. /publication/unpublish removes public access while retaining the private draft. All publication writes compare revisions; edits to source material never silently change a published snapshot.

The public /public/trip-stories API lists summaries, optionally filtered by destination slug. /public/trip-stories/:slug returns the reviewed snapshot; its /photos/:id route serves only a photo selected in that snapshot. Responses use no-store. Public snapshots omit finances, contact records, admin-only content, and storage keys. Source photo deletion retains stored bytes for published snapshots. Unpublishing disables story and image routes, but cannot retract copies visitors previously downloaded.

The shared journey/memories-view.js and memories.css render traveler galleries, notes, and public stories. Admin editing lives in admin/trips/memories.js. Published stories appear in /past-trips/, in each destination's past-trips section, and at /past-trips/story/?trip=slug. Existing archive entries remain. Integration tests cover publication separation, snapshot stability, cross-trip photo access, visibility, stale edits, invalid images, CSRF, and read-only permissions. The full backend suite passes 161 tests.

The initial feature was deployed from c7b4cab on September 22, 2026. Permanent deletion requires migration 0033 before the updated Worker and Pages bundle. Release remains subject to explicit user authorization. Use the existing static build allowlist; never include local preview fixtures or QA outputs.

Administrators can permanently delete a removed memory through DELETE /admin/trips/:tripId/memories/:id/permanent with revision and confirm=true. This action requires an effective portal administrator, authenticated CSRF, and an already-removed item. The UI names the item and warns that the item and stored media cannot be restored. An item referenced by a saved preview or published story must be removed from those versions first.

Migration 0033 adds purge_pending and database triggers protecting snapshot references. The delete operation atomically locks an unreferenced, removed row before deleting its R2 object, then removes the row and records a content-free audit event. A storage or final database failure leaves a locked item that can be retried from Removed items; it cannot be edited or restored. Snapshot triggers prevent concurrent saves from referencing a locked or missing memory. Tests cover stale revisions, confirmation, administrator-only access, cross-trip isolation, snapshot protection, and interrupted deletion retries.

Traveler gallery sizing is scoped to .journey-page in journey/memories.css: two equal columns above 600 pixels and one column on smaller screens. memories-view.js sorts a filtered photo/video array by event_date ascending, with undated images last and creation time then ID as tie-breakers, without mutating the incoming collection. Existing full-image links remain and have descriptive accessible labels. Shared renderer and stylesheet references use version 2026-09-22.4. Migration 0034 is required for video support in this release.

Migration 0034 rebuilds trip_memories to allow video while preserving all columns, indexes, records, and snapshot-protection triggers. MP4/WebM container signatures are checked server-side; photo validation stays at 6 MB and video uploads are bounded at 20 MB plus multipart overhead. Uploads use existing private R2 storage. Existing image/photos media routes also serve videos with authenticated portal checks or reviewed public snapshot checks, Content-Type, no-store, Content-Length, Accept-Ranges, and valid single-byte-range responses (206/416) for seeking. The Worker does not transcode; the browser optimization step prepares supported MP4/WebM uploads. Videos use the same edit, remove, restore, protected permanent-delete, and selected public-story lifecycle as photos. Tests cover video byte ranges, invalid files, size limits, cross-trip isolation, and snapshot access after removal. Deploy migration 0034 before the updated Worker and frontend assets.

admin/trips/media-optimize.js performs local browser optimization before the existing multipart upload. Photos resize to a 1600-pixel maximum edge and encode WebP at 0.78 quality, with JPEG fallback. Video uses a lazy-loaded, self-hosted Mediabunny 1.59.0 bundle and WebCodecs: MP4/H.264/AAC first, then WebM/VP9 or VP8/Opus if encoding fails. Video dimensions fit within 1280 by 720 (orientation preserved), with up to 30 fps, a duration-adjusted bitrate up to 1.5 Mbps, and 96 kbps audio. Longer clips use a lower resolution when needed to target 18 MB within the 20 MB server limit. Conversion rejects discarded audio/video tracks, handles cancellation and timeout, and releases resources. Original MP4/WebM or JPEG/PNG/WebP files are retained when smaller; no new storage is used for original copies. New uploads only are optimized. Rebuild the pinned library with npm ci --ignore-scripts and npm run build in tools/media-upload; its lockfile and MPL-2.0 license/source notice accompany the self-hosted bundle. No external media service receives the files. Browser QA verified photo/video size reduction, unchanged video duration and audio presence, and cancellation. Asset version 2026-09-22.5 loads the optimizer before the editor.

## Shared MMT navigation

All six authenticated workspaces load admin/mmt-navigation.js and admin/mmt-navigation.css. HSMmtNav.mount(user) builds one permission-aware link catalogue after session validation. Home and the logo target /admin/ministry/. Trips, People and ministry, Finances, and Account and settings use native details elements; the current group opens when the route changes. Same-page hashes, browser Back, trip detail queries, and account rerenders keep the current link synchronized. Session permissions and all server checks remain authoritative. Forced password setup retains its restricted navigation. Sign-out uses the session CSRF token; login transitions remove the authenticated sidebar layout.

The shared component owns sidebar styling and menu visibility. Existing page-specific content layouts remain intact. The responsive menu starts collapsed on small screens, with an accessible Show menu button; desktop navigation remains visible by default. The former sidebar markup remains as a fallback before authentication. Validate transitions between each workspace, manual disclosure controls, the logo, account rerenders, narrow screens, and permission restrictions before release.

## Devotional library

Open Devotional library from the Trips sidebar or toolbar, or use /admin/trips/?library=devotionals. Search matches every entered word against title, Scripture references, topics, and content. Add or edit masters with separate Scripture and comma-separated topic fields. The Trips and dates section shows original use and saved trip copies, including dates, draft/published status, and removed assignments. Deletion is reversible through Show deleted and does not change trip copies.

In a trip's Content tab, choose a devotional, select a date, and copy it into the trip editor. Personalize and save that copy. An empty generated devotional for that date is filled instead of creating a duplicate; nonempty studies are preserved. New trip-only devotionals can optionally be saved as a library master with the checkbox in the trip editor. Newly created trips open the Content tab. Hidden editor IDs are cleared after save/cancel and when changing trips.

API routes live under /api/interest/admin/trip-platform/devotionals and use existing trip permissions and CSRF enforcement. GET lists active or deleted masters; POST creates; GET /:id returns the master and usage; PUT /:id saves; DELETE /:id soft-deletes; POST /:id/restore restores. Updates require updatedAt to detect stale edits. Migration 0029 adds devotional_library, trip_content.devotional_id, devotional_usage, and transactional usage triggers. Migration 0030 seeds 13 completed Greece 2026 studies with original-use history; 0031 seeds eight FOT studies from the verified live text and links existing copies without rewriting their content or publication settings. Mexico currently has only six empty devotional templates; completed Mexico source text is still needed.

Trip content saves batch optional master creation, trip copy, and audit entries atomically. Editing a trip never updates the master. Usage triggers preserve history after deletion, date changes, or conversion to another content type. Library data is available only through authenticated admin APIs, not the public static build. Do not add outputs/devotional-library to the public build allowlist. The approved public homepage, shared stylesheet, and navigation must remain unchanged when releasing library updates.

Validation: database-backed library tests cover independent copies, empty-day replacement, history, soft deletion/restoration, unsafe links, stale versions, CSRF, anonymous requests, and read-only permissions. The full backend suite passes 153 checks. Browser checks cover Scripture search, trip copying, and master/history visibility. For rollout, apply migrations to test, deploy test worker, apply production migrations, deploy production worker, then deploy the Pages bundle. Verify the homepage and both admin and traveler portal assets after release.


## Devotional day navigation

`studyDays()` in journey.js groups devotional records by event_date, sorts days chronologically, and renders native details and summary elements with stable date-based anchors. Trip day numbers use UTC date differences from trip.start_date, not the visible entry index; this preserves numbering when drafts are withheld. Undated records remain separate, with a title-derived day or Additional study label. Scripture references come from standalone Read aloud from the NIV, Scripture, Scripture reading, or Bible reading labels. Unknown readings show a neutral prompt to read inside.

Day links open, focus, and scroll to the matching banner, including when the same link is selected again. Initial and changed URL fragments open the matching day after the asynchronous portal render. Native keyboard toggling remains available. Multiple entries on one date share a banner and retain their individual bodies. No API, database, or publication changes are involved. The journey asset version is 2026-09-21.3; this day-navigation enhancement is deployed September 21, 2026.

## Traveler study formatting

`journey/content-format.js` exposes `HSJourneyContent.render(text, { study })` and `HSJourneyContent.appendScriptureLinks(element, text)`. The journey page loads it before `journey.js`; the changed scripts use asset version `2026-09-26.1`. Render saved content with DOM creation and textContent, never HTML substitution. Blank lines form paragraphs; devotional content additionally recognizes short uppercase section headings, talking-point sections, and closing prayers. Explicit numbered and bulleted lines become native lists. Known Scripture, focus, and leader-reminder labels are emphasized. Whole-line `NIV reading: https://...` entries remain descriptive HTTPS links; individual Scripture references become separate Bible Gateway anchors. Invalid links and raw HTML stay plain text.

Study-specific presentation applies to every record whose content_type is devotional, including Bible studies in that category. All other content keeps paragraph breaks and explicit lists without study-heading inference. Existing drafts gain the formatting when normally published. The original typography update required no data migration and was deployed September 21, 2026 as Pages deployment 7f15e692; the Day 1 hymns use migration 0039. Preserve the portal session API and its existing publication filtering.

## Dated trip preview layout

The dated-trip preview at /trip/ uses trip/trip.css inside the shared fixed-width shell. Hero padding must stay bounded rather than using viewport-minus-content calculations. Validate /trip/ with representative API data at 320, 390, 760, 820, 1378, 1920, and 2560px for overflow and intersecting hero columns. The trip stylesheet version is 2026-09-20.1. Displayed dates come directly from the saved trip record.

## Shared trip password display

The traveler credential card shows a masked current-password field. Trip editors can use its eye button while the card remains locked. The browser retrieves plaintext only on that action through authenticated `GET /admin/trips/:id/portal-credential`, which additionally requires trip edit permission and returns `no-store, private`. Read-only users cannot reveal passwords. Ordinary workspace responses contain only `portalCredential.canReveal` and `portalCredential.available`, not the recoverable password. The revealed value stays only in the input and is cleared when hidden, unlocked, refreshed, switched to another trip, or signed out. Never put it in local storage, audit metadata, exports, public responses, or traveler responses.

Migration `0028_trip_portal_password_display.sql` adds `trip_portal_passwords` separately from `trips`. Saving credentials writes an AES-GCM encrypted copy atomically with the existing PBKDF2 hash, salt, and session deletion. The display key is SHA-256 derived with a versioned domain prefix from the environment's existing `ADMIN_SESSION_SECRET`; each save has a fresh 12-byte IV and authenticates the trip ID as additional data. No plaintext is stored in D1. Keep the session secret available for display; rotating it makes prior display copies unreadable until the password is saved again, but does not affect password-hash verification for traveler sign-in. Decryption failures return a friendly re-save message without logging credential contents.

Older credentials have only one-way hashes and cannot be recovered. The card explains that an editor must unlock and save the password again, which may be the same password if known. Saving still signs out all existing traveler sessions. Apply migration 0028 before releasing the matching Worker and trip-admin assets, only after explicit deployment authorization. This change is local pending release. Regression tests cover retrieval, encryption, legacy credentials, permissions, CSRF, secret rotation, and session revocation.

## Inbox completion and trash

GET /admin/ministry/inbox returns source-visible notices with saved completion or deletion state and a canManage flag. POST to the same route accepts itemId and action: complete, reopen, delete, or restore. Actions require inbox edit access, source visibility, and the existing authenticated CSRF checks. The state change and audit entry are saved in one database batch. These actions organize the shared inbox for all authorized users; they never approve payments, finish budgets, or modify source records.

Apply migration 0027_ministry_inbox_states.sql before releasing the updated Worker and ministry UI. It adds a separate state table keyed by prefixed source IDs, preserving the prior manual completion state while an item is in Trash. Reopen removes the manual override and uses the current source status. Restore preserves prior manual completion or uses the current source status. Source visibility and the existing recent-source limits still apply; this is not an unlimited historical archive. Local regression tests cover the action lifecycle, source preservation, validation, CSRF, and read-only or inaccessible-source denial.

## Contact directory and spreadsheet

Contacts use compact summary cards without inline follow-up inputs or selection tools. Default order is last name A–Z. Show an alphabet above the filtered contact list containing only initials present in last names; clicking a letter instantly scrolls to and focuses its first contact. Normalize accented initials to their base letter, retain other Unicode letters, and omit blank or nonletter initials without hiding those contacts. Explicit alternative sort choices remain available.

Keep Last Contacted date and notes editing, row saves, selection, bulk updates, and personalized-document tools in Spreadsheet. The table has its own keyboard-focusable region with horizontal and vertical scrolling, a viewport-relative height limit, and sticky column headings, including on small screens. Bulk tools remain outside the table scrolling region. Preserve the separate Latest activity display and 50-character note limit. Ledger transfer amounts use the existing shared info color token.

The Contacts loader requests all filtered /people pages in batches of 50, using the existing authenticated API, before building the letter navigation. It deduplicates by contact ID and ignores superseded loads and results arriving after a view change. Contacts hide pagination; Spreadsheet and Requests keep their existing pagination. An empty sort selection resolves to name_asc for Contacts and newest elsewhere. No API or schema change is needed. The spreadsheet table deliberately does not use the mobile card transformation applied to other responsive tables. Follow-up saves continue to use /contacts/bulk-activity with its existing permissions and batch limit.

## Trip budget funding and bulk updates

The trip workspace loads admin/trips/budget-tools.js before trips.js. It renders estimated costs, recorded actual costs, active funding allocations, variance, and remaining funding. A zero actual amount is treated as not recorded unless the cost is Paid. Canceled costs and allocations are excluded. Allocation totals include Planned, Confirmed, and Paid funding; these are funding commitments, not receipts or ledger transactions.

Fund the entire budget previews positive uncovered balances per cost, using either the original estimates or actual costs where recorded. Saving creates Planned allocations through the existing allocations endpoint, preserves prior allocations, and never reduces excess funding. Refresh and review after a partial failure; there is no automatic retry. A pre-save workspace comparison detects changes since opening the dialog, but the sequential requests are not an atomic transaction or a server-side concurrency lock.

Edit multiple budget items supports quantity, estimated unit cost, actual total, estimate-review flag, payment status, paid date, and payment method. Only changed rows are submitted through the existing cost-items endpoint after review and paid-date validation. Untouched fields and original estimates are preserved; changing fixed-cost quantity or unit cost recalculates its estimated total. Percentage-derived fields are read-only. Existing server permissions, cost validation, budget recalculation, reopening, audit, and paid-expense ledger synchronization remain authoritative. The UI reports confirmed saves and stops on the first failure; close and refresh before retrying. No schema migration is needed.

## Shared HS and CSM accounts

Local implementation pending coordinated release. HS holds shared identities and passwords; CSM delegates through a private service binding named IDENTITY to the CsmIdentity entrypoint. The default public HS handler cannot invoke this entrypoint. The financial distribution secret is not reused for identity authorization. SHARED_SIGNIN stays disabled in configuration until an explicitly authorized release activates both portals.

Migration 0025 preserves existing user IDs and HS permissions. It adds is_org_admin, hs_access, csm_access, csm_is_admin, csm_permissions_json, portal-scoped sessions and requests, and one-use switch codes. Brent's existing primary/admin account becomes the first Organization Administrator with access to both portals. Other HS users receive no CSM access automatically. CSM migration 0004 removes legacy shared sessions and adds shared_account_activity. Finance ownership and existing financial records remain unchanged. After activation CSM accepts the existing HS account credentials, not its legacy shared password.

Organization Administrators manage shared identity, either membership, administrator appointments, global suspension, and deletion. Portal Administrators manage only their own portal's membership and section permissions. They may send password instructions to the existing account email but cannot receive an existing user's fallback token, issue temporary passwords, edit another person's shared identity, or manage Organization Administrators. Existing accounts requesting the other portal require an Organization Administrator to verify identity and link the account. Linking preserves its password and original membership. Users can edit their own shared name and contact information, not username or access.

HS retains contacts, trips, destinations, finances, documents, and inbox permissions. CSM has giving (PayPal, donor reports, distribution) and finances (bookkeeping, invoices, mileage, clients/projects, files). CSM's combined finance data response is one permission boundary. Blocked, Read only, and Edit are checked on the server. Page loads with read-only finance access do not trigger PayPal ledger synchronization. Membership removal affects only that portal. Global suspension/deletion ends access to both. The last usable Organization Administrator cannot be demoted, suspended, deleted, or deprived of both memberships. Deletion retains historical attribution and allows later username/email reuse with a new identity.

The private CSM adapter translates cookies and approved routes, never accepts caller-supplied actor IDs, checks origin and CSRF, and fails closed if identity is unavailable. Session token hashes live in the authority DB, scoped to one portal; both memberships and global status are checked on use. Each site retains its own HttpOnly, Secure, SameSite=Strict cookie. No password or session token appears in a redirect URL.

Switching begins at the destination with a random 120-second verifier cookie. The source creates a 60-second one-use code tied to its active session, destination, and verifier hash. The fragment callback is cleared from browser history immediately. Redemption atomically consumes the code, checks the source session and both memberships again, and creates the destination session. Redirects use configured HS_PORTAL_ORIGIN / CSM_PORTAL_ORIGIN defaults and approved www variants. The button appears only when the account has both active memberships and is not awaiting a password change.

The account and recovery screens are available in both portals under /admin/account/ and /admin/access/. /admin/shared-signin/ handles the switch. Shared account behavior is implemented in mmt-users.ts, shared-users.ts, shared-signin.ts, and identity-entrypoint.ts. admin/account/account.js and the switch/phone scripts are copied into CSM's canonical admin sources. Maintain those copies together. CSM account UI uses local admin theme assets and does not alter its public site. The existing HS email service sends invitations and recovery instructions; CSM-only invitation links point to CSM. HS inbox account requests and email failures are scoped to the viewer's administrative authority.

Access updates record the actor, timestamp, and before/after membership, role, status, and profile values. Own-profile updates identify changed fields. CSM records individual actors for financial mutations without changing the finance owner ID. Last logged in is updated for a successful password login or successful portal switch, not ordinary page visits.

Release order after explicit authorization: back up administration databases, verify Brent's HS account, activate the production flags, apply HS 0025 and deploy its Worker, apply CSM 0004 and deploy CSM with the named binding, then publish only affected HS admin assets. Keep test identity isolated from production. Repair outages without silently returning to the old shared password. The detailed coordinated release and rollback guidance lives in the CSM worker/docs/shared-accounts.md runbook.

Validation covers migrations using real SQLite, independent portal permissions, administrator boundaries, same-password login, account linking, scoped requests, temporary passwords, CSRF, browser-bound one-use switches, expiration, revocation, and reset invalidation. The Workers runtime test verifies the named service binding and its absence from public HTTP. Isolated browser checks exercise account creation and both switch directions on desktop and mobile. No production account or financial data are used in these tests.

## Donation allocations

Finance > Income > Split donation assigns a single payment to 2–100 donors without altering the original ledger amount, payer, PayPal identifiers, fee, or net deposit. Amounts use positive integer cents and must total the charitable amount before fees. Each allocation records the donor, original gift date, and optional note. Undo restores the original payer for giving statements and retains the history.

Migration 0024 adds donation_splits, donation_split_history, atomic save guards, and the donation_gifts reporting view. Giving statements and annual contribution reports query this view so the original payer is not counted alongside split donors. Existing rows are unchanged. Contact deletion and changes to a split's charitable total are blocked until the split is undone. Database triggers enforce totals; optimistic revisions prevent stale saves. Finance and contact permissions, CSRF, and existing session rules apply.

The shared admin/donation-splits.js dialog is loaded by the finance workspace. GET and PUT /admin/ledger/entries/:id/donor-splits expose the editor. Splits create or select donor contacts and retain revisions with the editing actor. Allocation names and email are snapshots; HS giving documents use the current contact profile.

CSM sends optional donorAllocations and donorSplitRevision in the existing distribution contract. Inbox approval writes contacts, the original payment, and allocations atomically. After transfer approval, HS is authoritative. The existing secret-protected POST /internal/donation-splits service allows CSM to read and update allocations for approved CSM source records only. CSM giving statements fetch those allocations, including when a status callback is delayed, and stop if authoritative data is unavailable. Before approval, CSM locks the submitted split; complete approval before editing it. CSM migration 0003 protects the split and transfer revision from concurrent changes.

Deploy the HS migration and Worker before the CSM migration and Worker, then publish the HS admin assets. No historical donation is automatically split. Reconcile original deposit totals separately from donor allocations. Test total mismatches, fees, original donation years, multiple donors, edit/undo, stale changes, authorization, and transfer approval. Payment dashboards and bank exports continue to show original payment activity; giving statements show attributed gifts.

## Individual MMT accounts and phone storage

The administrator user directory displays Last logged in from the existing mmt_users.last_login_at field, in the viewer’s local time zone with a zone label. Missing timestamps show Never logged in. Only successful authentication updates this timestamp; failed attempts and session activity do not. The account API returns the nullable timestamp; no migration is required.

This account upgrade is implemented locally and has not been released. The existing administrator signs in as admin using the existing password. Migration 0020_mmt_users.sql creates individual users, access and recovery requests, hashed reset tokens, email events, and public rate limits. It ends existing administrator sessions so subsequent activity has an identifiable user. Passwords use salted PBKDF2 hashes; no recoverable password is stored. The legacy password is accepted only to initialize the primary account when no stored hash exists.

The account workspace at /admin/account/ provides personal profile editing and administrator user management. Users can change their name, email, phone, and country, but cannot change their own username or access. Administrators assign Blocked, Read only, or Edit separately for contacts and ministries, trip operations and budgets, public destinations, finances, documents, and the inbox. The contacts group includes people, ministries, teams, and public requests. Trip access includes participant and budget information; trip imports and exports also require contact access. Administrator status grants all sections and user management. Server authorization is authoritative; hiding navigation is only a usability aid. The last usable administrator cannot be disabled or demoted. Account and access changes invalidate affected sessions and outstanding setup links.

The public /admin/access/ page provides access requests, forgotten-password requests, and administrator recovery requests. Access and recovery requests enter the administrator inbox. Approving an access request creates an account with explicitly selected permissions. Recovery approval requires independent identity verification; submitted contact details do not automatically replace trusted account information. Administrators can issue a temporary password valid for one sign-in within 24 hours. That session can only change the password or sign out until a personal password is saved. New-account invitations let the recipient choose a personal password before first sign-in.

Invitation links expire after 24 hours; reset links expire after one hour. Tokens are stored hashed, claimed once atomically, and carried in URL fragments that the page clears after reading. Resetting a password revokes existing sessions. Public recovery responses do not reveal whether an account exists. Public forms are rate limited, and authenticated writes require CSRF protection. Audit records include the acting user when invoked through the Worker request context.

Account email supports Resend through src/account-email.ts. Set MMT_EMAIL_PROVIDER=resend, MMT_EMAIL_DELIVERY_MODE=live, and the RESEND_API_KEY Worker secret only after domain verification. Use a sending-only key restricted to hopesojourns.com; never put it in source control. Sender and reply-to default to admin@hopesojourns.com. Disable domain click/open tracking for account links. This account-only switch leaves existing trip-message delivery unchanged. Provider acceptance records Sent; it does not prove inbox delivery. Rejections or timeouts preserve Not sent and the administrator's private setup-link fallback. Public responses never expose the link. Requests have a ten-second timeout, use manual redirect handling (all 3xx responses are rejected), use a per-token idempotency key, and do not automatically retry or fall back to another provider. Delivery diagnostics trim surrounding credential whitespace; log mmt_email_rejected with provider and HTTP status, or mmt_email_failed with an allowlisted exception type. Never log keys, recipients, message bodies, setup links, provider response bodies, or exception messages. The domain is verified with enforced TLS. Production activation requires the encrypted API key and the authorized Worker deployment.

Migration 0021_us_phone_storage.sql normalizes clearly identified US phone values in people, ministries, trip funding sources, billing accounts, and MMT users. Valid ten-digit values are stored without punctuation; an eleven-digit value beginning with 1 loses that country prefix. Triggers apply the same rules to subsequent writes. Explicit foreign countries, international prefixes, extensions, and ambiguous values are preserved for review. Historical audit and JSON snapshots remain unchanged. phone-ui.js supplies the (###)###-#### presentation mask without using the mask as the stored value.

Release procedure: obtain explicit deployment authorization, capture a database recovery point and record counts, apply migrations 0020 and 0021, and deploy the compatible Worker and account assets together. Verify the existing admin password, permissions, invitation delivery, recovery, and canonical phone values before opening access to more users. Do not include unrelated pending public redesign work. Local regression coverage includes authentication, section enforcement, temporary passwords, one-use reset links, administrator protection, request throttling, recovery review, email payloads, and phone preservation.

## Managed public destinations

Local implementation adds /admin/destinations/, destinations-public.js, and migration 0019_public_destinations.sql. Destinations are public marketing content, separate from dated trips and private traveler or financial records. The migration preserves the seven existing opportunity IDs and seeds their current public content. Public tiles, destination detail pages, and interest-form choices read the same published destination list. Existing /trips/ links remain valid; new pages use /destination/?destination=slug.

Authenticated /admin/destinations APIs manage content, visibility, and photos; writes require CSRF and revision checks. Public /public/destinations endpoints expose published content only. Draft and hidden destinations return 404 publicly; hiding retains associated records. Photos accept JPEG, PNG, or WebP up to 6 MB, stored under destination-images in the existing private R2 binding. Only the current published photo is publicly served, with no-store headers. Original objects are retained for recovery.

Display order is a nonnegative integer; lower values appear first. Assigning an occupied number inserts the destination there and increments all other destinations at or above that number by one, including drafts and hidden destinations. The bump and save occur in one database batch. Bumped records receive new revisions; their opportunity order is synchronized by triggers. Unchanged order or an unoccupied number does not shift neighbors. Stale edits cannot reorder records, and failed creates roll back all shifts. Tests cover collisions, unchanged order, rollback, public visibility, authentication, and stale edits.

Destination release status: deployed from commit f3e9fd0 on September 17, 2026, including migration 0019. Unrelated pending homepage redesign changes were excluded.

## 1. Purpose and operating rules

This is the living technical guide for the Hope Sojourns website, response portal, and supporting Cloudflare Workers. It explains how the current system is organized, how to make safe changes, and which checks should run before work is handed off.

The repository may contain unrelated or unfinished work. Preserve changes you did not create and keep requested work narrowly scoped.

Do not commit, push, publish, deploy, merge, or open a pull request unless the user explicitly requests that exact action. Local editing, local migrations, tests, and dry runs do not grant deployment permission.

## 2. System overview

Hope Sojourns is primarily a static, progressively enhanced website with public interest, trip-management, financial, and giving workflows backed by Cloudflare Workers and D1.

```text
Visitor browser
  |
  +-- Static HTML, CSS, JavaScript, images
  |     Shared header/footer and interaction behavior: /script.js
  |     Shared visual system: /styles.css
  |
  +-- Interest form: /api/interest/*
  |     Cloudflare Interest Worker
  |     D1 database
  |     Private response portal: /admin/
  |
  +-- Giving widget: hope-sojourns-paypal.kernbrent.workers.dev
  |     Cloudflare PayPal Worker
  |     PayPal Orders, subscriptions, and webhooks
  |
  +-- Scheduling page
        Embedded Calendly widget with direct-link fallback
```

There is no top-level frontend package or compilation step. Source HTML, CSS, JavaScript, JSON, and assets are served directly. The ignored `/site-dist` directory is generated or staging output and is not the canonical place to edit files.

## 3. Important locations

| Path | Responsibility |
|---|---|
| `/index.html` | Homepage |
| `/styles.css` | Global CSS and design tokens |
| `/script.js` | Shared header, footer, navigation, motion, introductory experience, and photo viewer |
| `/trip.js` | Data and rendering for developing trip detail pages |
| `/trip/` | Public page for one administrator-created actual trip |
| `/journey/` | Shared-credential traveler portal for common trip content |
| `/trip-account/` | Token-protected individual, family, group, organization, or sponsor financial statement |
| `/admin/trips/` | Administrator trip workspaces, catalogs, budgets, accounts, communications, and publishing controls |
| `/admin/annual-summary/` | Printable annual contact summary separating charitable gifts from other payments |
| `/cloudflare/interest-worker/src/trip-platform.ts` | Trip platform validation, persistence, public/private APIs, financial posting, and message delivery |
| `/cloudflare/interest-worker/src/spreadsheet-reader.ts` and `trip-import.ts` | Bounded XLSX decoding plus trip-sheet/header normalization and dependency ordering |
| `/cloudflare/interest-worker/src/trip-xlsx.ts` | Worker-safe generation of the current-trip XLSX download without exposing secrets |
| `/cloudflare/build-test-site.mjs` | Creates the ignored `/site-dist/` Pages artifact and explicitly includes the public, admin, journey, trip-account, and actual-trip routes |
| `/tools/build_trip_import_template.mjs` | Generates the canonical branded trip bulk-import workbook in the task output directory |
| `/assets/` | Core website images and brand assets |
| `/about/` | About page |
| `/giving/` | Giving page and browser-side PayPal integration |
| `/interest/` | Public trip and internship interest form |
| `/internships/` | Public internships page |
| `/schedule/` | Calendly scheduling page |
| `/resources/` | Resource index, resource data, and resource articles |
| `/trips/` | Developing trip route stubs rendered by `trip.js` |
| `/past-trips/` | Past-trip pages and gallery |
| `/admin/` | Private response portal frontend |
| `/admin/internship-program/` | Generated internship program and policy documents |
| `/cloudflare/interest-worker/` | Interest form, D1 data, and admin API Worker |
| `/cloudflare/paypal-giving-worker/` | PayPal order, subscription configuration, and webhook Worker |
| `/brochure/` | Brochure working files and marketing-folder synchronization |
| `/tools/` | Local document-generation utilities |
| `/docs/tech-admin/` | Canonical living style and developer guides |
| `/DoYouSeeMeMusicVideo/` | Large media-production workspace; not normal web runtime content |

## 4. Public route inventory

### Main pages

| Route | Purpose | Additional runtime |
|---|---|---|
| `/` | Shared story-led welcome with a direct main-site link | `/script.js`, `/experience.js` |
| `/explore/` | Complete main page and retained journey catalog | `/script.js`, `/experience.js` |
| `/stories/` | Two manually paced founding stories | `/script.js`, `/experience.js` |
| `/discover/` | Curiosity-led exploration and practical continuations | `/script.js`, `/experience.js` |
| `/partners/` | Local ministry partnership introduction | `/script.js`, `/experience.js` |
| `/groups/` | Church, workplace, and community journeys | `/script.js`, `/experience.js` |
| `/students/` | College and university partnership introduction | `/script.js`, `/experience.js` |
| `/about/` | Ministry, partnership, and founder information | `/script.js` |
| `/giving/` | Giving explanation and PayPal widget | `/script.js`, `/giving/giving.js` |
| `/interest/` | Public interest submission | `/script.js`, `/interest/interest.js` |
| `/internships/` | Internship pathways and opportunities | `/script.js` |
| `/resources/` | Searchable/filterable resource library | `/script.js`, `/resources/resources.js` |
| `/resources/do-you-see-me/` | Resource article and audio/lyrics experience | Article-specific JavaScript |
| `/schedule/` | 30-minute Calendly conversation booking | `/script.js`, Calendly embed |
| `/past-trips/` | Past-trip archive | `/script.js` |
| `/past-trips/gallery/` | Filterable photo archive | `/script.js`, gallery script and JSON |
| `/trip/?trip=<actual-trip-slug>` | Public detail for a dated actual trip | `/trip/trip.js` |
| `/journey/` | Shared trip credential sign-in and traveler-only resources | `/journey/journey.js` |
| `/trip-account/?access=<one-time-issued-token>` | Private account statement and balance | `/trip-account/trip-account.js` |

### Public story experience maintenance

The September 2026 redesign is authorized for `test.hopesojourns.com` only. It changes public static pages, not Workers, D1 databases, receipt buckets, payment behavior, or private portal logic. The shared public header and visual treatment also reach existing public detail pages. Production requires a separately requested promotion; no commit or push is required for a direct test Pages deployment.

`tools/build_front_door.py` generates the seven public entry, exploration, story, and partnership pages. Edit this source for their copy and structure, then regenerate with the bundled Python runtime. The retained journey catalog lives in `tools/front-door-journey-catalog.inc`; dates and opportunity descriptions there must remain synchronized with the developing journey information. The include is an authoring source and is not part of the public artifact.

`experience.css` imports the existing palette through `/styles.css` and scopes public treatments to `body.hs-redesign`. The shared stylesheet imports the experience stylesheet so existing public pages adopt the same presentation. New pages explicitly load both stylesheets. `script.js` adds the public body class, shared header and footer, main-site escape, mobile menu state, and legacy `/#trips` forwarding to `/explore/#trips`. Private administration pages do not load the shared public script and retain their own styles.

`experience.js` uses native URL fragments for `red-1`, `red-2`, `john-1`, `john-2`, `discover`, `partners`, and `together`. It reveals the selected panel, hides its siblings, and moves focus after visitor navigation. Browser back and forward use native history. Without JavaScript, all story and discovery panels remain readable. No story progress, persona, inferred role, or browsing preference is persisted or sent to an API.

The new pages link to the existing interest form, internship information, giving options, and scheduling page. They do not add a new submission endpoint or send messages. Header access to `/explore/` remains visible outside the mobile menu at all screen sizes. Stories additionally expose a direct main-site exit. The old timed invitation and scroll-reveal block is disabled for the redesigned public body class.

Existing ministry photographs copied to `assets/ministry-gathering-athens.jpg` and `assets/athens-team-2026.jpg` come from the ministry’s previously used `christiansteps.net` image URLs. Local optimized copies avoid a third-party load dependency on the main page. Shared CSS and JavaScript use revalidation cache headers.

Run `tools/check-front-door.cjs` with the bundled Node runtime and an optional origin argument to check the public routes, four viewport sizes, both story flows, browser history, three discovery directions, menu/Escape behavior, image loading, and no-JavaScript reading. The checker uses an isolated browser and writes review images under the unpublished `output/front-door-review` directory. It makes no form submissions or donations. Also run `Check-Color-Palette.ps1` and build the allowlisted artifact before publishing to the dedicated test Pages project.

### Developing trip rendering

The route stubs under `/trips/<slug>/` set `data-trip="<slug>"` on the body, load `/trip.js`, and provide `<main id="trip-main"></main>`. `trip.js` selects the matching data object and renders the page.

Current slugs include `athens`, `arkansas`, `belize`, `kenya`, `mexico-city`, `nice`, and `others`.

### Past-trip pages

Past-trip pages are static archives. The legacy `/past-trips/kenya-2019/` route immediately redirects to the corrected Kenya 2018 page and still loads the shared stylesheet for its fallback content.

### Private route

`/admin/` is the private response portal. It loads the global stylesheet first, then `/admin/admin.css`, and uses `/admin/admin.js` to communicate with `/api/interest/admin`. `/admin/trips/` uses the same administrator session for focused trip workspaces, and `/admin/annual-summary/` creates printable contact summaries without exposing them publicly.

## 5. Shared frontend architecture

### Global styling

The `:root` block at the top of `/styles.css` is the single source of truth for color. It defines:

- core neutrals;
- forest, gold, and coral brand colors;
- reusable washes and illustrated accents;
- functional success, information, warning, and error colors;
- RGB channels for alpha treatments; and
- semantic aliases such as `--color-page`, `--color-surface`, and `--color-action`.

All page and component CSS must use variables. `Check-Color-Palette.ps1` fails if a stylesheet introduces literal color values outside the root block or if a page omits `/styles.css`.

Global component families include the header/navigation, buttons, heroes, sections, cards, calls to action, trip cards, forms, galleries, lightboxes, resources, giving, internships, and reduced-motion behavior.

Portal CSS belongs in `/admin/admin.css`, but it inherits all shared design tokens.

### Shared JavaScript

`/script.js` provides the public site shell and cross-page behavior:

- injects the shared header and footer;
- injects the floating giving action;
- manages mobile navigation state;
- manages the “Our Approach” disclosure pattern;
- drives reveal and journey-line motion when motion is allowed;
- manages the optional first-visit invitation and its replay control;
- initializes the photo viewer/lightbox; and
- marks the test environment when the hostname matches the test site.

Because the header and footer are JavaScript-injected, pages that need the public site chrome must load `/script.js`. Pages should still retain meaningful `<main>` content if shared enhancement is unavailable.

### Cache-busting versions

HTML references use query values such as `/styles.css?v=26` and `/script.js?v=15`. When a shared asset changes, bump its query version everywhere that loads it. Keep versions consistent for the same shared file; do not leave pages pointing at several generations of the same stylesheet.

## 6. Content and data files

### Developing trips

Use **Destinations** in the admin portal to create or edit public destinations. Save new entries as Draft, add a photo, then publish. Set Display order to choose tile placement; occupied numbers automatically bump later destinations. Existing route stubs remain valid and new destinations use the generic destination page. Dated trips and private program records remain separate.

### Resources

`/resources/resources.json` is the library data source. `/resources/resources.js` fetches it without long-term caching and renders filters, featured cards, related items, collection actions, and search results.

Use stable IDs, valid types, accurate metadata, descriptive action labels, and valid `relatedIds`. If a resource needs a full local article, create its route and keep the JSON entry linked to that route.

A top-level resource may use an `actions` array when an article, song, video, sermon, or other media item should appear inside one collection tile. Each action requires `type`, `label`, and `url`; it may also include `description`, `author`, `duration`, `media`, `secondaryLabel`, `secondaryUrl`, and `downloadName`. Set `media` to `audio` for an inline audio player. Action types and copy are included in search and type filtering, but the matching collection renders only once. Use `fullWidth: true` when a featured collection needs a one-column layout to keep the bundled controls readable. Do not create separate top-level records for items that are intentionally presented as one collection tile.

YouTube URLs in top-level resources and collection actions are detected by `/resources/resources.js` and rendered as responsive, privacy-enhanced `youtube-nocookie.com` players with direct YouTube fallbacks. Standard watch, share, embed, Shorts, and live URL forms are supported. Collection actions render in JSON order, so place a video action after the sermon when it should appear at the bottom of the card.

### Gallery

`/past-trips/gallery/gallery-data.json` contains trip, date, URL, and caption values. Captions should be factual and dignity-preserving. Confirm that remote image URLs are intentionally allowed and reliable before adding them.

### Internship program documents

`/tools/build_internship_program_docs.py` generates Word documents into `/admin/internship-program/` and then packages the generated set as `/admin/internship-program/Hope-Sojourns-Internship-Program-Documents.zip`. Treat the script as the maintainable source for bulk document formatting, repeated text, and the download-all archive. The Internship toolkit keeps individual Word links available beside the ZIP bundle. After changing document design constants or templates, regenerate and visually inspect the affected documents before replacing approved copies; confirm the ZIP contains every current Word document before handoff.

### Website document synchronization

`/Sync-Hope-Sojourns-Website-Documents.ps1` synchronizes the website's published Word, PDF, spreadsheet, presentation, CSV, and technical Markdown documents with the external Hope Sojourns document library. The mapped destinations include Marketing, `IntershipProgram`, BusinessAdmin, WebsiteResources, TechAdmin, and the library root for agreements.

The sync is deliberately allowlisted from website folders. Private files that exist only in the document library are never copied into the public website. The first run initializes external copies from the current website files; subsequent runs use SHA-256 state tracking for two-way updates. When both copies changed, the newer file wins and the other version is preserved in `Website-Document-Sync-Conflicts`.

The Windows scheduled task `Hope Sojourns Brochure Sync` retains its historical name but now runs the comprehensive script every day at 2:30 a.m. Review `/document-sync.log` and the external conflict folder after a nontrivial sync.

## 7. Interest form and response portal

### Browser flow

`/interest/index.html` declares `data-interest-api-base="/api/interest"`. On localhost, `/interest/interest.js` uses `http://127.0.0.1:8787`; otherwise it uses the configured relative API path.

Public submissions include opportunity choices, contact details, optional background or experience, timing, notes, and consent. The user-facing label for legacy `fieldOfStudy` is “Background, skills, or areas of experience”; retain the key absent a coordinated migration. Never store submissions in the static site.

### Worker

`/cloudflare/interest-worker/src/index.ts` handles public submissions and admin APIs. The Wrangler configuration requires an explicit environment and binds `DB` and `RECEIPTS` to different D1 databases and private R2 buckets in each environment:

| Environment | Worker | Route | D1 database | Private receipt bucket |
|---|---|---|---|---|
| Test | `hope-sojourns-interest-test` | `test.hopesojourns.com/api/interest` and `test.hopesojourns.com/api/interest/*` | Isolated `DB` copy; see config | Isolated `RECEIPTS` copy; see config |
| Production | `hope-sojourns-interest-production` | `/api/interest` and `/api/interest/*` on `hopesojourns.com` and `www.hopesojourns.com` | `hope-sojourns-forms-production` | `hope-sojourns-receipts-production` |

`/cloudflare/interest-worker/scripts/verify-environment-isolation.mjs` fails when routes, allowed origins, environment names, database IDs, or receipt-bucket names cross those boundaries. Both the exact `/api/interest` path and its `/api/interest/*` descendants must be routed so the public submission endpoint and admin endpoints reach the same environment-specific Worker. Never copy a test D1 export, R2 receipt object, backup, credential row, or user-data row into production. Production is initialized only by applying the numbered migrations to its database and uses a dedicated production receipt bucket; migrations seed the legitimate opportunity catalog but no contacts, submissions, teams, ministries, sessions, administrator credentials, or receipt files.

Current migrations:

1. `0001_initial_forms.sql`
2. `0002_enforce_trip_registration_kind.sql`
3. `0003_admin_portal.sql`
4. `0004_admin_filter_indexes.sql`
5. `0005_admin_teams.sql`
6. `0006_master_contacts_ministries.sql`
7. `0007_contact_imports.sql`
8. `0008_admin_credentials.sql`
9. `0009_csm_distribution_inbox.sql`
10. `0010_last_contacted_note.sql`
11. `0011_unified_ledger.sql`
12. `0012_ledger_entry_management.sql`
13. `0013_ledger_receipts.sql`

14. `0014_trip_platform.sql`
15. `0015_trip_bulk_imports.sql`
16. `0016_trip_budget_planning.sql`
Do not edit a migration that has already been applied to a shared environment. Add a new numbered migration.
Migration `0011_unified_ledger.sql` creates `ledger_entries`, indexes its date, type, source, and linked-person fields, and backfills existing approved CSM `financial_transactions`. Apply it before deploying Worker code that reads or writes the unified ledger.
Migration `0012_ledger_entry_management.sql` adds the optional `check_number` field. Apply it before deploying Worker or portal code that reads, writes, searches, imports, or exports check numbers.
Migration `0013_ledger_receipts.sql` creates receipt metadata with a cascading relationship to `ledger_entries`. Apply it and provision the environment's private R2 bucket before deploying Worker code that lists or stores receipts.

Migration `0014_trip_platform.sql` creates the actual-trip, content, organization, team, cost, allocation, account, charge, support-credit, payment, payment-request, private-link, portal-session, portal-rate-limit, invitation, interest, and email-outbox tables. It also adds trip, purpose, charitable-amount, account, and funding-source dimensions to `ledger_entries` and seeds editable funding-source and cost-category catalogs. Apply it before deploying the trip platform Worker or pages.

Migration `0016_trip_budget_planning.sql` adds the paying-traveler multiplier and explicit budget-completion time to `trips`, plus calculation method and percentage rate to `trip_cost_items`. Apply it before deploying code that reads or writes the budget-planning fields.



### Admin security model

The response portal uses secure HTTP-only sessions, CSRF protection for state-changing requests, rate-limited login attempts, audit records, and D1-backed password changes. Required secrets include:

- `ADMIN_PASSWORD`
- `ADMIN_SESSION_SECRET`

Never store those values in source, documentation, test snapshots, or browser-accessible JavaScript.

A direct visit to `/admin/` resumes a valid remembered session when the user previously selected Remember me on that private device. Intentional navigation from an authenticated workspace also writes the one-time `hope-sojourns-admin-navigation` marker to same-tab session storage; `/admin/` consumes the marker before checking the HTTP-only session through `GET /admin/session`. The destination hash selects People, Ministries or Organization finances after validation. Without either opt-in or navigation intent, show the login form; invalid, expired or explicitly revoked sessions also require sign-in. The password input retains current-password autocomplete and is not reset when showing login, allowing browser-managed autofill. Only the successful opted-in username and checkbox preference are stored locally. Never copy the password into local storage or other browser-accessible application data. Browser or Windows identity verification remains under the password manager's control.

The portal supports people, submissions, contact editing/import, teams, ministries, internship-toolkit access, replies, status changes, CSV export, and confirmed deletion flows. A contact can store `last_contacted_at` plus a short `last_contacted_note`; the note is limited to 50 characters in the browser, Worker, and D1 schema, appears in person details and contact CSV exports, and is preserved by spreadsheet imports. The Contact type search filter presents its options alphabetically by label. The Internship toolkit exposes a download-all ZIP while preserving every individual document download. CSV output must continue to neutralize spreadsheet formulas.

### Compact contact-card disclosure

The renderPersonCard() function returns an article containing separate controls rather than making the whole card a button. The closed state exposes only Name, Contact type, Organization, and Phone number through elements marked with data-person-compact. The underlined name button calls openPerson() directly to display the complete contact record. A separate plus/minus button calls togglePersonCard(), which closes any other expanded contact card before passing the selected card to setPersonCardExpanded().

Expanded-only summary fields and the **View everything** button use data-person-expanded. setPersonCardExpanded() changes their hidden state, the card's is-expanded class, the plus/minus button's expanded value and accessible label, and state.expandedPersonId. The full-record dialog opens through openPerson() from either the underlined name or the expanded **View everything** action.

`renderPersonDetail()` inserts **Email address** and **Phone number** rows after **Preferred contact** only when the corresponding person value is present. Keep these checks in the row construction so `detailList()` continues to use **Not provided** for required profile rows without creating empty communication fields.

applyListResult() prepends renderPersonListHeading() only for non-empty People results. Keep the four headings synchronized with personCompactField() calls and with the phone labels in /admin/admin.css. Preserve the one-card-at-a-time behavior and the focused contract test in /cloudflare/interest-worker/test/contact-card-disclosure.test.ts when modifying this directory.
Date-only contact activity values use local calendar parsing in the portal. Do not pass a `YYYY-MM-DD` string directly to the JavaScript `Date` constructor for display, because UTC interpretation can move the visible date one day earlier in United States time zones.

### Admin mobile rendering

`/admin/index.html` includes a phone-only `#admin-mobile-workspace-select` with the same view values as the desktop tab list. `/admin/admin.js` keeps that selector synchronized inside `switchView()` and routes selector changes through the same view-loading path as tab clicks. When adding or renaming a top-level workspace, update the desktop tab, the mobile option, the `tabs` map, and the view-title map together.

Generated contact, ledger, ledger-import, and contact-import tables pass through `prepareResponsiveTable()`. The helper copies each desktop column heading into a `data-column-label` on the corresponding body cell and applies the shared responsive-table class. `/admin/admin.css` uses those labels to present each row as a readable record card at `760px` and below; desktop behavior remains table-based. New generated admin tables should use the same helper unless their mobile presentation is intentionally different and documented.

The phone layout also replaces the desktop tab strip with the sticky workspace selector, stacks forms and actions, removes table-shell overflow for converted tables, and expands supported admin dialogs to `100dvh` with sticky headings. This is a presentation-only layer: it does not change API routes, authentication, authorization, storage, or record semantics.

### Admin cache and data refresh

`/admin/index.html` declares its current build in `data-admin-build`; that value must match `/admin/version.json` and the query revision on `/admin/admin.css` and `/admin/admin.js`. The version manifest is fetched with `cache: "no-store"` at startup, on `pageshow`, and when a hidden mobile tab becomes visible. If a different revision is found, the browser adds a one-time refresh query and reloads the page. A session-storage guard prevents a reload loop while a Pages deployment is still converging.

All authenticated GET and HEAD requests in `api()` and `apiDownload()` use `cache: "no-store"`. **Refresh data** therefore re-reads the active production API and database-backed view; it never resets or migrates D1. When the Admin Portal returns to the foreground after at least one minute, it automatically checks the build and refreshes the visible workspace if its data is stale.

**Update portal** performs an explicit page reload with a unique query value so the newest no-store HTML can load the current versioned CSS and JavaScript. The `/admin/*` response rule remains `no-store, private`, while `/styles.css` uses `max-age=0, must-revalidate` so the shared stylesheet may be stored but must be checked before reuse.

The contact spreadsheet supports persistent row selection for up to 25 contacts at a time. One bulk action updates `last_contacted_at` and `last_contacted_note`; document actions generate personalized Word files from the branded giving-statement template or an uploaded `.docx` template. The server repeats all selection, length, file-size, and template validation even when the browser has already enforced it.

### Payment inbox and giving ledger

`/cloudflare/interest-worker/src/csm-distribution.ts` receives the Christian Steps Ministries distribution feed, lists transactions for review, records approvals or denials, writes approved transactions to the Hope Sojourns financial ledger, and reports the decision back to CSM. The feed accepts received gifts and sent payments; holds and releases are not part of this workflow.

The portal labels this workspace **Payment inbox**. Keep the internal route names, source-type value, and Worker integration identifiers as `csm` because they identify the upstream system; use the purpose-based Payment inbox wording in administrator-facing navigation, headings, loading text, and empty-state text.

The inbox response includes a current-year `givingSummary` computed from approved `financial_transactions` using UTC calendar-year boundaries. The large value is gross received donations. The supporting values are net received after fees, the count of received donations, distinct linked givers, and the absolute value of sent payments. Sent payments are reported separately and never reduce gross received.

The portal's **Approve all awaiting** action processes the open queue in repeated batches, up to the safety limit of 5,000 transactions. It calls the existing per-transaction approval endpoint for every item so audit records, ledger writes, callbacks, and failure reporting remain identical to individual approval. Received gifts link to an existing Person or create a donor; sent payments do not create People.

Immediately before creating a new donor, the Worker repeats its exact normalized-email match when no person was selected or stored. This final check prevents a duplicate Person when an earlier approval in the same bulk run already created the donor. Approval responses include `createdPerson`, allowing the portal to report how many new donors were added. **View donors in People** resets the People filters, selects Donor, sorts newest first, and opens the People view so approved donors are immediately visible.

For a CSM `LEDGER_DONATION` without a source email, the inbox suggests HS People with the same normalized first and last name, but the reviewer must verify identity before selecting one. During approval, if no Person was selected, the Worker checks the submitted donor's normalized email and full name against existing People before attempting an insert. One exact match is reused; multiple matches return `DONOR_CHOICE_REQUIRED` (409) for an explicit choice. A concurrent duplicate insert returns the same actionable response instead of an unhandled server error. The approval transaction and retry remain idempotent, so the CSM bank receipt is represented only once in HS financial records. Regression tests are in `test/csm-ledger-donation-approval.test.ts`.

### Unified financial ledger


`/cloudflare/interest-worker/src/ledger-admin.ts` owns the authenticated ledger, contact-activity, and document-generation APIs. The routes are:

| Method and route | Purpose |
|---|---|
| `GET /admin/ledger` | Filtered, paginated entries, summary totals, years, and category suggestions |
| `POST /admin/ledger/entries` | Create one validated manual income or expense entry |
| `PUT /admin/ledger/entries/:id` | Validate and update an existing ledger entry without changing its source or import key |
| `DELETE /admin/ledger/entries/:id` | Permanently delete one ledger row and its stored receipt objects while retaining audit events |
| `GET /admin/ledger/entries/:id/receipts` | List authenticated receipt metadata for one ledger entry |
| `POST /admin/ledger/entries/:id/receipts` | Validate and privately store one receipt file for an expense |
| `GET /admin/ledger/entries/:id/receipts/:receiptId/file` | Stream one authenticated private receipt with no-store security headers |
| `DELETE /admin/ledger/entries/:id/receipts/:receiptId` | Permanently delete one receipt record and private object |
| `POST /admin/ledger/imports/preview` | Parse an Excel or CSV file and return editable row values plus duplicate and validation classifications |
| `POST /admin/ledger/imports` | Re-parse the original file, apply the reviewed row set, revalidate every edit, and insert only new valid rows |
| `GET /admin/ledger/export.xlsx` | Export the complete ledger, receipt counts, and reusable category lists |
| `POST /admin/contacts/bulk-activity` | Update the latest-activity date and 50-character note for selected contacts |
| `POST /admin/contacts/documents` | Create a ZIP of personalized Word documents for selected contacts |

`ledger_entries` is the unified reporting store. `source_type` distinguishes `csm`, `import`, and `manual` entries. Each row has a unique `import_key`, a separate `content_fingerprint`, and an optional `check_number`; together they let a spreadsheet preview distinguish a previously loaded row from a changed row that reuses a sequence number. CSM approvals write the legacy `financial_transactions` record and its unified ledger row in the same D1 batch. Imported income uses exact normalized donor-name matching when a unique Person exists; ambiguous or unmatched names remain unlinked for safe review.

The HSLedger importer accepts `.xlsx` or `.csv`, no more than 2 MB and 1,000 data rows. It recognizes the current ledger layout plus optional Check Number aliases, ignores sequence-only placeholder rows, and validates dates, types, amounts, text lengths, and required categories. The preview permits the administrator to edit fields or omit selected source rows. Commit re-parses the original upload, verifies that every submitted row number existed in that file, applies only the reviewed rows, repeats all validation, recomputes deduplication identities, and inserts only rows classified as new. Omitted rows are not deleted from the source file or from the database. The export is a real `.xlsx` workbook with `Ledger` and `Categories` worksheets and includes check numbers and per-entry receipt counts; binary receipt files are not embedded in the export.

Manual entries reuse category values already present in the database while retaining safe defaults. Existing manual, spreadsheet, and CSM ledger rows can be corrected through the authenticated update route or permanently removed through the typed-confirmation delete control; both actions write audit events. An expense with receipts cannot be changed to income until those receipts are removed. Deleting a ledger entry also removes its receipt metadata and private objects; deleting a CSM-sourced ledger row does not delete its upstream `financial_transactions` record. Editing does not change the row's source or unique import key. Amounts are stored as positive numbers and interpreted through `entry_type`; financial reporting computes balance as income minus expenses.

### Private journey planning estimate

Money > Budget & funding links to /admin/trips/estimate/?tripId= for the selected journey. GET and PUT /admin/trips/{id}/estimate enforce trip read/edit permission, authentication, and CSRF on PUT. The versioned hs-journey-estimate/v1 input is bounded and normalized server-side. Migration 0085 creates trip_planning_estimates with one latest saved revision per trip. Conditional writes reject stale revisions; a unique save ID guards the atomic audit. Estimates never update actual budget items, traveler charges, payments, ledger, or public details. JSON import remains an unsaved draft until explicitly saved. Unsaved drafts stay in memory, never shared local storage. The editor uses the standalone integer-cent calculations and Word/CSV/JSON outputs.

Run node tools/start-journey-estimate-preview.cjs for isolated synthetic journeys on localhost:4201. Worker trip-planning-estimate.test.ts verifies per-journey storage, no ledger mutations, validation, concurrency, CSRF and privacy. Apply the additive migration to separate test and production databases before publishing the corresponding Worker/UI; never copy journey data.

### Actual trip platform

`/cloudflare/interest-worker/src/trip-platform.ts` owns actual-trip administration and the three intentionally different participant-facing surfaces:

| Surface | Access | Information |
|---|---|---|
| `/trip/` | Public | Approved summary, dates, location, interest action, and content marked both Public and Published |
| `/journey/` | One shared trip login ID and password | Devotionals, instructions, itinerary, resources, updates, and opted-in team-directory fields |
| `/trip-account/` | Expiring private account link | One individual, family, group, organization, or sponsor account's charges, payments, support credits, requests, and balance |

An actual trip is a dated operational record in `trips`. Its optional `opportunity_id` links it to one broader public opportunity, such as Mexico City. This preserves the evergreen idea page under `/trips/<slug>/` while allowing several actual departures, each with its own dates, status, capacity, public page, interest intake, content, traveler portal, team, partners, and finances. Completing a trip does not publish private content automatically.

The administrator workspace is `/admin/trips/`. Its bootstrap endpoint returns trips plus shared People, Ministries, funding-source, cost-category, and public-opportunity lists. A trip workspace returns its content, interest records, members, organizations, accounts, costs, allocations, charges, support awards, payments, payment requests, invitation records, and message outbox. Create and update routes reuse the main administrator session, CSRF token, audit log, validation conventions, and no-store response headers.

The trip interface labels read-only cards as summaries and identifies cards with labeled fields and Save buttons as entry forms. Trip workspace panels use `trip-admin-card`; do not reuse the public `trip-card` class because `/styles.css` gives public destination cards an absolute visual overlay, fixed minimum heights, grid spans, and hover transforms that can cover or resize form controls. The administrator UI contract test must continue to reject the public class token in `/admin/trips/index.html`. Core trip and public settings open through the shared trip dialog; backdrop clicks are intercepted and `closedby="closerequest"` permits only an intentional close request. `renderPrerequisiteGuidance()` checks the active People, Ministries, cost-category, funding-source, cost-item, and trip-account records. When a required catalog is empty, the affected card shows a **Please complete [prerequisite] before this [item]** note and disables its submit button. People and Ministry notes link to the corresponding main administrator workspace. Those cross-workspace links set a one-time navigation marker so the valid administrator session can be checked and reused without forcing another login. The main response center begins in an authentication-loading state; it reveals the login form only for a direct visit without a remembered-session preference or after a failed session check, eliminating the old login flash during trusted navigation. Both administrator surfaces use the same local-storage sidebar preference and expose a collapsible rail. Team-member and connected-organization record cards provide Edit actions that repopulate their forms. Event listeners for independent forms, invitation creation, and invitation-link copying must be registered once during startup.


Guided setup is a presentation-layer helper, not stored trip data. `TRIP_GUIDED_HELP_KEY` saves only an on/off preference in local storage and defaults to enabled when no preference exists. `tripSetupSteps()` derives completion and true record dependencies from the currently loaded workspace, and `renderSetupGuide()` displays the completed/total count, progress meter, next action, and a clickable checklist. `openGuideStep()` opens any independent item immediately; blocked items raise the precise prerequisite in a transient live alert. `openNextGuideStep()` prefers the first incomplete item whose dependencies are currently met. Required prerequisite notices remain active when guided help is disabled.

The budget step is complete only when the administrator selects **Finish budget**. Saving a cost, changing the paying-traveler count, deleting a cost, or importing budget changes clears `budget_completed_at`; the administrator must review the recalculated totals and finish the step again. The budget register uses native `details` disclosures so saved items remain compact while one item or all items can be expanded without opening an edit form.

Budget and Accounts & Payments labels receive contextual What/Why help from the frontend field-help map. These small non-modal popovers are the intentional click-away exception: a click outside the help trigger and popover dismisses only that help text. Full semantic dialogs, including the Accounts & Payments page guide, continue to require an explicit close action and must never close on a backdrop click.

All password inputs in the main administrator, trip administrator, and traveler surfaces have accessible show/hide controls. When `portal_login_id` exists, the browser locks and mutes the credential card until **Unlock credentials** is selected. The current shared password remains masked and read-only, with an eye button available to trip editors when an encrypted display copy exists. Unlocking clears the displayed value for entry of a replacement; saving revokes all traveler sessions. See Shared trip password display for legacy-password and encryption behavior.

Trip bulk import is a preview-first multipart route at `POST /admin/trips/:id/import`. It accepts only `.xlsx` files up to 3 MB and at most 200 populated rows. The bounded ZIP/XML reader rejects path traversal, encrypted or unsafe packages, excessive entries or decompressed bytes, formulas, unsupported files, duplicate Import Refs, and unsafe changed-data reuse. The supported data sheets are People, Ministries, Team, Partners, Content, Accounts, Budget, Allocations, Charges, Support, Payments, and Invites; Instructions and blank sheets are ignored. Dependency order creates or updates People and Ministries first, then partner and team links, followed by content, accounts, budget items, allocations, charges, support, payments, and invitations. This permits a new person or ministry to be referenced elsewhere in the same workbook. People are referenced by email; Ministries, cost categories, and funding sources by normalized name; dependent trip records by their workbook Import Ref. Cost categories and funding sources remain administrator-managed setup lists and must already exist.

`GET /admin/trips/:id/export` builds a current-trip workbook directly from D1. Existing rows include pale metadata columns for Record ID, Original Updated At, and Original Fingerprint; partner rows also include Original Role because role is part of that relationship's key. Administrators may edit ordinary cells, add rows, and upload the same workbook. Preview labels every row as Create, Update, Unchanged, or Blocked. Update rows require the original metadata and are blocked when the portal record changed after download, so a stale workbook cannot silently overwrite newer work. Existing payments are immutable audit records and must remain unchanged; corrections are entered as new rows. Invitation tokens and private links are never exported.

Migration `0015_trip_bulk_imports.sql` adds `trip_bulk_import_rows`. Its unique trip/entity/external-key constraint and SHA-256 content fingerprint make identical reruns safe while surfacing conflicting reuse. The current-trip export reuses a prior Import Ref when available and otherwise generates a deterministic trip-workbook reference. People and Ministries introduced for the trip remain in later exports even when a partially completed setup has not linked them to another trip record yet. Commit reuses the ordinary trip save handlers so validation, ledger synchronization, invitation token creation, audit events, and CSRF controls remain centralized. A row failure stops later ready rows; an administrator may correct and rerun the same workbook, and prior successful rows are skipped. New secret invitation paths are returned once in the commit result.

The Budget worksheet includes Calculation Method and Percentage Rate. Supported methods are `fixed`, `per_traveler`, and `percentage_of_individual`. A blank method in an older workbook remains `fixed` for backward compatibility. Percentage calculations are permitted only for the seeded Hope Sojourns Leadership Expenses and Administration / Overhead categories.

The canonical workbook is `/outputs/01a0775c-925e-7713-9822-42450cb2f4b6/Hope-Sojourns-Trip-Bulk-Import-Template.xlsx`. Rebuild it with the bundled Node runtime, `NODE_PATH` set to the bundled modules directory, and `tools/build_trip_import_template.mjs`. The test-site build copies this one source workbook to `/site-dist/downloads/Hope-Sojourns-Trip-Bulk-Import-Template.xlsx`; do not maintain a second source copy.

Trip invitations are hashed bearer tokens. They invite someone to apply or express interest in one actual trip; they are not traveler-portal credentials. They preselect the actual trip and optional organization on `/interest/`, can expire or have a maximum use count, and are revealed only at creation. A successful interest form links the submission and Person to `trip_interests`; it does not silently confirm the traveler. Administrators review the interest and control the separate `trip_members.status` lifecycle. Approved travelers receive the trip's separate shared ID and password.

The shared traveler password is PBKDF2-SHA-256 derived with a random per-trip salt and 100,000 iterations. A separately encrypted display copy supports authorized editor reveal; the plaintext password is never stored. Successful sign-in creates an HTTP-only, Secure, SameSite Strict session cookie scoped to the portal API. Changing the credential revokes all existing sessions. Failed logins are limited by the hash of the normalized login ID and client address; repeated failures create a temporary block, and old attempt rows are removed automatically. The shared portal never includes account balances or payment history.

The traveler sign-in uses the shared Trip ID and trip password, not the traveler's email address. The client disables repeat submission while the portal opens, applies a 15-second request timeout, announces a longer-than-expected request after four seconds, and briefly retries the session lookup after a successful credential exchange. Success clears the message and hides sign-in before the portal appears; failures return the form to an actionable state without clearing the entered password.

Private financial access uses random account tokens whose hashes, expiration, revocation, and last-used time are stored in D1. Creating a replacement link revokes the prior active link. Because these links expose financial information, distribute them directly to the intended account contact and do not place them in the shared traveler portal or public pages.

The trip financial model separates obligation, cash, and responsibility:

- `trip_cost_categories` is an administrator-extensible list seeded with airfare, ground transportation, lodging, meals, onsite ministry donation, insurance, visas and fees, supplies, Hope Sojourns leadership, Hope Sojourns administration, contingency, and other.
- `trip_funding_sources` is an administrator-extensible list seeded with traveler, Hope Sojourns general, leader-support and scholarship funds, church or ministry sponsor, individual sponsor, external partner, grant, and other. A custom source may link to a Person or Ministry.
- `trip_cost_items` records estimates, actual totals, vendor, scope, dates, payment status, calculation method, and whether settlement occurred through Hope Sojourns or externally. `trip_cost_allocations` records who covered each cost and supports split funding.
- `per_traveler` costs represent one paying traveler's quantity times unit cost and are multiplied by `trips.paying_traveler_count`. Their per-person subtotal is the individual base. `percentage_of_individual` is restricted to the Hope Sojourns leadership and administration categories, applies its percentage to that base, and then multiplies the fee by paying travelers. Percentage fees are excluded from the base, so fees do not compound. `fixed` costs are included once. Covered leaders and scholarship recipients may remain trip members without being included in the paying-traveler count.
- A paid cost settled through Hope Sojourns automatically creates or updates one linked `ledger_entries` expense with purpose `trip_expense`. Editing that cost keeps the ledger row synchronized. Changing it to external settlement or a non-paid state removes only its automatic ledger posting. Externally paid costs remain in operational trip totals but never inflate Hope Sojourns cash expenses.
- `trip_accounts` supports individual, family, group, organization, and sponsor rollups. Multiple dated `trip_charges` provide installment plans; `trip_payment_requests` provide friendly balance notices instead of invoice language.
- `trip_coverage_awards` records leader support, scholarships, sponsor credits, fee waivers, and other approved coverage without pretending cash was received from the traveler.
- `trip_payments` records multiple payments, their funding source, purpose, payment method, status, and settlement route. Payments received by Hope Sojourns post to the unified ledger. External settlements reduce the appropriate trip account without becoming Hope Sojourns cash income. A payment application may reduce a selected charge only when the payment and charge use the same account.

The unified ledger distinguishes transaction purpose and charitable amount. A trip payment or administrative fee has a charitable amount of zero. A donation or scholarship contribution may have a charitable portion, and only that portion appears in charitable giving output. The existing branded giving statement remains donation-focused. `/admin/annual-summary/` produces a broader printable annual summary with one section for charitable contributions and another for non-charitable trip or administrative payments, including separate Hope Sojourns-received and externally settled totals. It is an administrative record and not tax advice.

The message outbox stores invitations, payment requests, statements, trip updates, and other messages before delivery. `EMAIL_DELIVERY_MODE` is `capture` by default in both configured environments; a Send action then returns a safe unavailable response and leaves the message queued. Live delivery requires all of the following: a Cloudflare Email Service `send_email` binding named `EMAIL`, `EMAIL_DELIVERY_MODE=live`, a verified sending domain, a permitted `EMAIL_FROM_ADDRESS`, and a valid `EMAIL_REPLY_TO`. Do not add the binding or switch modes until the Cloudflare account and sender are ready.

Inbound `admin@hopesojourns.com` forwarding is operational DNS/account setup, separate from Worker message delivery. Verify `christianstepsministries@gmail.com` as the destination in Cloudflare Email Routing, then add the `admin` custom address. Resend handles outgoing account mail; keep Resend receiving disabled so Cloudflare handles replies. Keep delivery in capture mode until both forwarding and outbound sender requirements have been tested in the test environment.

Primary route families are:

| Method and route | Purpose |
|---|---|
| `GET /admin/trip-platform/bootstrap` | Load trips and shared selection catalogs |
| `POST /admin/trips`, `PUT /admin/trips/:id`, `GET /admin/trips/:id` | Create, update, and open a trip workspace |
| `POST /admin/trip-platform/funding-sources`, `POST /admin/trip-platform/cost-categories` | Create or update administrator-managed catalogs |
| `POST /admin/trips/:id/<resource>` | Save members, organizations, content, costs, allocations, accounts, charges, awards, payments, payment requests, invites, or messages |
| `POST /admin/trips/:id/portal-credential` | Replace the shared credential and revoke sessions |
| `GET /admin/trips/:id/portal-credential` | Reveal the current shared password to trip editors only |
| `POST /admin/trips/:id/budget-plan` | Save the paying-traveler multiplier, finish the budget, or reopen it |
| `POST /admin/trips/:id/import` | Preview or commit a formatted XLSX trip import |
| `GET /admin/trips/:id/export` | Download the current trip as a safe round-trip XLSX workbook |
| `POST /admin/trips/:id/accounts/:accountId/access-links` | Revoke and replace a private account link |
| `POST /admin/trips/:id/messages/:messageId/send` | Deliver one queued message only when live email is configured |
| `GET /admin/trip-platform/annual-summary` | Return the two-part annual contact summary |
| `GET /public/trips`, `GET /public/trips/:slug` | List or read published actual-trip information |
| `POST /portal/login`, `GET /portal/session`, `POST /portal/logout` | Shared traveler portal session lifecycle |
| `GET /private-account/:token` | Read one unrevoked, unexpired private account statement |

### Expense receipt attachments

Expense receipts use two coordinated stores. D1 table `ledger_receipts` holds the ledger relationship, private object key, original filename, verified media type, byte size, SHA-256 digest, creator session ID, and creation time. The `RECEIPTS` R2 binding holds the binary object. Object keys are random-ID paths and are never returned by the API. Test and production use different buckets; neither bucket should have public development URLs or a custom public domain.

The portal presents receipt controls only on expense rows. An expense may hold up to 20 JPEG, PNG, WebP, AVIF, HEIC, HEIF, or PDF files, with a 10 MB limit per file. Mobile users can invoke the rear-facing camera through the capture input; all users can choose one or more existing photos or PDFs.

Photos returned by the dedicated camera input are optimized in the browser before upload. The portal honors encoded orientation, caps the longest edge at 2,000 pixels, re-encodes at 82 percent JPEG quality, and uses the optimized result only when it is smaller than the captured file. Canvas re-encoding removes incidental camera metadata. If the browser cannot safely decode or encode the capture, the original file continues through the normal upload path; manually chosen photos and PDFs are never changed. Browser acceptance and optimization are conveniences only. `/cloudflare/interest-worker/src/receipt-file.ts` still verifies file signatures, normalizes display filenames, and creates storage-safe object keys before an upload is accepted.

Receipt list and file-stream requests require a valid administrator session. Upload and delete additionally require CSRF validation. File responses use the D1-verified media type plus `private, no-store`, `nosniff`, same-origin resource policy, no-referrer policy, and a sandboxed content security policy. Upload and delete events are audited with size, media type, filename, and SHA-256 metadata.

R2 storage is written before D1 metadata; if the D1 write fails, the Worker removes the just-written object. Deleting a receipt removes D1 metadata first and then its object. Deleting a ledger entry relies on the D1 cascade and removes all known objects after the database deletion. Failed best-effort object cleanup is logged without disclosing file content. Reconcile those logs against R2 if a cleanup failure occurs.

A D1 backup alone is not a complete receipt backup. Full recovery requires the matching D1 metadata and R2 object inventory from the same environment. Do not restore test metadata or objects into production. Treat permanent receipt or expense deletion as irreversible unless a separate, access-controlled R2 backup or version-retention process has been established.

### Personalized Word documents

`/cloudflare/interest-worker/src/document-merge.ts` performs server-side `.docx` merging without executing macros or external programs. It accepts Word templates up to 2 MB and a maximum of 25 selected contacts. Text replacement works even when Word splits a placeholder across XML runs. Giving statements repeat the contribution-detail row and use the gross PayPal gift when available; the output ZIP includes one `.docx` per contact plus a manifest identifying contacts with no gifts in the selected tax year.

Supported placeholder forms include `[[FIELD_NAME]]` and `{{FIELD_NAME}}`. The current merge data supports contact identity, greeting, address, email, phone, organization, letter date, tax year, receipt statement, contribution total, and the giving-statement detail fields. Keep the canonical branded template at `/admin/supplemental-documents/Hope-Sojourns-Giving-Statement-Template.docx`. If a new placeholder is introduced, add its alias in `document-merge.ts`, add a test for split and unsplit Word runs, and update the portal help text.

`/cloudflare/interest-worker/src/office-archive.ts` provides the constrained ZIP reader/writer used by both spreadsheet and Word flows. Preserve its entry-count, expanded-size, path, compression, and CRC checks when extending Office-file support.

### Admin headers and indexing

`/admin/index.html` includes a restrictive Content Security Policy and noindex metadata. `/_headers` adds no-store, clickjacking, referrer, permissions, content-type, and search-indexing protections for `/admin/*`. Preserve these controls when changing the portal.

## 8. Giving and PayPal

`/giving/index.html` contains a giving widget configured with:

`data-paypal-api="https://hope-sojourns-paypal.kernbrent.workers.dev"`

`/giving/giving.js` fetches public configuration, loads the PayPal SDK, creates or captures one-time orders through the Worker, and renders subscription buttons for recurring plans.

Completed one-time captures return PayPal's capture amount, currency, and payer name. The thank-you heading uses that name as plain text, with a generic fallback; it never places donor identity in the URL or document title. The browser validates the matching order, completed capture, USD amount, and capture ID before storing a tab-scoped `hs-gift-confirmation` and navigating to `/giving/thank-you/`. This page displays the amount and reference for 30 minutes, including refreshes, without putting payment details in URLs. It is a convenience confirmation, not a tax receipt or ledger authority; PayPal remains the receipt source. Missing, expired, or malformed storage shows an unavailable message, never success. Storage restrictions preserve the inline success and amount. Canceled, failed, and pending captures do not navigate. Recurring subscription authorization keeps its existing distinct message. Deploy the Worker response change before the frontend; no schema changes.

The PayPal request helper must send `Content-Type: application/json` even for an empty capture POST. Omitting it causes PayPal to reject the final request with “The request payload is not supported” after checkout approval. The capture regression test mocks PayPal's 415 rejection when this header is absent and requires a completed capture response. A return to the giving page alone does not prove payment; require confirmed capture and reconcile with PayPal before retrying. Never capture a donor's old approved order as a diagnostic.

The Worker lives in `/cloudflare/paypal-giving-worker/`. Secrets must not be committed:

- `PAYPAL_CLIENT_ID`
- `PAYPAL_CLIENT_SECRET`
- `SETUP_KEY`

Plan and webhook IDs are identifiers and currently live as Worker variables. The configured API base is PayPal production. Tests and dry runs must not create a live charge.

The production custom `/api/paypal/*` route should not be added or changed until the Worker, credentials, plans, capture flow, and webhook verification have been tested and deployment is explicitly authorized.

## 9. Scheduling

`/schedule/` embeds the Calendly URL `https://calendly.com/kern-brent/30min` and provides both a direct-link fallback and a no-JavaScript fallback. If the appointment URL changes, update all three references and test the embedded and direct flows.

## 10. Local development

### Static site

Serve the repository root over HTTP. Do not rely on `file://` because the site uses root-relative paths and browser requests.

One simple option:

```powershell
python -m http.server 4173 --bind 127.0.0.1
```

Then open `http://127.0.0.1:4173/`.

Use an available local server if Python is not installed. Do not add a permanent dependency solely to serve static files.

### Interest Worker

```powershell
Set-Location cloudflare\interest-worker
npm install
npm run types
npm run validate:environments
npm run check
npm test
npm run db:migrate:local
npm run deploy:dry
npm run dev
```

The local browser form expects the Worker at `http://127.0.0.1:8787`.

### PayPal Worker

```powershell
Set-Location cloudflare\paypal-giving-worker
npm install
npm run types
npm run check
npm test
npm run deploy:dry
npm run dev
```

Do not use live credentials for casual local experimentation.

## 11. Validation standards

### After any page or CSS change

```powershell
powershell -ExecutionPolicy Bypass -File .\Check-Color-Palette.ps1
git diff --check
git status --short
```

Also verify:

- the changed page loads without browser console errors;
- desktop and narrow/mobile layouts have no horizontal overflow;
- navigation and the shared footer appear where expected;
- keyboard navigation and visible focus still work;
- images load and crop correctly;
- motion-disabled behavior remains usable; and
- only intended files changed.

### After interest/admin Worker changes

Run, from `/cloudflare/interest-worker/`:

```powershell
npm run types
npm run check
npm test
npm run db:migrate:local
npm run deploy:dry
```

Add or update tests for changed endpoint behavior, authentication, validation, data relationships, import/export behavior, and deletion rules.

### After PayPal Worker changes

Run, from `/cloudflare/paypal-giving-worker/`:

```powershell
npm run types
npm run check
npm test
npm run deploy:dry
```

Never describe a dry run as a successful live transaction test.

### Document validation

For generated DOCX or PDF artifacts, use the appropriate document workflow to render every page and inspect it visually. File generation alone is not sufficient validation.

## 12. Common change workflows

### Add a standard public page

1. Copy the nearest existing page structure.
2. Add viewport, description, title, icons, current `/styles.css` version, and `/script.js` if public chrome is needed.
3. Add semantic main content with one `h1`.
4. Reuse existing component classes and design tokens.
5. Add navigation links only when the page belongs in global navigation.
6. Test desktop, mobile, keyboard, images, metadata, and console output.
7. Run the palette check and update documentation if a new standard was introduced.

### Change the global header or footer

Edit the templates in `/script.js`. Verify several different page types, not only the homepage. Bump the `/script.js` query version across all pages that load it.

### Change a shared color

1. Change the token once in the `/styles.css` `:root` block.
2. Update `/COLOR-PALETTE.md`.
3. Update the color section of the style guide.
4. Check contrast on every standard foreground/background pairing affected.
5. Run `Check-Color-Palette.ps1` and visually inspect public and admin examples.

### Add a new color

Only add a new color when an existing token cannot serve the role. Define a clear semantic purpose, HEX value, RGB value, optional RGB channel token, contrast pairing, and documentation. Avoid creating a near-duplicate shade for a single component.

### Add or change a form field

Trace the field through the entire flow:

1. HTML label and control;
2. browser validation and payload;
3. Worker schema validation;
4. D1 migration if persistence changes;
5. admin display/edit/export behavior;
6. tests; and
7. privacy and retention implications.

### Add a database field

Create a new numbered migration, update TypeScript queries and response models, add tests, run local migration validation, and document any new personal or sensitive data. Never modify an already-applied shared migration.

## 13. Security and privacy rules

- Never commit secrets, access tokens, passwords, session values, payment credentials, or private API keys.
- Never put personal form data in static HTML, JSON, URLs, logs, screenshots, or public test fixtures.
- Keep admin cookies HTTP-only and secure in deployed environments.
- Preserve CSRF checks for state-changing admin requests.
- Preserve origin allowlists and review them when hostnames change.
- Keep admin pages noindex and no-store.
- Keep CSV formula neutralization.
- Use parameterized D1 statements; do not construct SQL from untrusted strings.
- Validate on the server even when the browser already validates.
- Keep `last_contacted_note` to brief operational follow-up context; do not put confidential pastoral, medical, financial, or safeguarding details in this short field.
- Confirm destructive admin actions and maintain audit records.
- Use `rel="noopener noreferrer"` for untrusted external tabs.
- Review new third-party scripts for privacy, security, CSP, availability, and fallback behavior.
- Treat imported financial files and uploaded Word templates as untrusted binary input; preserve file-size, ZIP-entry, expanded-size, path, and format validation.
- Keep ledger deduplication server-side and preserve the unique `import_key`; browser preview alone is not a data-integrity control.
- Giving statements may contain donor names, addresses, and contribution history. Generate them only through authenticated, CSRF-protected admin routes and never store generated batches in the public static site.
- Treat receipts as private financial records. Keep R2 buckets private, require an administrator session to read a file, and require CSRF validation to upload or delete one.
- Validate receipt signatures on the server instead of trusting filenames or browser media types. Preserve the 10 MB per-file and 20-file per-expense limits unless Worker memory, audit needs, and storage cost are reviewed.
- A D1 backup contains receipt metadata but not R2 object bytes. Include both stores in any full financial-record backup or recovery plan.
- Keep the 25-contact document limit unless memory and CPU behavior is revalidated for the Worker runtime.

## 14. Deployment boundaries

Deployment is an explicit separate action. The normal completion state for development work is locally edited, validated, and uncommitted.

Before an authorized deployment:

- confirm the intended environment and hostname;
- confirm all required migrations and secrets;
- run relevant tests, type checks, and dry runs;
- review the complete diff;
- verify cache-busting versions;
- confirm the admin security headers and noindex behavior; and
- have a rollback or recovery plan.

The Interest Worker has isolated test and production environments. Always name the intended environment in migration, secret, R2, and deployment commands. Production launch order is: validate isolation, create or verify the production D1 database and private receipt bucket, back up existing production data, apply production migrations, set production-only secrets, dry-run the production Worker, deploy it, publish the production Pages build, and verify both production hostnames. Test data and receipt files must remain bound only to the test Worker, database, and R2 bucket.

For an authorized test-site publication, build the allowlisted artifact and deploy that directory to the dedicated test Pages project:

```powershell
node .\cloudflare\build-test-site.mjs
npx wrangler pages deploy .\site-dist --project-name hopesojourns-test --branch codex/test-admin-portal
```

## 15. Documentation maintenance

The canonical living guides are:

- `/docs/tech-admin/Hope-Sojourns-Style-Guide.md`
- `/docs/tech-admin/Hope-Sojourns-Developer-Guide.md`

The separate user-facing operating manual is `/docs/user/Hope-Sojourns-MMT-User-Guide.md`. It covers actual MMT steps, roles, safeguards, and troubleshooting, with its own linked contents and alphabetical index. `/tools/build_mmt_user_guide.py` generates its Word and authenticated web editions. `Sync-MMT-User-Guide.ps1` mirrors the canonical user files to `ChristianStepsDoco/HopeSojourns/UserGuides`; the daily document-library sync also includes that directory. Do not replace user instructions with architecture notes in this developer guide.

`/tools/build_tech_admin_guides.py` generates the polished Microsoft Word editions from those Markdown sources. The generator applies the shared document design, visible palette swatches, Word heading styles, fixed-width accessible tables, running headers, page numbers, and cover pages. Do not hand-edit the generated `.docx` files because those edits will be replaced the next time the guides are built.

Generate both Word editions with the bundled workspace Python runtime:

```powershell
& 'C:\Users\kernb\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe' .\tools\build_tech_admin_guides.py
```

After generation, render and visually inspect every page of both Word documents. `/Sync-TechAdmin-Docs.ps1` provides an immediate TechAdmin-only mirror. The daily `/Sync-Hope-Sojourns-Website-Documents.ps1` job also includes the canonical technical documentation in the broader document-library sync.

Update documentation in the same work session when any of the following changes:

| Change | Required documentation |
|---|---|
| Color, type, layout, component, imagery, voice, accessibility | Style guide |
| Route, file ownership, architecture, integration, command, schema, security | Developer guide |
| Color token or contrast pairing | Style guide and `/COLOR-PALETTE.md` |
| New recurring maintenance procedure | Developer guide and TechAdmin README when navigation changes |
| Any guide content change | Regenerate, visually verify, and synchronize both Word editions |
| MMT navigation, label, permission, or user workflow | User guide, including contents, index, and revision history; regenerate, visually verify, and synchronize its Word edition |

Update the “Last reviewed” date and add a concise revision-history entry for material changes. Run the sync script after the canonical files are final.

## 16. Handoff checklist

- [ ] The requested behavior is complete.
- [ ] Relevant automated checks passed.
- [ ] Desktop and narrow visual checks passed when UI changed.
- [ ] No secrets or personal data were introduced.
- [ ] Only intended files changed; unrelated work was preserved.
- [ ] Cache-busting versions were updated where needed.
- [ ] Style and developer documentation were updated if the standards or architecture changed.
- [ ] TechAdmin copies were synchronized.
- [ ] Changes remain uncommitted and undeployed unless explicitly requested otherwise.

## Ministry Management workspace

The original Ministry Management implementation was deployed on September 17, 2026. The expanded bookkeeping extension below was authorized for production release on September 17, 2026. Apply migration `0017_ministry_management.sql` to the target environment before releasing the corresponding Worker and frontend, only after explicit deployment authorization. Preserve the existing database and private receipt bucket; no production data is copied into local previews.

`/admin/ministry/` adds Home, Inbox, Trips, Finances, and Documents while linking to all existing contact, ministry, ledger, receipt, import, statement, and trip tools. `/admin/` and `/admin/trips/` retain their original workflows. The new UI uses the existing administrator cookie and CSRF token. The API namespace `/admin/ministry/` is handled by `src/ministry-admin.ts`.

New trips use the standard template in `src/ministry-budget.ts` unless `useTemplate` is explicitly false. Trip codes and slugs are generated when omitted. Dates create up to 90 daily devotional and itinerary drafts, plus preparation and packing resources. These are editable outlines, not a completed devotional library. Content starts private and unpublished. New-trip creation is one atomic database batch.

Budget items distinguish traveler expenses, HS costs, and local ministry donations. HS Trip Leadership and Administration Fee is separate from HS Travel contribution. HS Travel defaults to 10 percent of eligible travel items, excluding percentage fees; the percentage or calculated amount can be overridden using the existing calculation methods. Eligibility is explicit. The leader travel expense is a separate fixed HS expense that is not charged to travelers a second time. The contribution and administrative fee are budget charges, not automatically posted outgoing expenses.

Traveler assignment creates an individual account when needed and snapshots reviewed budget items into itemized charges. Unestimated items are skipped until reviewed. `GET /admin/ministry/trips/:id/budget-review` returns differences and a revision fingerprint; POST applies the reviewed changes. Existing payments are preserved, stale reviews are rejected, and a charge cannot be reduced below its applied funding. Budgets remain editable independently of issued traveler charges.

The funding screen records payer, source, date, method, reference, and the settlement route. Received HS cash posts through the existing trip payment ledger path; externally settled costs do not create HS cash income. Support credits use coverage awards and item applications, not new cash income. Installments require a self-funded account plan. Mark all paid records the outstanding amount with a source; it never clears balances without funding. Existing unallocated payments and awards can be applied to items first. Operation IDs and database allocation guards protect retries and prevent overpayment. Legacy tools remain available for existing statements, group accounts, allocation details, and payment requests.

The HS Travel reserve view totals received HS payments applied to HS Travel charges less recorded paid HS leader travel expenses across trips. It is a recorded allocation balance, not a reconciled bank balance; unallocated payments and legacy costs without the template association are excluded. Scholarships and external settlements do not increase this cash reserve.

The central inbox combines submitted interest, payment approvals and callback failures, trip messages, budgets, account requests, failed account emails, and extensible ministry events. Source records determine the initial action status; separate inbox states can mark notices completed or deleted without changing their source. Current lists are bounded to 250 recent requests, payments, account requests, and custom events, and 100 sent or failed trip messages, budgets, and failed account emails. Future integrations must emit deduplicated event keys and provide a source action URL.

Documents use authenticated APIs and the existing environment-specific R2 binding under a separate `ministry-documents/` prefix. Metadata and immutable versions are in D1. Uploads are bounded to 10 MB and allow PDF, Office Open XML, PNG, and JPEG signatures. Downloads are authenticated attachments with private no-store caching. Replace creates a new version; delete is recoverable trash, and restore re-enables access. A database failure after object upload removes that new object. No public object URLs are issued.

Public trip responses include only explicitly selected trip fields, ministry names, and published public overview or itinerary content. Budgets, funding, documents, traveler contacts, and devotionals are never returned through that endpoint.

The ledger category catalog adds donation receipts, sponsorships, traveler fees, traveler-covered costs, internship and corporate programs, reimbursements, operating costs, scholarships, salary, and Donation to another organization. Incoming and outgoing donations are distinguished by entry direction. The internship and corporate categories reserve reporting space; specialized workflows still require definition.

Validation includes TypeScript checks, existing regression tests, new SQLite integration tests for the complete migration chain and atomic payment writes, and browser checks against local sample data. On this Windows host use `npm test -- --pool=threads --maxWorkers=1` because forked test workers are unavailable in the sandbox. The local preview helper under `.tmp/` is for sample-data inspection only and must never be deployed or bound to a public interface.

The main administration and trip sidebars provide direct Ministry Management, Inbox, Documents, and Settings links. Settings reuses the existing password and sign-out controls and stores Guided Trip Help in the existing browser preference. It opens after authentication at `/admin/#settings`.

The ledger follows the CareerSteps Income and Expenses work pattern with direct sidebar views, separate add buttons, and compact rows. Full record disclosures retain every previously displayed field. Receipt, edit, delete, import review, export, source filters, and pagination continue to use the same HS handlers and database. No data migration is needed for this interface change.

## Expanded bookkeeping workspace

The finance extension is available at `/admin/finance/`. It adapts CareerSteps navigation and bookkeeping workflows to Hope Sojourns: Dashboard, Expenses, Income, Invoices, Documents, Mileage, Trips, Ministries, Reports, and Settings. The existing ledger and import screen remains at `/admin/#ledger`. Production release was authorized on September 17, 2026.

Migration `0018_finance_workspace.sql` is additive. It creates finance settings, review metadata, mileage rates, saved routes, mileage logs, invoices, invoice lines, and payment links. It does not replace, copy, or renumber ledger entries, people, trips, ministries, or receipt objects. Apply this migration before deploying the corresponding Worker. The existing cookie and CSRF protection secure every `/admin/finance/` endpoint in `src/finance-admin.ts`.

Trips and ministries are optional reporting relationships, not a new client/project catalog. Organization-wide expenses, income, mileage, and invoices require neither relationship. A church, sponsor, organization, or traveler can be the invoice payer independently of the related trip or ministry.

Income and expense writes continue through `ledger-admin.ts`. Review status, accountant follow-up, and reimbursement flags are stored separately from the original ledger. Exclusion affects filtered reporting only. Reimbursement flags do not create cash entries. Cash totals are recorded activity, not reconciled bank balances. Reports expose source, date, direction, trip, ministry, status, missing-receipt, and follow-up filters. CSV and print exports include all matching pages; the existing Excel link exports the full original ledger.

Mileage supports saved routes, 1–90 distinct dates per batch, editable purpose, miles, tolls, optional relationships, review status, trash, and restore. Effective-date rates are explicitly configured, with database guards against overlapping active ranges. There is no assumed IRS rate or automatic tax deduction. Changing a rate recalculates estimates; mileage and toll records never generate ledger expenses. Record actual reimbursement spending separately.

Invoices support draft, issued, and void status, itemized quantities and amounts, due dates, payer address, notes, print output, and partial settlement. Creating an invoice does not post income or create traveler charges. Payments match existing received-income entries, using each entire ledger entry once. Database guards prevent overpayment, duplicate links, payment against an unissued invoice, and edits to funded invoices. Operation identifiers protect retries. Removing a payment link is audited and preserves the income entry. Invoice-linked income cannot be deleted or have its amount/type changed until unlinked.

The new SQLite integration suite verifies authentication, CSRF, organization-wide mileage, effective rates, duplicate batch dates, invalid links, invoice retries, overpayments, ledger preservation, and review filtering. The local demo is sample-only and must stay bound to localhost. Release validation passed 87 tests; migration 0018 and the production Worker were deployed on September 17, 2026.

## User deletion

Administrators can select Delete user in the user list and must type the exact username to confirm. The server rejects self-deletion, unauthorized requests, and stale edits. Migration 0022_mmt_user_deletion.sql adds deleted_at and prevents later changes to deleted accounts. Deletion disables access, clears credentials and section permissions, revokes sessions and setup links, and removes the account from the directory. The account identity remains for historical attribution; migration 0023 preserves its original username and email in deleted_username and deleted_email, and replaces the login identifiers with an inaccessible deleted:id marker. This releases those identifiers for a new account with a new ID, fresh access settings, and a new setup link. Previously deleted users are backfilled without changing their IDs or historical references. The existing last-administrator protection remains active. The re-creation fix is local pending a separately authorized release.

## Personally received ministry gifts

Version 4.10 adds local implementation only; it is not approved for deployment. CSM /admin/personal-gifts/ records original HS donors separately from personal Venmo, Zelle, or PayPal holders. CSM migration 0005 stores gifts, settlements, private evidence, immutable delivery payloads, and audit history. Original donor attribution is preserved in giving statements. The CSM process guide is worker/docs/personally-received-gifts-process.md and is also available from the entry screen.

The private CsmIdentity /personal-gift-contacts route authenticates the actual shared session and requires CSM Giving read plus HS Contacts read access. It returns a bounded search result or one selected contact. Donor search accepts field=email (default), name, or phone and searches only that field, never digits extracted from an email against phone numbers. Common phone punctuation is ignored. CSM displays these choices as radio buttons; changing the choice clears the previous donor selection. Public APIs cannot impersonate an identity. CSM mutations require Giving edit, CSRF, and an allowed origin. Evidence uses private LEDGER_ATTACHMENTS storage with a 5 MB limit and PNG, JPEG, or PDF signature checks.

The PERSONAL_GIFT contract is restricted to HopeSojourns. Settlements must reconcile exactly to the original gift; bank transfers require clearance dates. Fees and expenses require evidence. The source freezes before delivery, and retries reuse its payload and idempotency key. Approval enforces the selected HS contact and atomically adds donor income and expense entries once. Transfers never create a second donation. Legacy transport field names do not mean that personal gifts are imported as PayPal transactions. Denial leaves the source frozen for coordinated correction rather than silent editing.

CSM callback handling updates personal-gift status and audit history. Only approved gifts appear in CSM giving statements. Reconciliation exports trace donor, holder, settlement, bank reference, and remaining funds. This dedicated report supplements the general CSM bank ledger; do not re-enter the original gift or its HS copy as additional income. Expenses recorded through this workflow must not already exist in HS.

Regression coverage includes contact permissions, original donor attribution, exact contact approval, combined and partial deposits, over-allocation, evidence requirements, reversals, voiding, delivery retries, callbacks, fees, expenses, and giving statements. Release requires review, explicit deployment authorization, CSM migration 0005, and compatible receivers before sending. Never bind live CSM to the isolated HS test environment; its shared identity and callbacks remain disabled.

## Public following while a trip is Traveling

The existing stored status `traveling` keeps its visible Traveling label and is the manual start control. Saving a trip with this status enables its public page and traveler portal; shared traveler login still requires existing credentials. No credential is exposed or invented. `src/trip-progress.ts` atomically audits and starts eligible Recruiting, Confirmed, and Full trips when start_date is on or before the current America/Chicago date and end_date is not past (or the start date is today when end_date is absent). Draft, canceled, completed, archived, future, and already-ended trips do not start automatically. The Worker checks every ten minutes through matching cron triggers in both environments and also checks on relevant public/admin trip GET requests. This never auto-completes trips or changes financial entries.

Migration `0047_live_trip_following.sql` adds `trip_memories.public_visible` with a false default and a feed index. Apply it independently before deploying this version to either environment. Photos & memories now has separate traveler and public checkboxes; current private/traveler-only memories remain private after migration. `src/trip-memories.ts` serves a bounded feed and same-origin media route under `/public/trips/:slug/photos/:id`, only for Traveling or Completed publicly enabled trips and explicitly public, undeleted, non-purging memories. Public responses project approved content fields only; storage keys, credentials, members, accounts, ledger data, receipts, and budgets are excluded. Removing public visibility or hiding the trip immediately revokes that live media route. Public feeds use no-store; existing reviewed post-trip snapshots remain independent.

`/public/trips/:slug` includes Published/Public Trip update content while Traveling or Completed. Public calendar data comes only from approved public overview/itinerary entries; transportation/private booking fields remain excluded. The destination tile feed includes a list of active Traveling trips, and the destination page highlights active departures with Follow and Traveler Portal sign-in links. `portal_available` remains a boolean. The public trip detail also returns `portal_login_id` only when the portal is enabled and has a configured password. `/journey/?publicTrip=:slug` resolves that ID before session restoration, prepopulates the shared Trip ID, and adds its public return link. The selected trip ID/slug prevents restoration of another trip's session. Lookup failures retain manual sign-in. Passwords and password hashes remain private; shared authentication is required for traveler content. Signed-in travelers also have a public-page link.

`journey/trip-calendar.js` and its palette-based stylesheet provide month navigation and expandable daily highlights for both pages, derived from each page's already-authorized data. Lodging spans and transport arrival dates are included in the traveler calendar; the public calendar never fetches private itinerary data. The display bounds long ranges to 366 days. The same-source date-only calendar avoids timezone shifts and supports a contained horizontal calendar plus daily list on phones. Asset cache revisions are 2026-10-09.2. This work is local pending a separately authorized release.

## Gift thank-you email acknowledgments

New automatic and manual gift thank-you payloads include `bcc: ["christianstepsministries@gmail.com"]`. The donor remains the To recipient; sender and reply-to remain giving@hopesojourns.com. Test mode captures the BCC without sending. Uncertain retries retain the saved payload and idempotency key, including older payloads without BCC; previously sent gifts are not resent. No migration or environment setting is required. Local pending release.

The finance records response now includes a `thankYou` array per entry using `giftThanksForEntries` in `src/gift-thanks.ts`. A single bounded query joins current donation allocations and their acknowledgment history; it preserves prior sent/uncertain history after reassociation of an unsplit gift, exactly as the manual preview does. It returns current donor names, email availability, status, sent timestamp, error and lock state, without provider payloads. Split donors retain individual states. Reading status never sends email. No migration is required.

`admin/finance/finance.js` renders an Email status column on Income only, a sent date/time, and the shared thank-you action. `admin/finance/index.html` loads `admin/gift-thanks.js`; the adapter preserves the authenticated API and CSRF handling. The shared settings control visibly reports Automatic emails: On/Off, including when a setting save fails. Closing a changed preview refreshes the Income status. Existing permissions and duplicate-send locks remain authoritative. The interface reports provider acceptance, not delivered/opened/bounced; no delivery webhook is implemented. Cache revisions are updated in Finance and the full Ledger. Release to test and production was authorized on October 9, 2026.


The Ledger offers an optional automatic thank-you switch, initially off. When enabled, newly approved CSM gifts and newly created manual charitable ledger entries are acknowledged after the financial transaction commits. Existing gifts and spreadsheet imports remain manual to avoid unexpectedly emailing historical donors. Delivery failure never rolls back the saved gift. Annual giving letters remain unchanged.

The sender and reply-to are Hope Sojourns <giving@hopesojourns.com>. Cloudflare Email Routing forwards that address to christianstepsministries@gmail.com. Portal account emails continue using admin@hopesojourns.com. Gift emails use the existing Resend configuration and a separate database setting. Test always captures the message without contacting the provider, even when credentials are present.

Migration 0037_gift_thanks.sql adds the automatic setting and acknowledgment history keyed by ledger entry plus donor. GET/PUT /admin/ledger/gift-thanks/settings controls the option. GET /admin/ledger/entries/:id/thanks lists donor acknowledgments; GET /admin/ledger/entries/:id/thanks/:personId previews the message and returns a contact/gift snapshot hash; POST to the same donor route validates that hash and sends. Finance read permission is required for previews; finance edit and CSRF are required for settings and sending. Contact giving history supplies sent timestamps and a gift thank-you action.

The server reads the donor email from the linked contact and the charitable share, original date, method and currency from donation_gifts. Split donors receive individual acknowledgments; ambiguous multiple allocations to the same donor require review. Missing email addresses block sending without losing the gift. Once a send is pending, uncertain or accepted, allocation changes are blocked to protect acknowledgment identity. The history remains when a contact or entry is deleted. Gift updates do not reset sent history.

An atomic database claim prevents concurrent manual/automatic sends. A successful provider acceptance permanently disables sending for that gift and donor; this records acceptance, not guaranteed inbox delivery. Definitive provider rejection remains retryable. Timeouts and ambiguous responses retain the exact payload and idempotency key for safe retry within 23 hours. Older uncertain sends remain locked: inspect Resend delivery history before an administrator reconciles the record; never clear it merely to resend. A stale pending attempt can be retried after one minute within that same window.

The signature is private R2 object branding/brent-kern-signature.png in each environment's RECEIPTS bucket. It is attached inline using a content ID; do not publish the signature in website assets or commit it. Authorized previews embed it for finance users. The oval logo uses the existing public image. tools/build-gift-email-colors.mjs generates src/gift-email-colors.ts from the styles.css root palette; rerun after palette changes. The approved HTML/text template lives in src/gift-email-template.ts and the dialog/settings in admin/gift-thanks.js.

Validation includes provider mocks, duplicate/concurrent sends, stale previews, missing emails, retries and expiry, split shares, permission/CSRF checks, and test isolation. No donor email is sent during automated validation. Deploy migration and private signature before Worker and frontend release to both environments. Initial automatic setting remains off until chosen in the Ledger.

## Isolated public story preview

Brent authorized the prototype and subsequent five-direction revision on `preview.hopesojourns.com` on October 5, 2026. This is a preview-only exception to the normal paired test/production application release. The dedicated Cloudflare Pages project is `hopesojourns-preview`, with production branch `preview`; it has no Git deployment integration and no Worker, database, bucket, or secret bindings. Do not deploy this prototype to the normal test or production projects.

Edit content and layout generation in `tools/build_preview_options.py`, presentation in `preview/directions.css`, and progressive enhancements in `preview/directions.js`. Run the generator, then `tools/build_story_preview.py` with the bundled Python runtime. The build copies an explicit public-file allowlist to `outputs/story-preview-site` and rejects unexpected files. It includes generated HTML, canonical styles, preview scripts, selected public ministry images, and no-index/security files. Never upload the repository root, manuscript, documentation, portal, or other output folders. Run `Check-Color-Palette.ps1` against authored sources.

The root is a comparison page. Routes `/open-door/`, `/field-journal/`, `/people-first/`, `/wide-horizon/`, and `/your-next-step/` are complete design alternatives. Each has native `details` stories at `#red-story` and `#john-story`; JavaScript opens direct fragment links, handles repeated links, and returns focus after closing. Native reading works without JavaScript. Starting-point buttons in the fifth direction update a live region with fixed trusted copy. No responses are stored or transmitted. Existing journey, about, internship, and scheduling links use absolute production URLs. The first draft remains at `/first-draft.html` with its original CSS and six-moment script.

Run `tools/check-story-preview.cjs` with the bundled Node runtime and a local or deployed origin. It checks the comparison and five directions at 1440, 768, 390, and 320 pixels, both stories, direct and repeated links, focus restoration, choices, image loading, overflow, storage, runtime errors, and no-JavaScript reading. Review screenshots in `outputs/story-options-qa`. Publish only the allowlisted directory with Wrangler Pages, project `hopesojourns-preview`, branch `preview`. Earlier deployments can be restored independently. Robots metadata and response headers request no indexing; this remains a public preview. CSP restricts assets to this origin and denies connections, forms, and framing. Re-run deployed checks and confirm the custom domain certificate.

### Local motion exploration

The October 6 local route `/in-motion/` is authored in `preview/in-motion/index.html`, with `preview/motion.css` and `preview/motion.js`. It reuses the original `preview.js` six-moment navigation and reflection logic, leaving the five published directions unchanged. The allowlisted builder includes these three files. Run `tools/build_story_preview.py`, serve its output locally, and open `/in-motion/`. This revision is local and requires an explicit publication request before deployment.

Motion uses CSS transforms and opacity for the photographic opening, orbit lines, illustrated objects, and scene entrances. The motion script inserts compact AI-labeled story figures, manages the pause button, follows changes to reduced-motion preferences, and observes section visibility. Motion state is neither stored nor transmitted. No external animation package, service, video, or additional color token is required.

Run `tools/check-motion-preview.cjs` against the local route to verify both complete stories, navigation/history, reflections, images, overflow at five widths, pause/resume state, reduced motion, and the no-JavaScript reading link. Screenshots are saved under `outputs/story-options-qa/motion`. The original draft and previous design checks remain available. Public output is still allowlisted and separate from private guide renderings.

## Contact relationships and donor matching

Migration 0044 adds people.email_shared and contact_relationships. A canonical ordered pair stores one relationship; reverse reads invert parent/child. GET/POST/PUT/DELETE /admin/people/:id/relationships support listing, saving a relationship, changing the shared-email preference, and removing a link. Contact permissions and CSRF protect mutations; audit events record changes. Contact deletion cascades only its relationship links. Relationships do not change gifts or donor categories.

CSM matching checks donor name and shared-email evidence even for established master links. Explicit personal-gift donor IDs remain authoritative. A single unshared email requires a matching full name (or preferred first name plus last name). Multiple email matches, an explicit shared-email flag, or a name mismatch require individual confirmation. The inbox refreshes suggestions and approval rechecks current identity; stale saved matches cannot bypass review. Individually reviewed requests supply confirmDonor:true. Bulk approval skips unresolved donors. No family-level giving or tax assumptions are introduced.

October 6 release destination: test.hopesojourns.com only, explicitly requested by Brent. Apply migrations 0042–0044 and donor cleanup only to isolated test D1. Upload the private guide only to the test guide bucket. Do not deploy or migrate production; subsequent production promotion requires separate authorization.

## Local book reader

preview/book/chapters.json is the single ordered catalog for book metadata and complete chapter paragraphs. tools/build_book_preview.py renders navigation, current-chapter state, previous/next links, reading times, and separate static /book/prologue/, /book/chapter-1/, /book/chapter-2/ pages. Add one catalog entry to add a chapter; never hand-edit generated navigation. tools/build_story_preview.py invokes this builder and allowlists generated pages plus book.css/book.js. The catalog itself and the source Word manuscript are not copied to the public artifact. Source: Hope-Sojourns-Prologue-and-Chapters-1-and-2.docx in the existing Book document library; chapter paragraphs are preserved verbatim. An invitation and An evening with John are web display titles for sections without manuscript subtitles. preview/motion.js adds the two final-scene links. book.js enhances static reading with local text-size/motion preferences and progress; content and chapter links work without JavaScript. No deployment or portal behavior changes.

## Portal account/contact associations

Migration 0045 expands contact_types with board_member and portal_access, preserving all rows and recreating the five gift-classification triggers from 0043. mmt_users.hs_person_id is a foreign key to people with deletion restricted. A partial unique index permits only one undeleted account per contact; deleted accounts retain historical links. Existing accounts receive a link only for a unique exact normalized name-and-email match. Other old accounts remain available for explicit association through Users & access requests.

shared-users.ts uses portal-contacts.ts to plan association for active HS access, both direct account saves and access-request approvals. Automatic matching requires one candidate with a matching full name and email or phone; any other email, phone, or full-name candidate requires an explicit choice. New contact creation, account mutation, session invalidation, association audit, and managed classification share one D1 batch. portal_contact_guards checks the account revision and contact_match_revision before applying the batch. Duplicate accounts, racing associations, or stale records roll back all contact/account changes. Existing associations cannot be repointed by ordinary account editing. Self-profile changes leave contact profiles unchanged.

GET /admin/account/contact-matches?search= returns up to 50 literal substring matches with contact IDs, names, email, phone, and whether an undeleted account is linked. Only HS administrators or Organization Administrators can use it. CSM-only administrators cannot choose or look up HS contacts. CSM-only membership creates no HS contact. User responses include hs_person_id and the list includes hs_contact_name for display.

Database triggers derive portal_access from linked, active, undeleted HS membership. They preserve it during ordinary category replacement and reject unauthorized direct category inserts/updates. Removing membership, global suspension, or account deletion removes only that category. Contact editors and imports strip submitted portal_access values; Board Member remains editable and importable. Account-linked contacts cannot be deleted and return a specific instruction to use Inactive. Apply 0045 independently in each authorized environment before deploying dependent code. The October 6 release is authorized for both test and production, with databases and integration settings kept separate.

Regression coverage in portal-contacts.test.ts exercises association, shared-email choice, atomic rollback, account lifecycle, category integrity, request approvals, and upgrade preservation. Existing shared-account and donor suites cover permissions and gift promotion. Browser checks exercise disabled-category guidance and contact search on desktop and mobile.

## Preview checkpoint and pathway exploration

Checkpoint 94dfcaa was pushed on codex/hope-preview-journeys and deployed only to hopesojourns-preview; /in-motion/ and its /api/destinations gateway were verified live. Later pathway work remains local and uncommitted. tools/build_path_preview.py generates /mission-journeys/, /internships/, and /corporate/ with one shared navigation template; tools/build_story_preview.py includes their allowlisted assets. preview/internships/opportunities.json is a separate fictional catalog, never MMT data. internships.js combines destination, area, text, and shortlist filters; area selections match any selected area, combined with the other filters. Filters persist in the URL; sample IDs persist in sessionStorage for the current browser tab. Dialogs support Escape and focus return. corporate.js creates editable conversation notes locally and copies them only on request; no booking or form submission occurs. Existing destinations.js still reads the live public MMT feed. Run tools/serve_story_preview.py for localhost:8099 and tools/check-path-preview.cjs for responsive and interaction checks. Future MMT integration should replace the sample catalog with a dedicated published-ministry/placement feed; no portal schema changes are included.

## Generated margin variant

tools/build_margin_preview.py derives /in-motion-margins/ and nested internships, corporate, mission-journeys and book routes from the original built HTML. It adds only the production-margins body class and stylesheet, rewrites internal navigation to retain the variant, and derives margin-motion.js for chapter links. No duplicated authored content or portal changes. tools/check-margin-preview.cjs checks widths at six sizes, navigation, filtering and original preservation. The user authorized publishing both current pathway work and the comparison options to hopesojourns-preview only. This supersedes the earlier local-only status; no new commit or push is included in this release.

## Completed-trip traveler portal navigation

Public story lists and details derive portal_available from the current trip: public_enabled, portal_enabled, configured password, and an eligible public status. Cards and story headings offer /journey/?publicTrip=:slug only when available, using the existing Trip ID prefill lookup. Passwords remain private. Refresh stories-list, story and destination loader cache versions; no migration is needed.

## Public trip journal before photos

`HSTripMemoriesView.collection()` accepts `notesFirst`, defaulting to false. `/trip/trip.js` passes true for the live public trip feed, rendering journal notes before the photo/video gallery. Traveler collections and reviewed past-trip snapshots retain their existing order. No API, schema, visibility, or business-data changes are required. The public trip scripts use asset version 2026-10-11.1; local pending release.

## Contact group email

People and Contact spreadsheet offer selection checkboxes, Email selected contacts, Clear selection, and Email history. admin/contact-email.js opens an accessible composer with fixed To: admin@hopesojourns.com, editable BCC (hidden recipients), Subject, Message, and the fixed signed footer preview. admin/admin.js maintains the shared selection across filters and pages; the server resolves current active contact addresses before composing. Missing or invalid addresses are listed rather than silently included. Duplicate addresses are combined without regard to case. The editable BCC list supports additional addresses and a maximum of 50 unique recipients. The server fixes the outgoing To to admin@hopesojourns.com and puts contact addresses only in BCC, so recipients cannot see one another. The ministry receives a copy at the To address. Contacts edit access is required to compose, send, or retry; Contacts read access can view saved emails in pages of 30. GET /admin/contacts/emails accepts personId and page to filter and paginate contact history.

src/contact-email.ts handles /admin/contacts/emails, /preview, and /:id/retry. index.ts dispatches these routes before the ledger routes. Migration 0061_contact_emails.sql creates contact_emails and contact_email_people. New immutable saved payloads wrap the provider delivery object with a separate recipients snapshot for portal history. The provider object contains To: admin@hopesojourns.com, BCC contact addresses, subject, plain text, escaped HTML, the standard footer, and embedded signature. If the ministry address is itself selected, omit it from BCC to avoid a duplicate. Only the delivery object is sent to Resend. Existing flat payloads remain readable; history labels their recipients as originally visible. Unresolved older messages with multiple visible To recipients cannot be retried: an administrator must verify provider delivery before resolving the original and preparing a private replacement. Do not rewrite an uncertain payload or reuse its key with different headers. Sent and captured history is retained without resending. No new schema migration is required for this privacy change. The sender and reply address are fixed to admin@hopesojourns.com. Reuse givingEmailFooter and the environment's private branding/brent-kern-signature.png object; a missing signature blocks preparation. Never accept sender, footer HTML, or signature bytes from the browser.

Authentication, Contacts permissions, CSRF, and the shared origin check protect these routes. Resend delivery uses the existing server-side secret and live settings. Test environments capture the complete message without calling the provider. The client-generated send ID and request hash reject changed-payload reuse. Atomic claims prevent overlapping sends; unresolved equal-content requests cannot create replacement messages. Saved retries reuse the exact payload and provider key after uncertain delivery, with a 23-hour limit inside Resend's 24-hour deduplication window. Confirmed rejections may use a fresh attempt key. Sent or captured messages return their existing status without resending. Accepted for delivery does not confirm receipt.

On provider acceptance, contact-email.ts atomically saves sent status and updates Last Contacted for the contact_email_people snapshot. The date is sent_at; the note is Email sent: followed by the subject, limited to 50 characters. This includes matching manual recipients and shared addresses, but excludes selected contacts removed from the final recipient list. Preserve any newer Last Contacted date and note. Captures, failed/unconfigured delivery and uncertain attempts do not update activity. A successful retry updates it once; repeated requests for an already-sent message do not overwrite later manual edits. No schema migration or historical backfill is required.

The contact composer and email history use a full-viewport native dialog shell with an explicitly centered paper card, bounded width and height, and internal scrolling. Scope display:grid to the open dialog. Use minmax(0, 1fr) tracks and min-width:0 on form items so addresses and filenames cannot force overflow. Keep the heading and Close control in a sticky header. Dynamic viewport sizing follows browser zoom and window changes without reopening or clearing the draft. Validate desktop, narrow and short windows, zoom changes while open, keyboard focus, and access to the bottom actions using synthetic local data.

Validate with the contact-email, inquiries, gift-thanks, contact-card-disclosure, and admin-ui-contract tests. Use Vitest --pool=threads --maxWorkers=2 on Windows when fork workers hang. Test fixed To and hidden BCC delivery, legacy retry blocking, selected recipients, manual additions, deduplication, invalid input, permissions, concurrency, uncertain retries, signature changes, footer escaping, and test capture using mocked delivery. Do not send real messages as a validation step. Apply migration 0061 separately to each isolated environment only after release approval; upload the updated private guides at that release. This change remains local and uncommitted pending approval.

People offers Select all visible contacts, including an indeterminate state; it affects the currently rendered page after column filtering and preserves selections on other pages. The existing spreadsheet selection control remains available. Contact cards show the latest accepted group email date and a Contact email history section, replacing the embedded reply composer. Existing Reply history remains readable. contact-email-records.ts centralizes safe saved-payload parsing, recipient summaries, page queries, and per-contact activity. admin.ts adds this activity to the People list and complete contact response. A saved-event notification refreshes visible contacts after sending or retrying. Manual recipients are associated with every matching active contact, including shared addresses, when the immutable message is prepared. Existing contact_email_people relationships survive later address edits.

Inbox Show adds Emails sent for users with Contacts read access. GET /admin/ministry/inbox?show=emails_sent&page=N requires Inbox and Contacts read access and returns only provider-accepted contact emails in pages of 30, sorted by sent time. The view uses the canonical contact_emails snapshot rather than duplicating or changing business data. Copies show subject, timestamp, visible To, BCC recipients, and complete saved text including the standard footer. These read-only copies are separate from actionable inbox notices and cannot be completed, trashed, or resent there. Captured, failed, queued, and uncertain messages remain in Email history. Older accepted group emails are also available. No new schema migration is required.

Interest awaiting reply appears on a contact's expanded summary and complete record when an open interest submission has neither an accepted contact email sent after that submission nor a sent reply to that submission. The button opens the same BCC composer for that contact. Automatic acknowledgments, test captures, failures, and uncertain results do not clear it. A newer interest submission can make it reappear. Closed inquiries do not show it. The group send does not automatically close the inquiry; accepted delivery updates Last Contacted as described above. Test these rules, contact association, history pagination, inbox copies and source permissions in contact-email-records.test.ts, alongside the existing contact-email, inquiries, ministry-inbox and contact UI checks. No real email delivery is needed for validation.

Contact email attachments use multipart POST /admin/contacts/emails with an email JSON field and repeated files fields; JSON remains compatible for messages without files. contact-email-attachments.ts bounds the request stream to 10 MB plus 128 KB of form overhead, allows five nonempty files of at most 5 MB each and 10 MB total, checks supported extensions and basic document signatures, and ignores browser MIME claims. Supported formats are PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, ODT/ODS/ODP, TXT, CSV, RTF, JPEG, PNG, and WebP.

Files are stored in the environment's private RECEIPTS bucket under contact-email-attachments/<SHA-256>. Immutable contact_emails payloads retain filename, size, digest, and storage key; binary documents are excluded from D1 payloads and API history. The request hash includes attachment filenames and content hashes. Delivery reconstructs Base64 content for the existing Resend attachment API, preserving the footer's inline signature and the exact saved files and idempotency key on uncertain retries. Missing or changed bytes block delivery before claiming the attempt. Test mode captures files without provider calls. No migration is required. A failed preparation may leave an unreferenced content-addressed object; never remove a file referenced by any saved email.

GET /admin/contacts/emails/:id/attachments/:index requires authentication and Contacts read access, resolves only immutable saved metadata, verifies bytes, and returns a forced download with private no-store and nosniff headers. Contact histories and Emails sent show filename/size links, never R2 keys or public URLs. Test delivery payloads, immutable retries, access control, downloads, corrupt files, unsupported formats, and size/count limits with contact-email-attachments.test.ts. No real email is needed for validation.

Formatted contact newsletters use format: html plus html and the required message text alternative on the existing send route. The default text contract and hashes remain compatible. contact-email-html.ts uses sanitize-html with explicit email tag/attribute and HTTPS image/link rules; it removes scripts, events, forms, redirects, base elements, embedded documents, SVG and unsafe URLs while retaining responsive style blocks and inline email CSS. CSS is trusted presentation content from authorized Contacts editors and never joins the portal DOM. POST /admin/contacts/emails/render requires Contacts edit and CSRF, sanitizes and returns the complete footer-inclusive preview without saving or sending. GET /admin/contacts/emails/:id/preview requires Contacts read and returns the immutable saved HTML, resolving only its stored inline signature. publicMail exposes a format marker; HTML is fetched lazily from history. Preview iframes have an empty sandbox (opaque origin, no scripts/forms/popups) and no-referrer. They load separate authenticated HTML documents so the portal CSP remains unchanged; srcdoc would inherit its inline-style prohibition. Preview responses use no-store, nosniff, SAMEORIGIN, and a CSP sandbox with no scripts/forms and only inline CSS plus HTTPS/data images. POST render replaces one private RECEIPTS snapshot per editor under contact-email-previews/<user-id>.json. GET /admin/contacts/emails/render/:id requires the same editor with Contacts edit access and a matching random preview ID, expires after 15 minutes, and deletes expired snapshots on access. A new preview replaces the previous snapshot, bounding retained drafts to one per editor. Saved-copy ?document=1 uses the same isolated HTML response with Contacts read access. Previewing creates no contact-email record or delivery. The UI requires a fresh preview after source edits. HTML is limited to 80,000 characters; HTML file loading is limited to 80 KB. Contact-email JSON requests alone allow 128 KB; other admin JSON defaults remain 48 KB, and attachment bounds remain unchanged. Hashes include original HTML for formatted sends; retries reuse the exact saved sanitized HTML, footer, text, recipients and attachments. Existing BCC, CSRF, contact activity, idempotency and test capture rules apply. No schema change is required. Validate contact-email-html, contact-email, attachments, records and UI tests, TypeScript, environment isolation and both Worker dry builds. The public Giving page and generated knowledge catalog also include the Founding Partners invitation, open to all monthly amounts without a fixed deadline or member limit.

The MMT Word builder places its latest revision on the contents page, avoiding a nearly empty page after the index. Keep all page references verified after regeneration.

## Bulk contact type changes

People and Contact spreadsheet share the contactTypeBulkControls component in admin/admin.js. Explicit selected IDs persist across pages and filters; Select all visible contacts adds the currently displayed filtered rows. A single chosen editable category can be added or removed for 1–500 selected contacts. Confirm the category, action and selected count; the spreadsheet confirmation also warns about unsaved row edits. Disable mutations without Contacts edit permission and while a type request is pending. Refresh the current list after success and report changed and unchanged totals in a live status region.

POST /api/interest/admin/contacts/bulk-types is handled in src/admin.ts. It requires an authenticated HS session, Contacts edit access and CSRF. Validate personIds, action (add/remove) and the canonical category allowlist; reject managed portal_access and nonexistent contacts before changing data. Deduplicate IDs and target only the chosen type. An atomic D1 batch inserts/deletes category rows, updates changed contacts' updated_at and records bulk_contact_type_updated audit events with action, contactType and the authenticated actor. Idempotent repeats leave already-correct contacts unchanged. Existing category triggers govern Volunteer access; display that effect before confirming Volunteer changes. Portal Access remains managed by Account settings. Contact details, other categories, giving and contact activity are preserved. No migration or historical backfill is required. Validate the bulk-contact-types integration tests, contact/permission regressions, TypeScript, palette, static assets and isolated Worker dry builds.

## Biblillion test-only game and insights

The runtime is preview/biblillion. Bank 2026-11-25.4 is a common-knowledge discovery game: familiar answers earn stamps and more unexpected answers earn more points. It contains 100 active prompts (43 Bible/faith, 29 geography/travel, 28 everyday life/care) and retains the original 286 archived questions for saved-round compatibility: 386 catalog questions total. friendly-bank.js creates separately identified, approachable Bible prompts from reviewed legacy facts; mission-bank.js supplies geography and care prompts. country-areas.js is a 248-record snapshot of the official UN M49 country/area list, with reviewed common-name aliases. M49 regions are statistical groupings, not claims about sovereignty. Antarctica has its own region. See docs/content/biblillion-question-review.md for sources and editorial review.

Most active prompts have 10 or more distinct answers; all 28 care prompts have at least 20. Synonyms are aliases rather than artificial extra answers. Naturally limited categories may have fewer choices. Each prompt has at least three familiar answers worth 35 or 50 points, a 35-point starting answer available through the free clue, and an optional 100-point discovery. Everyday needs accepts food, water, clothes, shelter, warmth, cooling, shoes, coats, and relational needs: food earns 35, love 85, someone to talk to 100. Care prompts accept reviewed equivalent phrases, with leading articles removed before matching. Unrecognized wording may still be valid; players can suggest it after a reveal. Never infer that it is factually wrong. Scores are editorial estimates, not measured rarity, spiritual importance, or objective rankings of human needs.

Broad answers remain separate from narrow discoveries. Community and belonging accept Job, Church and Family for 35 points, plus neighbors, clubs, teams and school. Existing specific answers and scores remain intact: Having a role and Being asked for their opinion still earn 100. makeMissionQuestions appends reviewed broad answers and per-concept aliases for community, belonging, welcome and loneliness. Care-only phraseInput accepts leading possessives and common wrappers (my family, our friends, having a job); factual Bible scopes remain exact. Fuzzy matching normalizes aliases the same way and preserves negation so no church is not corrected into Church. Extra words alone do not increase a score. The curated bank is checked first; selected open-ended prompts can use the bounded server judge described below.

COMMON_BANKS identifies the current and previous common-knowledge versions. dailyQuestions accepts an explicit bank version so old 2026-11-25.3 daily seeds and restored rounds remain valid; new rounds use .4. Client restoration and Worker validation allow active IDs for both versions, while earlier banks retain their historical ranges. Reward eligibility and event signatures preserve .3 retry idempotency. No migration is required. Compatibility checks compare 200 prior daily selections and all prior mission answer scores with the released modules.

engine.js retains deterministic 14-day/98-question schedules for legacy payloads. New browser-history rounds use the full 100-prompt active pool across Daily discovery and Practice. A question is recorded as seen when displayed, including skips/timeouts, rather than when merely dealt. The default three Bible/two geography/two care mix yields to remaining unseen prompts at pool exhaustion. All active prompts are easy-entry; focused passage-recall questions remain in the archive. Pool-specific seam swaps avoid repeating the preceding day's prompts. Practice uses the same shared unseen pool. Preserve all four previous banks' schedules, IDs, answers and scores. New-bank rounds cannot restore or submit archived question IDs. Older saved rounds remain intact; an explicit restart action or Practice lets players try the easier bank without silently losing progress.

timer.js provides a 25-second active-time countdown. Every round starts each question with a mandatory 25-second countdown, with limited retry and typing extensions; there is no untimed option or timer-off control. Save slot and remaining milliseconds, checkpoint while active, and save on pagehide. Reopening resumes remaining active time instead of granting another 25 seconds. Hidden tabs and open help/privacy dialogs pause the timer. Time expiry submits one skipped result with timedOut=true, reveals a discovery and does not advance until the player chooses Next. Restored older rounds also use the mandatory timer, preserving valid saved remaining time or starting the unanswered slot at 25 seconds. Handle bfcache pageshow by restarting the saved timer. Tests cover pause, refresh, expiry, absence of timer-off controls and storage restoration.

passport.js renders an original inline SVG eagle/shield cover, pale visa-page engraving and destination ink stamps. The American-style cover uses shared passport-navy and gold tokens. Seven borderless .passport-slot elements retain accessible stage/result labels; .passport-watermark shows a faint numeral that disappears beneath an earned stamp. The stamp uses currentColor, seeded texture, country/entry/date and a brief CSS rubber-stamp press. passport.css contains the visual treatment and finite travel animations. A new correct answer animates once; restored stamps are static. The mobile passport is collapsible; an earned stamp also appears in the reveal. All motion respects prefers-reduced-motion.

Keep the seven journey-step labels visible alongside the passport: Listen, Learn, Pray, Notice, Care, Serve and Arrive. Highlight the current step. Each destination stamp also carries its corresponding label, for example GREECE 1 with LISTEN · JOURNEY STEP beneath the date. These labels track progress through the seven questions, including missed questions; they do not create outlined stamp spaces on the visa page.

Everyone reaches the chosen destination after all seven questions, including players who miss every question. Misses earn no points or stamp; the final answer score determines the travel tier and may mean an unexpected layover. The arrival summary and celebration both confirm that the player reached the destination.

rewards.js is the shared travel-tier source: answer scores 0/175/300/450/575 select bonuses 0/25/50/100/150. Rewards use base answer points out of 700, not timer speed or existing bonuses. A finished current or balanced-bank round adds its travel reward and, if all seven answers were correct, the separate 150-point passport bonus; maximum 1,000. Every finished round receives a once-only destination-photo dialog, with replay. High tiers have a finite confetti burst; other tiers have a clock, connection or flight animation. These are game rewards, never real bookings, upgrades or trip credit. Server summaries generate the travel-bonus SQL from the same tier definitions. REWARD_BANKS includes both common-knowledge banks (2026-11-25.4 and .3) and 2026-11-25.2; those versions retain their 1,000-point maximum. The original 14- and 210-question banks retain their 850-point maximum and receive no retroactive travel bonus.

analytics.js automatically records each new answer, skip and timeout without a sharing preference or account. New payloads use reportingVersion=2026-11-25.auto1 and contain only canonical answer/skip, random event/round IDs, bank/day/mode, destination/slot and correction/timeout flags. They do not contain consent claims, raw guesses, names, emails, reflections or persistent player IDs. Earlier unshared saved answers are not backfilled. Fresh rounds and browsers saved with shareResults=false both use automatic reporting.

The allowlisted retry queue retains up to 100 events and preserves their IDs across reloads. Fetch omits credentials, rejects redirects and uses keepalive. A reconnect or next visit retries queued reports. Reset aborts the active request and clears pending events without allowing an old response to remove a new round's queued event; already recorded anonymous statistics remain. The API validates Origin, reporting version, allowed fields, dates, daily slots and canonical points; new reports omit consent/consentVersion. Valid legacy opted-in payloads remain accepted with their original signature so old retries are idempotent. No schema or question-bank version change is required. Counts are recorded rounds and results, not unique people or a guaranteed traffic census.

MMT uses automatic-statistics labels and no longer instructs players to opt in. Game privacy and destination screens disclose automatic reporting without a checkbox. tools/biblillion-analytics.test.mjs covers automatic defaults, old false preferences, offline restoration, queue sanitization, reset races and skipped/timed-out reports. tools/check-biblillion-passport.cjs verifies 21 unique automatic results from three local games, canonical-only payloads and dashboard totals, allowing safe retries after reload. tools/check-biblillion-automatic.cjs verifies the full local MMT flow with an old false preference, offline retry, raw-guess exclusion, timeout and reset/new-round reporting. MMT labels use Recorded rounds and Answers & skips. The test artifact uses biblillion-stats1 script revisions. An authorized release must update both the test Worker and Pages artifact; upload reviewed guide HTML only to the private test guide bucket. Production remains excluded.

Migration 0074 creates anonymous rounds, detailed results, daily answer aggregates, hashed hourly rate counters and private devotional drafts. A retained slot mask prevents recounting expired detail. Migration 0075 adds timed_out detail, a round timeout counter and its insert trigger; it contains no business-data copy. Detailed results expire after 180 days during new submissions; aggregate counts and summaries remain. Do not edit migrations already deployed to test.

POST /api/interest/public/biblillion/results is test-only. GET /api/interest/admin/biblillion requires Contacts read; POST /api/interest/admin/biblillion/drafts requires Contacts edit and CSRF. All game API paths return 404 in production. Test MMT navigation exposes Biblillion insights under People & ministry. Reports filter period/mode/destination and distinguish timeouts from voluntary skips. The Question library filter defaults to regular prompts; All and Archive expose older questions and their historical results. Cards show topic and Common knowledge or Archived status; difficulty filtering remains available for archived questions. Latest 50 rounds expose retained answers. Starter drafts remain private and editable/downloadable. Saving does not publish or email them. Geography, care and church-history sources are background context. Their devotional starter leaves Scripture blank and requires the editor to select a Bible passage before saving.

node cloudflare/build-test-site.mjs --biblillion-test creates isolated site-dist-biblillion-test, copies only runtime game files, adds TEST PREVIEW, output-only Resources navigation, cache revisions and no-store/noindex headers. Normal builds exclude game and dashboard. Release only after explicit user approval, to hopesojourns-test Pages on codex/test-admin-portal plus the isolated test interest Worker, D1 migrations and private test guide bucket. Production remains excluded unless separately authorized.

For local integration review, set BIBLILLION_PREVIEW_PORT=4196 and run tools/start-referral-preview.cjs with bundled Node. Open http://localhost:4196/biblillion/ and http://localhost:4196/admin/biblillion/. This fixture blocks external providers; never upload its database. Run node --test tools/biblillion.test.mjs, tools/check-biblillion-fun.cjs (clock, stamps, every travel tier, reduced motion and mobile), tools/check-biblillion-passport.cjs (game-to-MMT/draft flow), tools/check-biblillion-test-release.cjs (exact artifact/navigation), Worker tests/type checks/environment isolation/dry builds, normal/test build exclusion checks and Check-Color-Palette.ps1.

Each question starts at 25 seconds. A distinct unrecognized submitted answer longer than four non-space characters adds five seconds, capped at 15 remaining seconds; submissions at 15 or more seconds add nothing. Repeating the same normalized answer or submitting four or fewer characters adds nothing. Typing begun before zero permits one three-second finishing cushion. Submissions in that cushion earn no time extension. Save the cushion and attempted-answer keys on the current clock so reload cannot renew them. The clock continues during AI checking. An in-time submitted answer can be accepted when its bounded check returns; if it fails after expiry, record a timeout. Hidden tabs and help/privacy dialogs retain their existing pauses.

open-ended.js enables all active care questions plus listed open-ended travel prompts and defines the shared input/receipt contract; factual Bible and geography scopes remain curated. POST /public/biblillion/judge accepts only questionId and a short answer. It checks the isolated D1 review cache, then test-only BIBLILLION_AI using @cf/google/gemma-4-26b-a4b-it, thinking disabled, JSON output, 100 output tokens and a 2.8-second response deadline. No paid-provider fallback or automatic retry exists. A UTC-day atomic reservation caps new calls at 100 including failures, with a salted daily network limit of 60 checks; cached judgments remain available after the inference cap. This conservative token/call bound is below the current 10,000-neuron daily allocation for this feature; Cloudflare allowances are account-wide, so other account AI usage must also be monitored. Local preview can explicitly enable BIBLILLION_AI_PROBE to use a loopback provider probe; normal local previews make no external requests.

Migration 0076 creates biblillion_answer_reviews, immutable biblillion_answer_receipts, daily budget counters and result judgment_id provenance. An accepted AI answer receives provisional 35/50/65 familiarity points. The server validates immutable receipt ID, question, canonical answer and stored points before recording a result. The browser stores the receipt for reload/retry; it cannot supply server points. Rejected or uncertain ideas enter review without receipts. GET/POST /admin/biblillion/reviews requires Contacts read/edit and write CSRF; edits are audited. Approvals can set canonical wording and 35/50/65/85/100 future points; rejection prevents future acceptance. Pending restores the AI decision. Existing receipts remain valid and old event signatures remain unchanged. Review/cached answer records persist for editorial maintenance, separately from the 180-day detailed game-result retention. Input filters reject obvious contact information, URLs and instruction text; the UI requests ideas without personal details.

Validate with tools/biblillion-timer.test.mjs, test/biblillion-judge.test.ts and tools/check-biblillion-judge.cjs in addition to existing analytics, game and release checks. Apply migration 0076 only to test before deploying its Worker and Pages artifact. Production has no game AI binding or enabled flag.

Daily renewal uses America/Chicago dates. A completed daily journey automatically becomes a fresh round on the next day, including when a tab stays open across midnight. An unfinished prior-day journey remains available with a prominent Start today’s new discovery invitation; explain that choosing it replaces that saved daily journey. Daily and Practice share the same history. Resuming a question or reading its reveal is not a new repeat. Clearing browser progress also clears question history; another browser/device has its own history.

Unfamiliar answers on every active care prompt and listed open-ended travel prompts reach AI after local matching, even when the spelling checker has several suggestions. Accept ordinary punctuation and up to 100 characters, while screening links/contact details and instruction text. Explain whether an AI check, a saved AI decision or an editor decision rejected an idea. Service limits or unavailable checks must not be described as a wrong answer. Factual prompts clearly state that they use the reviewed bank rather than AI. Older pending invalid/uncertain AI decisions are checked once under the corrected policy; editor decisions remain authoritative.

The browser-history-v1 selection marker and shownSlots preserve personalized active-question order and resume state without storing player identity on the server. restoreHistory filters current IDs; seedHistory imports only displayed questions from the currently saved daily/practice rounds on first migration. adoptHistoryRound upgrades current-bank saved rounds without changing displayed slots; untouched older bank schedules remain supported. showHistoryQuestion selects unseen topics first and completes all 100 before incrementing the history cycle. mergeHistory preserves the newest cycle and merges same-cycle seen IDs from browser storage. rolloverDaily renews completed or unstarted old rounds without resetting same-day progress.

Automatic events optionally include selection=browser-history-v1. The Worker accepts personalized daily selections only for the current bank with automatic reporting and active question IDs. Legacy requests without the marker keep their original deterministic schedule validation and signatures. Server scoring, immutable receipts and per-round question/slot uniqueness stay enforced. No schema migration is needed; question history remains browser-local. Run tools/biblillion-history.test.mjs and tools/check-biblillion-history.cjs in addition to existing game, timer, analytics and Worker checks.

The regular pool now contains 100 prompts. The Scripture-number question accepts digits and number words with passage references; do not imply that a number always has one symbolic meaning. The existing color question includes translation-specific terms, and the existing miracle question accepts Old and New Testament examples. This avoids duplicate prompts. Leviathan and Unicorn each earn 100 points in the regular Bible-animal question. Unicorn links directly to Job 39:9 in the King James Version, with a brief note that many modern translations use wild ox. Direct Bible Gateway KJV sources are labeled Scripture (KJV), not Background source.

Keep the original question, “Name a continent.” The hint may mention continental groupings without naming the extra answers. Additional accepted names remain discoveries, with geographic context shown after the answer. Oceania is a separate accepted answer from Australia; Pangaea and Pangea are equivalent. America/the Americas, Eurasia, Gondwana, Laurasia, Rodinia, Zealandia and Columbia/Nuna are accepted with source/context notes. Explain that geographic conventions differ and that ancient or submerged landmasses are not all separate present-day school continents. French/Spanish Latin-script names such as Europa, América del Norte and Océanie are accepted aliases.

SCRIPTURE_NUMBERS is appended to QUESTIONS so every older ID/index retains its position. The legacy fixed daily deck excludes friendly-number, keeping all 400 checked .3/.4 daily schedules unchanged; browser-history rounds use the full active pool and encounter the added number question before repeats. Existing canonical answers and points are retained, including historical Australia results that may have represented Oceania before its answer was separated. No bank-version bump or migration is needed for this additive content update.


## Resources navigation on iPhone

The shared script.js focusout handler closes Resources only when relatedTarget is a non-null element outside the disclosure. In WebKit iPhone-style touch tests, tapping a submenu link blurs the summary with relatedTarget=null; immediately closing the disclosure removes the link from hit testing before mouseup/click, so navigation never occurs. Keep it visible for that focus transition. Existing document outside-click, Escape and link-click handlers still close the menus; a keyboard Tab to a real outside element also closes Resources. Do not replace native link navigation with a scripted location redirect.

The test builder uses the biblillion-safari1 script cache revision so returning visitors fetch the corrected shared handler. Biblillion remains test-only. No Worker or schema change is required for this fix.

Run tools/check-resources-navigation.cjs against the test artifact on localhost:4195. Set PLAYWRIGHT_BROWSERS_PATH to the checkout's .tmp/playwright-browsers and install the official Playwright WebKit browser there using the bundled runtime/package CLI if absent. --regression-proof restores the old handler only inside an isolated request interception and asserts the lost tap, then tests the real fixed artifact. Coverage includes WebKit iPhone emulation at 375/390/430 pixels, homepage/About entry, keyboard Tab/Escape, outside click, All resources and Chromium Android taps. Set HS_NAV_ORIGIN=https://test.hopesojourns.com for post-release verification. WebKit emulation is not a physical iPhone test. Research: Apple's Safari Web Content Guide, Handling Events, https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/HandlingEvents/HandlingEvents.html .

### Biblillion adventure state, word cloud and travel journal

New rounds carry adventure=journey-v1 plus themeId. discovery.js holds a tentative slot/phase/latest answer; only bankDiscovery commits one final result and triggers automatic analytics. Dig deeper clears the tentative score and resumes the saved clock, including its used extensions and cushion state. restoreDiscovery validates canonical answers or immutable AI receipts and recomputes points. Older saved rounds without the marker retain their original immediate-reveal behavior. No bank-version bump or legacy schedule change is required.

adventure.js defines five authored themes, source-backed destination phrases and editorial cloud ordering. Each active question has theme tags. The history selector prefers matching unseen questions within the planned topic, falling back to other unseen prompts; all 100 active questions still drain before any repeat. Archive IDs, answer points and earlier daily schedules are preserved. Arrival explains how many questions matched rather than claiming all seven did. Imagined reflections are clearly labeled; no host testimonies are generated.

Test-only migration 0077_biblillion_word_cloud.sql seeds database editorial answer rankings for all 100 questions and creates question-scoped anonymous contribution rows. GET /api/interest/public/biblillion/cloud?questionId=... returns editorial rankings until 25 distinct contributors have reviewed canonical answers, then measured frequencies. Automatic final-result events may add cloudToken, a random per-question browser key. The server validates it and stores only a salted SHA-256 hash scoped to that question. The same browser updates its latest reviewed choice, rather than increasing that question’s contributor count. Browser contributors are a practical approximation, not verified unique people; clearing storage or another browser creates a new key. Existing historical stats are not backfilled as unique users. Unreviewed AI-only answer labels are excluded from the public cloud. All routes remain test-only, and public results retain origin/rate/scoring/receipt validation. Cloud data never changes point values.

souvenirs.js stores the latest 60 completed validated rounds in hs-biblillion-journal-v1, once per arrival; Journal is accessible from the header and summary. Canvas downloads create a local PNG using same-origin destination assets and shared color tokens. No postcard or reflection is sent to a provider. Sharing invokes the device sheet or clipboard, with a manual-copy fallback and optional mailto invitation; the app does not send email. Only the game link and invitation text are included. Clearing progress also clears journal entries, cloud keys and pending stats; recorded anonymous results are unaffected.

The local referral preview allows the public cloud GET and the three new runtime modules. Test builder/preview allowlists include adventure.js, discovery.js and souvenirs.js; normal builds continue to exclude Biblillion. Validate with tools/biblillion-adventure.test.mjs, existing game/history/timer/analytics tests, tools/check-biblillion-adventure.cjs, Worker Biblillion/AI tests, TypeScript, palette check, isolated artifact checks and deployment dry run. Test deployment requires only migration 0077 in the isolated test database; never copy business data or deploy this game to production.

### Biblillion mobile controls and moderated scoreboards

Next now calls bankDiscovery and advances the slot immediately; ReTry returns to the answer input with the remaining clock. Review last discovery renders a finalized slot in discovery-dialog. upgradeDisclosures converts game details/summary markup into real buttons and hidden panels with unique control IDs and expanded states. It also converts the passport cover while retaining existing passport classes/open styling. The compact mobile HUD keeps destination, points and route visible; the full passport is available in passport-dialog. Input focus is set after each question render and retry, without focus-dependent layout changes. Timed-out reveals focus and highlight Next question. Mobile and Safari-style checks cover one-step progression, input focus, disclosures and stable button hit targets.

bubble-cloud.js lays out up to 20 circles, sorted by weight, with the largest at the center. Deterministic seeded scatter and collision checks keep refreshes stable; resize recalculates geometry. Size reflects the existing editorial/live cloud source, not a change to point values. Screen-reader labels retain full answers and frequency/rank context even when text wraps.

Migration 0078_biblillion_scoreboards.sql adds round publication-key hashes, player-name review records and opt-in public leaderboard entries. Every newly recorded round gets a random private round-specific scoreSecret at its first answer; analytics retry events and restored rounds preserve it. The server stores its SHA-256 hash, binds subsequent events to that proof, and never exposes it on public score responses. Resumed older rounds do not acquire a new secret midway; their original stats continue, but publishing an older unbound round is unavailable. Personal top five completed journeys persist separately from the 60-postcard journal in hs-biblillion-best-v1; the optional browser name uses hs-biblillion-name-v1. Cleared local data removes these, not an already posted public score.

GET /api/interest/public/biblillion/scoreboard exposes only the top five opted-in completed current-bank rounds: approved name or Traveler, server-calculated total, date, mode and destination. POST accepts only roundId, secret and name; it verifies origin, rate limits, proof ownership and seven recorded results, rejects supplied totals, and derives all points/bonuses from stored aggregates. Posting the same round is idempotent. Client-side totals cannot be submitted as global scores. This is an anonymous game board, not verified identities or a competitive anti-cheat system.

player-names.js is shared between browser and Worker validation, with a matching declaration file. It restricts names to 2–20 English letters/numbers/spaces/apostrophes/hyphens, normalizes text, and screens profanity, common obfuscations, contact-like characters and staff impersonation. New custom names remain pending; only a Contacts editor’s MMT approval makes them public. /admin/biblillion/names GET/POST uses existing session, permission, CSRF and audit protections. Rejection hides related leaderboard entries without changing private round statistics. The public alias is not a unique or verified identity. MMT adds the Player names section with Pending/Approved/Rejected/All filters and Approve name/Reject name buttons.

Validate with tools/biblillion-mobile.test.mjs and tools/check-biblillion-mobile.cjs (also --webkit), the updated adventure and legacy common checks, all Node game regressions, Worker tests, TypeScript, environment isolation, test artifact checks and the palette check. Local preview permits scoreboard GET/POST, name-review POST and the new runtime modules; normal production builds continue to exclude Biblillion. Migration 0078 is local/test-only unless a separate release is explicitly authorized. Current mobile/scoreboard changes remain uncommitted for review.

### Biblillion non-scoring opening preview

opening.js and opening.css implement the silent three-scene preview in opening-dialog. The 11-second timeline uses requestAnimationFrame, pauses while hidden or explicitly paused, and supports Skip intro, Play now and Escape. Reduced-motion preference changes switch to a still summary with no automatic dismissal; the player starts explicitly. createOpening exposes autoPlay(store) and play(). The first game render waits through a promise callback rather than blocking module evaluation with top-level await; load events remain usable while the preview is open. Existing background-tab/dialog timer behavior pauses a replay during actual play, and replay preserves input and score state.

The browser-local hs-biblillion-opening-v1 value records the most recent America/Chicago date. shouldOpen bypasses either unfinished mode and suppresses repeat automatic openings that day. Clearing game progress clears this preference too. No opening event, demo answer, point, stamp, contact, or seen-date is sent to MMT. No new Worker route, integration, schema, media service or paid generation is involved. Actual demo scores come from mission-everyday-needs; the passport uses stampMarkup and JOURNEY_STEPS. Destination cards use existing Athens and Belize imagery plus the smaller Mexico City host street-setting WebP, approximately 644 KB total instead of multi-megabyte source images. Do not promise arrival stamps for incorrect answers: this is an illustrative passport, while the real game retains its scoring rules.

The test builder, static preview and isolated referral-preview allowlists include opening.js and opening.css. Normal builds still exclude Biblillion. Existing browser checks dismiss the preview in fresh contexts so their assertions continue to exercise gameplay; the dedicated tools/check-biblillion-opening.cjs checks the complete sequence, pause/skip/automatic finish, daily suppression, unfinished bypass, manual replay with preserved timer/input, reduced motion, small portrait/landscape layouts and blocked storage. tools/biblillion-opening.test.mjs verifies the policy, timeline boundaries and real example scores. Browser tooling uses the currently bundled Playwright runtime. No backend behavior changes; validate existing game regressions, mobile/Safari-style checks, static references and the palette before release. Authorized commit, push and test-only deployment after validation.

## Revision history

- December 29, 2026 - Version 5.61. Removed archive iframe and embedded-reader behavior, preserving direct issue navigation and matched PDF downloads.

- December 29, 2026 - Version 5.60. Documented the December 29 newsletter, archive reader script, issue PDFs, embedded presentation and private-data boundary.

- December 28, 2026 - Version 5.59. Finance dashboard reconciles charitable receipts, journey payments, and other income without ledger changes.

- December 28, 2026 - Version 5.58. Added private per-journey estimates, JSON transfer, optimistic revision and ledger-isolated saving.

- December 27, 2026 — Version 5.57. Corrected production consolidated-session metadata and legacy CSM sidebar references; documented signed-in PayPal navigation regression coverage.

- December 14, 2026 — Version 5.55. Documented the approved production promotion, preserved CSM data and attachments, private backups, and safe rollback procedure.

- December 14, 2026 — Version 5.54. Added the isolated consolidated CSM/HS portal, shared navigation and ministry finances pilot. Test-only release; production unchanged.

- December 3, 2026 — Version 5.53. Connected nine public Athens interviews with timed captions, added YouTube preview mode, and documented the authorized Biblillion production build, routes, isolated migrations and bounded provider configuration.

- December 3, 2026 — Version 5.52. Documented the Athens collection manifest, YouTube/native adapters, queue cancellation, channel guide, read-only local preview and explicit media/caption release gate. No API or database changes; local review only.

- December 1, 2026 — Version 5.51. Added the silent, skippable opening preview, scoring demonstration and passport sequence, daily preference, unfinished-game bypass and reduced-motion overview. Help can replay it without affecting the real game. Authorized commit, push and test-only deployment after validation.

- November 28, 2026 — Version 5.50. Simplified mobile game layout, added Next/ReTry and focus behavior, button disclosures, centered bubble clouds, personal/global top-five scores and MMT player-name review. Local validation and review; no release authorized.

- November 27, 2026 — Version 5.49. Added latest-answer risk choices, animated route, editorial/live word cloud, themed reflections, destination phrases, postcard journal and friend invitations. Preserved the complete question bank and legacy saves. Authorized commit, push and test-only deployment after validation.

- November 27, 2026 — Version 5.48. Added Scripture numbers; expanded colors, miracles and continent conventions; added Leviathan/Unicorn at 100 points with KJV source labeling. Preserved prior daily schedules and the shared no-repeat pool. Local changes awaiting release approval.

- November 27, 2026 — Version 5.47. Corrected AI fallback paths and feedback, added automatic new-day renewal and shared browser question history covering all 99 regular prompts. Local changes awaiting release approval.

- November 27, 2026 — Version 5.46. Added bounded open-ended AI answer checks, private MMT answer review and limited retry/typing timer extensions. Authorized commit, push and test-only release after validation.

- November 25, 2026 — Version 5.45. Made anonymous game statistics automatic, documented the versioned report protocol, legacy retries, reset behavior and integration checks. Authorized test-only release after validation.

- November 25, 2026 — Version 5.44. Corrected Resources focus-loss handling for iPhone-style taps, added WebKit regression checks and revised test script caching. Authorized commit, push and test-only release after validation.

- November 25, 2026 — Version 5.43. Added broad community answers, care-phrase normalization and negation protection while preserving narrow scores and prior-bank progress. Local review; release requires approval.

- November 25, 2026 — Version 5.42. Documented the American-style passport, common-knowledge bank and broad answer sets, 14-day topic mix, phrase matching, archive filter, background sources, mandatory 25-second timer and preserved legacy scoring. Local review; release requires approval.

- November 25, 2026 — Version 5.41. Documented the 76 broad prompts, balanced difficulty decks, legacy recovery, active-time timer, destination ink stamps, score-based rewards, timeout migration 0075 and updated MMT reporting. Authorized commit, push and test-only deployment after validation.

- November 25, 2026 — Version 5.40. Expanded Biblillion to a 210-question daily cycle, destination passports, forgiving spelling, consented analytics, migration 0074, Contacts-protected MMT insights and private devotional drafts. Documented test-only release and validation.

- November 24, 2026 — Version 5.39. Documented the isolated Biblillion test artifact, Resources overlay, runtime cookie scope, test-only Pages release, normal-build exclusion and production integrity verification. Test-only deployment authorized.

- November 24, 2026 — Version 5.38. Documented Biblillion content validation, editorial scoring, deterministic daily rounds, browser-only resume, exact preview allowlist and local checks. Local review; no release authorized.

- November 24, 2026 — Version 5.37. Updated Prayer Portal gender validation and controls; preserved legacy resource restrictions without a data migration. Local changes pending release approval.

- November 24, 2026 — Version 5.36. Added public /mission-journey/, live consented outline delivery and preparation profiles in MMT, migration 0073, shared trip/destination invitations, Resources navigation and synchronized release checks. User authorized commit, push and both deployments after validation.

- November 24, 2026 — Version 5.35. Added referral-source validation and storage, contact-history projection, inquiry/review displays, migration 0072, isolated local review and homepage invitation preview. No release authorized.

- November 24, 2026 — Version 5.34. Documented the local Mission Journey prototype, browser resume, seven-day content, consent boundaries, allowlisted preview server and checks. Email/MMT handoffs remain simulated.

- November 24, 2026 — Version 5.33. Added authenticated two-round prayer trivia, stable question IDs, server scoring, first-completion leaderboards, resume/abandonment and migration 0020. Local changes pending release approval.

- November 20, 2026 — Version 5.32. Documented content-driven homepage hero and responsive action layout.

- November 20, 2026 — Version 5.31. Added optional visitor interviews, isolated storage migration, verified contact association, insights permissions, and local review. Pending release.

- November 20, 2026 — Version 5.30. Added Camino de Santiago and Kilimanjaro destination intake, public routes, migration, and isolated local preview. Pending release.

- November 16, 2026 — Version 5.29. Added reusable Mexico City host photography and ministry briefing, journey-specific proposed schedules, and clear notice of changes before and during travel. Pending release.

- November 16, 2026 — Version 5.28. Standardized Prayer Portal action controls and documented the accessible phone navigation drawer, responsive header and page layouts. Local review pending release.

- November 16, 2026 — Version 5.27. Added safe browser API error handling and refined Prayer Portal card action buttons with full-width audience metadata, consistent touch targets and whole-label wrapping. Local review pending release.

- November 16, 2026 — Version 5.26. Added Prayer Portal lossless upload compression, admin file storage search and permanent deletion, and universal moderation disclaimer. Local changes pending release approval.

- November 16, 2026 — Version 5.25. Added Prayer Portal session restoration and update checks, collaborative prayer editing, comments/hearts, written prayer history/tags, private attachments/audio, admin membership visibility and archive/restore. Local implementation pending release approval and isolated private R2 provisioning.

- November 16, 2026 — Version 5.24. Documented Outreach separation, history and promotion, task state repair, sidebar counts/read status and remembered sign-in. Local changes pending release approval.

- November 11, 2026 — Version 5.23. Documented newsletter routes, source provenance, shared Resources disclosure, category URL filters and release validation. No migration. Prepared for the authorized test and production release.

- November 11, 2026 — Version 5.22. Removed public destination photo credits at Brent’s request; source/license metadata retained privately. Local pending release.

- November 9, 2026 — Version 5.21. Added permission-checked atomic bulk contact type add/remove, selection controls, managed-category rules and tests. No migration. Pending release approval.

- November 9, 2026 — Version 5.20. Added sanitized HTML newsletter delivery, isolated previews, saved-copy retrieval and validation. No migration. Pending release approval.

- November 9, 2026 — Version 5.19. Added automatic production invitation email, admin send status and manual fallback; test/local mail capture remains isolated. Sender prayer@hopesojourns.com forwards incoming replies to christianstepsministries@gmail.com. Local review; pending release approval.

- November 8, 2026 — Version 5.18. Added the approved Prayer Portal logo with praying-hands j and Prayer Portal subtitle. Original website/MMT logo preserved. Local review; pending release approval.

- November 7, 2026 — Version 5.17. Added searchable How it Works and provisional full-access instructions; verified help and daily devotional navigation for provisional accounts. Local review only.

- November 7, 2026 — Version 5.16. Added independent prayer daily devotionals, samples, scheduling, private read tracking and admin curation. Local review only.

- November 7, 2026 — Version 5.15. Added optional remembered sign-in, password visibility, inclusive Christian wording and actionable admin review notices. Local review only.

- November 5, 2026 — Version 5.14. Added account-wide list density, counted prayer hearts and resource thumbs with privacy and lifecycle checks. Local review only.

- November 4, 2026 - Version 5.10: Added task Created dates, independent compact down/up controls, contact buttons and reversible Delete / Restore. Release authorized for test and production.

- November 4, 2026 - Version 5.09: Simplified meeting entry, ordinary introduction tasks, optional contact reminders and one Finish meeting action. Local review only; not deployed.

- November 3, 2026 — Version 5.08. Added provisional access, audited membership decisions, Global prayer audiences and server-enforced restrictions. Local review only.

- November 3, 2026 - Version 5.07: Added compact meeting grid rows with independent down-arrow expansion and up-arrow collapse. Local review only.

- November 3, 2026 - Version 5.06: Added direct meeting-task editing and completion with preserved source links and stale-edit protection. Local review only.

- November 3, 2026 - Version 5.05: Separated named introduction targets from unnamed promises, blocked unselected names, and made contact creation and Inbox/Tasks reminders explicit. Local review only.

- November 3, 2026 — Version 5.04. Added full-profile access requests, audited approval, automatic reset email with isolated capture mode, and privacy/recovery tests. Local review only.

- November 3, 2026 - Version 5.03: Added meeting schema, permissions, shared tasks and Inbox integration, calendar-file import and refresh, contact matching, and local preview procedures. Local review only.

- November 2, 2026 - Version 5.02: Recorded read-only audience verification, the explicit James Bryant inclusion, and one-time migration behavior for the authorized dual-environment release.

- November 1, 2026 - Version 5.01: Staged the one-time Newsletter audience migration with name, country, and email exclusions; verified unreleased attachments. No deployment or live data change.

- November 1, 2026 - Version 5.00: Added Newsletter migration, API/import/UI behavior, and sender-integration findings. Local pending release.

- October 30, 2026 — Version 4.99. Added the third curated book and paragraph descriptions; verified restriction preservation and one-time migration behavior. Local review only.

- October 29, 2026 — Version 4.98. Documented prayer audit table presentation; existing audit API and permissions are unchanged. Local review only.

- October 29, 2026 — Version 4.97. Added local recommendations with admin review badges, authenticated resource images and book covers, private gender/birth-date profile fields, and server-enforced resource audiences. Pending release approval.

- October 29, 2026 — Version 4.96. Added the local resource library, categories/tags, search/filter/order controls, hidden-item protection, audited admin curation, and seeded book references. Release remains subject to approval.

- October 29, 2026 — Version 4.95. Prepared the authorized admin/profile release with account moderation, protected primary ownership, regular-member-only enrollment, explicit admin promotion, usernames, private optional profile fields, introductions, and master notification preferences. Word visual/page-reference checks remain blocked by renderer availability; unreviewed editions remain unpublished.

- October 29, 2026 — Version 4.94. Prepared the authorized prayer test/production release with isolated hosted SQLite storage, first-admin invitations, release health checks, and environment validation. Unreviewed Word editions remain local pending renderer availability.

- October 28, 2026 — Version 4.93. Centered email dialogs within all window sizes and added atomic Last Contacted updates after accepted contact emails, including retry and recipient safeguards. Local changes pending release approval.

- October 28, 2026 — Version 4.92. Added accountability groups, join approvals, accepted group invitations, membership-aware post/notification access, group preferences, and reusable single-organization configuration. Local work pending required document review and release preparation.

- October 28, 2026 — Version 4.91. Documented the independent prayer Worker, API, isolation, authorization rules, local commands, notification model, and remaining release preparation. Local work pending review.

- October 27, 2026 — Version 4.90. Added email attachments, file limits, saved private downloads, and attachment-preserving retries. Local change pending release approval.

- October 26, 2026 — Version 4.89. Documented contact selection, contact email history, sent inbox copies, interest reply indicators, recipient associations, pagination, and permissions. Local change pending release approval.

- October 26, 2026 — Version 4.88. Changed contact email delivery to BCC with admin@hopesojourns.com as the only visible To address. Documented private recipient snapshots, compatibility with existing history, and blocked retries for older visible group emails. Local change pending release approval.

- October 26, 2026 — Version 4.87. Documented the contact group composer, signed standard footer, Resend delivery, permissions, immutable email history, guarded retries, and migration 0061. Local implementation pending release approval.

- October 26, 2026 — Version 4.86. Scoped card initialization to independent sections, documented keyboard checks, and added the six-panel collage. The labeled revision removes image AI-content text at the user's request and replaces the waterfront with a verified Halifax, England source. No portal or database changes. Local review only.

- October 26, 2026 — Version 4.85. Documented the corporate routes, Leadership Transformation curriculum, shared navigation, explicit public build inclusion, regenerated knowledge catalog, and localhost review procedure. No database or portal workflow changes. No release authorized.

- October 26, 2026 — Version 4.84. Added trips/mexico-city/overview.js and overview.css, loaded only for Mexico by destinations-public.js. The renderer adds proposed service, itinerary, preparation, estimate/inclusions/exclusions and transparency sections plus a sidebar estimate. assets/mexico-city-outreach-brochure.png is extracted unchanged from the existing Mexico brochure; no crop. docs/content/destination-releases/mexico-city-2026-10-26.json holds reviewed portal summary/introduction/service/notes updates. Apply these fields through the authenticated destination editor or a revision-guarded maintenance update independently in each environment only when release is authorized; preserve dates, availability and all other fields. The introduction removes an obsolete date; current dates continue to come from MMT. Public HTML metadata, script cache versions and the catalog are refreshed. No schema migration is required. Release authorized for test and production on October 26, 2026; verify the deployed version before training.

- October 26, 2026 — Version 4.83. Interest payload validation and fingerprinting include optional ageRange, occupation and church. src/interest-profile.ts defines the five age values and atomic JSON profile merges. New contacts receive supplied fields; matched contacts remain unchanged until selected fields are approved. Review responses include profileRevision; the revision is checked before and inside the atomic profile write so stale reviews roll back. Unchecked profile keys, proof metadata and other contact history survive. Additional data and reusable application prefills recognize ageRange/occupation and preserve them when reviewing older applications. No migration is needed. Static cache versions and the public catalog were refreshed. Local change pending release.

- October 25, 2026 — Version 4.82. Migration 0060 adds invitation preview/outbox context snapshots. Read-only invitation preview resolves current traveler/contact records rather than requiring the board's old revision. It skips missing/invalid contact emails, ineligible travelers and submitted applications without creating links or messages. Send requires the matching preview ID, selected IDs, regeneration choice and additional-information hash, and checks recipient address/name, trip title and workflow revision again inside the atomic invitation/outbox transaction. The optional 4,000-character admin message is escaped in HTML and included in the frozen signed email. Idempotent retries retain the original recipient, content and skipped list. One Request application UI offers normal invitation or explicit Regenerate link and email; legacy manual-link API routes remain supported for compatibility. Released to test and production with isolated databases and private uploads. All 380 tests and browser checks passed; deployed assets, API health and database integrity were verified. Test captures invitations; production uses configured live portal email.

- October 25, 2026 — Version 4.81. Traveler workflow rows expose data-traveler-stage from their existing stage value. Scoped CSS colors only .vetting-stage-label with shared success/error/info/warning/ink tokens; table backgrounds and other text remain unchanged. No API, data or workflow transition change. Local review only.

- October 25, 2026 — Version 4.80. Migration 0059 stores private background-clearance proof versions in the existing environment-isolated RECEIPTS bucket. Authenticated contact-read GET /admin/traveler-profiles/:personId/background-proof serves a scoped current/version image with private no-store headers; contact-edit multipart POST atomically saves profile metadata and the new proof reference with revision/CSRF checks, 2 MB and JPEG/PNG/WebP byte validation, and R2 cleanup on DB failure. Prior private versions remain for audit. The shared image optimizer has optional proof settings (2,000-pixel long edge, WebP quality .85/JPEG fallback, forced re-encode, 2 MB limit), preserving original trip-photo defaults. Admin-only investigation date/company/reference/type are allowlisted separately and preserved when application answers are reviewed; the bearer application response and form exclude those fields and all proof metadata. Local review only.

- October 25, 2026 — Version 4.79. Migration 0058 adds one-use invitation claims, hashed page-session tokens, encrypted application email outbox and sandboxed previews. application-preview, application-emails and application-retry endpoints create personalized branded invitations through the configured portal Resend service, or capture only in test. Shared traveler email delivery retains immutable payload/idempotency keys, uncertain delivery safeguards and review history; opened, expired or revoked links cannot be resent. Invitation creation and outbox insertion are atomic and revision checked. backgroundCheckOnFile is an optional allowlisted yes/no/not_sure profile/application field, prefilled across trips and saved only after review. It never clears administrative screening. Local review only.

- October 25, 2026 — Version 4.78. Migration 0057 adds application rejected_at and rejection_reason independently of traveler rejection. The review endpoint accepts rejected with a required reason, ignores profile-copy requests, retains original answers and audit attribution, and returns the active traveler to application review without removing them. Confirmed and Waitlisted membership and finances are preserved. Rejected submissions are excluded from later approval and may be replaced through a new private application link. Safe allowlisted answer parsing lets administrators inspect and reject unreadable JSON. Inbox, roster and contact indicators show Application rejected; rejected application history remains accessible without creating suitability rejection notes. Local review only.

- October 25, 2026 — Version 4.77. Migration 0056 adds durable application review status, reviewer and time. POST /admin/trips/:tripId/vetting/:personId/review atomically records review/approval, optional profile save and membership stage with permission and revision checks. Bulk and Team approvals update the same application state. Shared traveler-application-review.ts supplies Inbox, board and contact indicators. Inbox notices cannot be manually completed or deleted; their source review decision controls status. Contacts show submitted application links and indicators inside collapsed Additional data, without copying unreviewed answers into saved profiles. Deep links open the matching trip review dialog once. Approval preserves Waitlisted and creates no financial account or charges. Local review only.

- October 25, 2026 — Version 4.76. The application loads /phone-ui.js. Shared traveler forms use its U.S. phone formatter for emergency contact inputs and readouts, including reviewed application answers. Formatting is presentation only. The isolated localhost server allows this shared static asset. Local review only.

- October 25, 2026 — Version 4.75. Made main contact name and Country authoritative for traveler prefills and read-only in Additional data. Local review only.

- October 25, 2026 — Version 4.74. Prefilled allowlisted traveler application fields from known contact/profile values, preserving saved legal identity and citizenship, clarified optional personal references and placed contact fields in collapsed Additional data. Local review only.

- October 25, 2026 — Version 4.73. Added reversible traveler rejection, required attributed contact review notes, future-trip review indicators, and separate capacity waitlisting. Local review only.

- October 25, 2026 — Version 4.72. Added local traveler workflow, optional application exceptions, private contact details and optional background screening; pending local review. Fixed screening Save for Not needed and clarified conditional required fields and visible errors.

- October 23, 2026 — Added potential traveler conversion and dated contact journey history. Local pending release.

- October 22, 2026 — Fixed story preview selection eligibility and added save feedback beside the button. Local pending release.

- October 22, 2026 — Added section-specific Select all and Clear all controls to Past-trip story. Local pending release.

- October 20, 2026 - Version 4.71. Added verified recovery-address changes, protected account forms and atomic concurrent-login limits. Session timeouts remain unchanged.

- October 20, 2026 — Version 4.67. Added the private developer web guide and administrator footer link. Release authorized for test and production.

- October 18, 2026 — Replaced separate reuse approval and withdrawal buttons with one state-dependent control. Local pending release.

- October 18, 2026 — Added guarded Move to trash, pending-only restore and public Questions & answers navigation links. Local pending release.

- October 18, 2026 — Version 4.64. Kept contextual question icons visible inside collapsed and expanded pathway summaries, preserving disclosure state and keyboard access.

- October 18, 2026 — Version 4.63. Redesigned public FAQ with shared navigation, themed search and answer cards, responsive controls and expandable privacy details. Local pending release.

- October 18, 2026 — Added checked-item approval for the Knowledge & FAQ queue and sources, with visibility preservation, separate publication and partial-failure reporting. Local pending release.

- October 18, 2026 — Version 4.61. Replaced grid-sized question buttons with accessible contextual icons; expanded automatic public text/document/source search, preserved manual withdrawal and private-data isolation, and added migration 0050 plus catalog freshness validation.

October 18, 2026 — Version 4.60: Added Christian Steps Ministries BCC to new automatic and manual gift thank-you emails. Local pending release.

- October 16, 2026 — Version 4.59. Added live public question/FAQ and authenticated Knowledge & FAQ workflows, granular rights, reviewed sources/transcripts, retention, topic analytics and test/production release procedure. Paid services remain disabled by Brent’s choice.

- October 15, 2026 — Version 4.58. Added explicitly labeled fictional answer/FAQ fixtures, example popularity counts, sample-mode controls, and preview-only commit/push/deploy authorization. Paid AI remains off.

- October 15, 2026 — Version 4.57. Added the isolated internship knowledge assistant text prototype, context and evidence behavior, demo workflow boundaries, public inventory, validation, and phased secure-service plan. Preview only; paid services disabled.

- October 15, 2026 — Version 4.56. Added supplemental destination associations for active trips and published past stories, visibility and deduplication rules, migration 0048, isolated maintenance procedure, and regression coverage. Released to test and production.

- October 15, 2026 — Version 4.55. Documented numbered-video continuation, matching and ambiguity rules, stale-event protection, browser checks, the conditional continuation note, and synchronized script cache versions. Local change pending release.
- October 12, 2026 — Version 4.54. Documented shared mixed-media popup navigation, accessibility, video cleanup, responsive sizing, synchronized asset versions, and browser validation. The technical-guide builder places long guide maps in two balanced columns. Release authorized for test and production.

- October 11, 2026 — Version 4.53. Put daily journal notes before the gallery on public dated trip pages. Local pending release.

- October 9, 2026 — Version 4.52. Documented completed-trip portal links and current availability filtering. Local pending release.

- October 9, 2026 — Version 4.51. Documented public-link Trip ID prefill, enabled-portal lookup and trip-matched session restoration. Release authorized for test and production.

- October 9, 2026 — Version 4.50. Documented ordered story memory selections, gallery rendering and move controls. Local pending release.

- October 9, 2026 — Version 4.49. Added Traveling manual/date-triggered start, public follow-along feeds, separate media visibility, safe destination discovery, cross-links, and shared calendars. Local pending release.

- October 9, 2026 — Version 4.48. Added batched finance acknowledgment summaries, Income status/timestamps, shared preview refresh and automatic-email indicator; tested retained donor associations and provider states. Release authorized for test and production.

- October 8, 2026 — Version 4.47. Documented Mexico-only public partner recognition, official logo provenance, component ownership, and cache changes.

- October 8, 2026 — Version 4.46. Documented the combined authorized release, isolated database backups and inquiry migration, scoped Home layout, cache revision, and donation-association behavior.

- October 8, 2026 — Version 4.45. Added all-contact search and explicit gift association for proposed new donors; expanded reviewed identity checks to prevent changed-email duplicates; documented guarded, audited contact consolidation. Local application changes pending release.

October 7, 2026 — Version 4.44: Added inquiry follow-up, future-interest lists, portal email delivery, phone input, and confirmation-stage billing guidance. Local pending release.

- October 6, 2026 — Version 4.43. Added corporate-house-service-mexico.png to the public preview asset allowlist and corporate pathway card. Generated margin variant inherits the image. Local review only; no deployment, portal or corporate hero change.

- October 6, 2026 — Version 4.42. Documented generated margin variant.

- October 6, 2026 — Version 4.41. Documented preview checkpoint and pathway exploration.

- October 6, 2026 — Version 4.40. Local preview destinations.js reads /api/destinations with no-store. tools/serve_story_preview.py serves localhost:8099 and relays only the fixed production public destinations endpoint, without credentials or writes. Titles, locations, images, summaries and dates_text come from MMT; unpublished destinations are omitted. Errors retain static destination links. A matching Pages GET function is staged at preview/functions/api/destinations.js for a future authorized release; run Pages deploy from preview to discover its functions directory. Public assets exclude function source. No production API/CORS changes or deployment.

- October 6, 2026 — Version 4.39. Preview-only group photo replacement uses assets/ministry-gathering-athens-with-brent.png. Updated preview references, option generator and asset allowlist. Publish the existing public preview snapshot with only image references changed; keep unrelated local prototype work out of this release. Original asset and production/test deployments are unchanged.

- October 6, 2026 — Version 4.38. Adjusted only the desktop hero image object-position and transform-origin in preview/motion.css. Verified both animation endpoints at 1920px and the unchanged 560px hero height. No route or behavior changes.

- October 6, 2026 — Version 4.37. Added migration 0045, managed Portal Access, Board Member, transactional account/contact association, lookup, and access-request handling. Authorized release to test and production.

- October 6, 2026 — Version 4.36. Compact opening overrides in preview/motion.css replace the previous near-viewport-height hero. The desktop headline hides its line break; mobile and tablet retain it. Phone invitation and bottom links use normal flow to prevent overlap. No routes or data changes.

- October 6, 2026 — Version 4.35. Added local full-chapter reader and shared chapter navigation. Local review only.

- October 6, 2026 — Version 4.34. The local preview loads preview/intro.js, an isolated copy of the production welcome controller using shared styles.css. The build allowlist includes intro.js. Preview daily storage is separate; reload replays, direct story/trip links skip autoplay, and hash changes or reduced-motion changes dismiss the intro. Production script.js is not loaded.

- October 6, 2026 — Version 4.33. Local motion.js now replaces decorative story objects with labeled photographic-style figures. Two generated PNG assets are included in the public build allowlist. Story routing and reflections are unchanged; no publication.

October 6, 2026 — Version 4.33: Added related-contact APIs, shared-email protection, current donor revalidation and individual approval. Test-only release including migrations 0042–0044; production unchanged.

- October 6, 2026 — Version 4.32. Updated the local /in-motion/ prototype with production menu markup, accessible mobile menu controls, local Trips navigation, and eight static public destination links. The featured order is England, Mexico City, Athens; five smaller offerings follow. England uses a saved public destination photo. Build allowlist and responsive checks include the new assets. No publication.

October 6, 2026 — Version 4.31: Migration 0043 adds atomic D1 triggers on ledger gift inserts/updates and split allocation inserts/updates/deletes. They use the scoped donation_gifts view to add Donor, remove only Potential Donor, and update changed contacts' timestamps. They cover manual/import/CSM/trip gifts, new donation contacts, and later donor linking. Positive charitable income is required; pending inbox rows, transfers, expenses, and non-gift income do not promote contacts. Existing CSM and split code no longer assigns donor types before the gift is saved. Repeat gifts preserve the original donor timestamp; failed batches roll back category changes. Removing or correcting a gift does not automatically demote prior donors. Apply after 0042 separately in each environment. Local pending authorized release.

October 6, 2026 — Version 4.30: Added `potential_donor` to contact editing, filters, contact imports, and trip imports. Migration 0042 preserves existing relationships and expands the type constraint, then reclassifies only Donor contacts with no lifetime donation_gifts, linked income, matching unlinked income, duplicate-identity gift, or pending CSM gift evidence. It preserves other types and records each change with the original donor timestamp in audit_events. Split allocations and older gifts count. This is a one-time cleanup, not an automatic ongoing rule. Apply independently to each environment; do not copy business records. Local pending authorized release.

October 6, 2026 — Version 4.29: Documented the local motion route, reused story navigation, CSS animation and pause behavior, and validation command.

October 5, 2026 — Version 4.28: Documented the five-direction generator, public routes, native story disclosures, starting-point choices, isolated allowlist, and responsive checks.

October 5, 2026 — Version 4.27: Documented the authorized independent story preview, allowlisted build, fragment navigation, privacy behavior, and deployment checks.

October 5, 2026 — Version 4.26: Added completed one-time gift handoff to a thank-you page with PayPal's captured amount; tested pending/canceled payments, refreshes, and unavailable storage. Local pending release.

October 5, 2026 — Version 4.25: Corrected the missing JSON header on one-time PayPal capture requests and added a regression test. Local correction pending authorized release.

October 2, 2026 — Version 4.24: Added Home current-year and all-time financial totals; local pending release.

- September 30, 2026 - Version 4.23. Documented additive itinerary categories, compatible record mapping, ministry review endpoint, traveler grouping, privacy, and workbook/template behavior. Local pending release.

- September 28, 2026 - Version 4.22. Added People column checklist filters and responsive accessibility guidance (local, pending release).

- September 27, 2026 - Version 4.21. Fixed direct-bank gift approval when CSM has no donor email but HS already has the donor; documented name-only suggestions, exact submitted-identity matching, and safe conflict handling.

- September 26, 2026 - Version 4.20. Implemented the documented Travel category, storage migration, privacy safeguards, workbook round trips, and traveler packet details; local pending release.

September 26, 2026 — Version 4.19: Documented direct-bank CSM donation classification, frozen source delivery, HS inbox review, callback, and migration order; local pending release.

September 26, 2026 — Version 4.18: Documented per-reference Bible Gateway links across study and devotional views and the guarded Day 1 hymn migration; local pending release.

September 24, 2026 — Version 4.17: Documented the local Ministry Home presentation, unchanged APIs, scoped styling, and page-reference verification.

September 24, 2026 - Version 4.16: expense purposes, planned-trip validation, transfer review, and transaction type labels (local pending release).

September 24, 2026 — Version 4.15: Moved the signed-in user guide to isolated private R2 storage because the GitHub repository is public; guide source and generated content are excluded from Git and public Pages assets.

September 24, 2026 — Version 4.14: Added the session-protected, read-only web user guide, shared signed-in footer link, and source-to-Worker generation workflow. Superseded source bundling with the private R2 design in version 4.15.

September 24, 2026 — Version 4.13: Added the separate living MMT user guide, Word builder, and document-library synchronization workflow.

September 24, 2026 — Version 4.12: Added optional automatic and per-gift thank-you emails, the approved signature template, giving@hopesojourns.com routing, and duplicate-send protection.

September 23, 2026 — Version 4.11: Released contact giving history and planning/contact review to both portals (build 2026-09-23.3, commit 7f1e35d). All 190 tests passed. Production was backed up before migrations 0035 and 0036; record counts and foreign keys were verified. Future authorized releases target both environments with isolated data and settings.

| Date | Version | Change |
|---|---|---|
| 2026-11-05 | 5.13 | Released Finish meeting contact-date and meeting-note updates, newer-date protection and contact-date display correction to test and production. |
| 2026-11-04 | 5.12 | Restored phone formatter packaging, added release asset validation and released the guided readings with a refreshed public search catalog. |
| 2026-11-04 | 5.11 | Published both original guided readings under Resources and connected the general handout. |
| September 22, 2026 | 4.8.3 | Automatic photo/video upload optimization, local processing, progress, cancellation, and storage savings. |
| September 22, 2026 | 4.8.2 | Two-column dated photo/video tiles, video uploads and playback, and accessible full-image links. |
| September 22, 2026 | 4.8.1 | Administrator permanent deletion for removed trip memories with confirmation, story protection, and retry handling. |
| September 22, 2026 | 4.8.0 | Trip photo collections, traveler memories, and reviewed destination trip stories; prepared locally. |
| September 22, 2026 | 4.7.0 | Shared, expandable MMT navigation and consistent portal home link. |
| 2026-09-23 | 4.10 correction | Donor search restricted to the selected Email, Name, or Phone number field, with regression coverage for email digits matching unrelated phones. |
| 2026-09-23 | 4.10 | Personally received gifts with HS contact selection, original donor attribution, settlement reconciliation, and reviewed delivery. Local implementation only. |
| 2026-09-22 | 4.9 | Portal planning, reviewed readiness, templates, offline packets, follow-up tasks, staged duplicate interest review, and isolated test hosting with copied business records. |
| 2026-09-22 | 4.6.0 | Added reusable devotional library, topic/Scripture search, trip copies, usage history, and recoverable deletion. Preserved approved public design. |
| 2026-09-21 | 4.5.8 | Added date-grouped native disclosures, stable anchors, and keyboard-accessible day links without exposing drafts. Deployed September 21, 2026. |
| 2026-09-21 | 4.5.7 | Added safe plain-text study rendering and responsive reading styles without changing saved content or publication filtering. Deployed September 21, 2026. |
| 2026-09-20 | 4.5.6 | Corrected dated-trip hero spacing and heading wrapping across phone and wide desktop layouts. |
| 2026-09-19 | 4.5.5 | Added masked current trip password with editor-only reveal, encrypted display copies, and unchanged credential locking and session revocation. Local pending release. |
| 2026-09-19 | 4.5.4 | Added shared inbox completion, reopening, Trash, and restoration with separate audited state. |
| 2026-09-18 | 4.5.3 | Compact contacts, last-name alphabet navigation, and independent spreadsheet scrolling. |
| 2026-09-18 | 4.5.2 | Added direct Last Contacted fields and selected-contact follow-up updates in People and Spreadsheet views. |
| 2026-09-18 | 4.5.1 | Added whole-budget funding previews, estimated/actual/allocated comparisons, and reviewed multi-item cost editing. |
| 2026-09-17 | 4.5.0 | Implemented shared HS/CSM identity, scoped administrator authority, one-use portal switching, preserved financial ownership, and coordinated release checks. Local pending release. |
| 2026-09-17 | 4.4.6 | Added donation allocations, donor reporting, edit and undo history, and shared CSM transfer handling. |
| 2026-09-17 | 4.4.5 | Display each user’s last successful sign-in with local date, time, and time zone in the administrator directory. |
| 2026-09-17 | 4.4.4 | Fix account email request construction in Workers by using manual redirect handling; retain rejection of redirects and add a real-runtime regression test. |
| 2026-09-17 | 4.4.3 | Allow deleted usernames and emails to be reused with fresh access; preserve historical identity and backfill previously deleted users. Local pending release. |
| 2026-09-17 | 4.4.2 | Added a separately activated Resend account-email adapter with failure handling and updated forwarding destination; verified domain with encrypted key required for activation. |
| 2026-09-17 | 4.4.1 | Added confirmed user deletion with access revocation and preserved history; local pending release. |
| 2026-09-17 | 4.4 | Added individual MMT accounts, section permissions, profile and recovery workflows, email delivery requirements, and US phone storage and masks; local implementation pending release. |
| 2026-09-17 | 4.3 | Added managed public destinations, photo and visibility controls, and automatic insertion ordering. |
| 2026-09-17 | 4.2 | Added bookkeeping dashboard, optional trip/ministry relationships, mileage, invoices, reports, and review controls. |
| 2026-09-17 | 4.1 | Added local Ministry Management architecture, trip defaults, item funding, central inbox, document storage, and regression requirements. |
| 2026-09-10 | 4.0 | Added test-only public redesign routes, generation sources, hash navigation, persistent main-site access, local image delivery, regression checks, and deployment scope. |
| 2026-09-07 | 3.6 | Added per-traveler and percentage budget calculations, paying-traveler multiplier, explicit budget completion, compact expandable budget records, contextual financial help, and clarified that invitations are for trip interest rather than traveler portal access. |
| 2026-09-07 | 3.5 | Added People and Ministries as same-workbook creation stages, current-trip workbook export, optimistic update metadata, explicit preview actions, immutable payment handling, and secret-free invitation export. |
| 2026-09-06 | 3.4 | Documented the traveler sign-in identity model, bounded request handling, session-handoff retry, and visible recovery behavior. |
| 2026-09-06 | 3.3 | Documented no-flash cross-workspace navigation, collapsible administration rails, password reveal and credential-lock behavior, clickable dependency-aware setup guidance, the bounded XLSX importer, idempotency migration, and canonical workbook build/distribution flow. |
| 2026-09-06 | 3.2 | Namespaced trip-administration cards separately from public destination cards and added a regression contract preventing the public overlay and grid styles from covering administrator forms. |
| 2026-09-06 | 3.1 | Documented intentional session reuse between trip and main admin workspaces, trip form and summary distinctions, edit actions, prerequisites, optional progress-based guided help, universal dialog backdrop protection, and single-registration form wiring. |
| 2026-09-06 | 3.0 | Added the complete actual-trip platform: opportunity linkage, admin workspaces, intake, shared and private portals, content publishing, extensible budgets and funding, central-ledger synchronization, account/payment/support workflows, annual summaries, message-delivery safeguards, and test-only deployment requirements. |
| 2026-09-03 | 2.9 | Documented conditional email-address and phone-number rendering in complete contact records and extended the disclosure contract test. |
| 2026-09-01 | 2.8 | Separated the contact-name full-record action from the plus/minus summary disclosure control. |
| 2026-09-01 | 2.7 | Added the compact contact-card rendering contract, one-at-a-time disclosure state, accessible name control, and separate full-record action. |
| 2026-09-01 | 2.6 | Required an explicit Admin Portal sign-in submission on every page load while preserving secure browser password autofill and the remembered checkbox preference. |
| 2026-09-01 | 2.5 | Added Admin build-manifest checking, asset cache-busting, no-store API reads, explicit portal reload, and mobile foreground data refresh behavior. |
| 2026-09-01 | 2.4 | Documented the Admin Portal mobile workspace selector, generated-table labeling helper, card transformation, stacked controls, and full-screen dialog behavior. |
| 2026-08-31 | 2.3 | Added browser-side phone-camera receipt resizing and JPEG compression with original-file fallback and visible size-reduction feedback. |
| 2026-08-31 | 2.2 | Added private expense-receipt storage, authenticated receipt APIs, R2/D1 isolation, file validation and lifecycle rules, receipt-count export, and backup/deployment guidance. |
| 2026-08-30 | 2.1 | Added local-calendar date handling, editable and removable spreadsheet-review rows with server revalidation, ledger update/delete APIs, and check-number storage, search, import, and export. |
| 2026-08-30 | 2.0 | Documented the purpose-based Payment inbox label while preserving internal CSM integration identifiers and routes. |
| 2026-08-30 | 1.9 | Added the unified ledger schema and APIs, safe spreadsheet preview/import/export, CSM transaction integration, bulk contact activity updates, and authenticated Word giving-statement and template-merge generation. |
| 2026-08-30 | 1.8 | Added the 50-character last-contacted note data field, three-layer validation, import preservation, detail display, CSV export behavior, and alphabetical Contact type search options. |
| 2026-08-30 | 1.7 | Documented automatic privacy-enhanced YouTube embeds and JSON-controlled video placement in resource cards. |
| 2026-08-29 | 1.6 | Documented grouped resource actions, collection filtering, and full-width featured collection cards. |
| 2026-08-24 | 1.5 | Documented the CSM giving dashboard, approve-all queue processing, final donor rematch, and People donor shortcut. |
| 2026-08-23 | 1.4 | Added the production launch architecture, environment guard, isolated Workers and D1 databases, and deployment order. |
| 2026-08-23 | 1.3 | Added inclusive form and portal wording, the internship ZIP workflow, and safer Word list pagination. |
| 2026-08-23 | 1.2 | Added Word editions and their build, visual-review, and synchronization workflow. |
| 2026-08-23 | 1.1 | Added conflict-safe document synchronization and the daily 2:30 a.m. task. |
| 2026-08-23 | 1.0 | Established the guide from the current site, portal, Workers, and validation rules. |


### Public design restoration — September 21, 2026

Restored the production homepage, navigation, and stylesheet to approved design c617a30 (archived deployment bcdaf6ac), including “Travel farther. Serve closer.” The experimental stylesheet is no longer global; admin, finance, trip portal, and devotional behavior remains intact. Experimental routes and assets remain unlinked. Do not run tools/build_front_door.py for production; it replaces the approved homepage.


### Traveler portal trip selection — September 21, 2026

Portal restoration requires trip-matched sessions. Admin links include trip and login IDs; mismatches show login. Sign-in verifies the trip and updates the URL. Tests cover session matches and mismatches, custom IDs, and direct visits.
## Shared grant subledger (local preview; not released)
The Grants tab is delivered by admin/ministry-finances/finances.js and the consolidated /api/interest/admin/ministry-finances/grants routes. Migration 0082 adds grant metadata and gross-credit associations; it seeds no data. Existing finance portal-and-ministry scope, origin, CSRF and session checks apply. A tracked grant may never itself post income. Explicit receipt recording batches one ledger row, one grant credit, and audit history. Explicit linking changes no ledger amounts. The original reference and entry key are unique; transfer rows are rejected. Do not use a payout as an installment, and confirm any conditional grant accounting with the ministry's finance owner.

Before authorized deployment: rebase onto the currently deployed consolidated revision, regenerate and render both technical Word guides and the private MMT user guide, refresh the user guide page references, sync the guides, verify color palette, Worker types, full tests and both dry runs. Verify existing live Worker and Pages destinations. Back up/inspect schema and apply 0082 separately on isolated test and production databases; never copy data across. Release the same code to test and production only after explicit approval and successful isolated test release. Never commit the private guide or draft grant details.
