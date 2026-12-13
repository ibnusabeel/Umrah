# Content review checklist — Umrah Buddy

**Status: T-013 read-through complete 2026-10-19 by aos-po — CLOSED. 57 of 58 rows `reviewed`, 1 `deferred (D-010)`, 0 `needs-correction`, 0 `unverifiable`. B-011 (step-3) re-read and cleared 2026-10-19. This closes the T-013 content gate only; it is not an approval of the app as a whole (visual design, a11y, offline, counter and tests remain CTO/QA/CEO gates). Recorded recitation is deferred by D-010 — no audio ships in v1; cleared audio is BACKLOG #25.**

Ship-blocking gate: PO performs the read-through (`T-013` / TASKS `T-020`) and marks each row `reviewed` with a name and date. Until then all religious content is **DRAFT**. The automated suite (`tests/content-integrity.test.ts`) checks structure and referential integrity only — it is not an accuracy review.

Reviewer instructions:
- Du'a rows: verify Arabic (harakat + wording), Latin transliteration, Thai meaning, and that one row = one recited passage.
- Step rows: verify title, summary, badge, and the recite list against at least two accepted Umrah walkthroughs.
- Prohibition/Q&A rows: verify the soft "โดยทั่วไป…" framing and that no answer reads as a personal ruling.
- Record any change as a one-line note; if a fixed mapping changes (SPEC C-1/ DATA-MODEL §3.1), the `STEP_PLAN` constant and this file change together.

**Review result — 2026-10-19 (aos-po).** Full per-record reasons and source references are in `REVIEWS/po-content-review.md`. Sources: Qur'an 2:125, 2:127, 2:158, 2:201, 43:13–14; Sahih al-Bukhari 1549; Sahih Muslim 713, 1184, 1342; two accepted Umrah walkthroughs (Abu Muneer Ismail Davids, *The Ultimate Guide to Umrah*; Saudi Ministry of Hajj & Umrah official guide), with *Fiqh us-Sunnah* as a supporting fiqh reference; general fatwa guidance for Q&A. Counts: 58 rows — 57 `reviewed`, 1 `deferred (D-010)`, 0 `needs-correction`, 0 `unverifiable`. Core T-013 scope (51 rows: 8 steps + 10 du'as + 5 places + 9 prohibitions + 12 Q&A + 7 terms): 51 reviewed. Checklist-adjacent rows (7: 4 conditions + 2 lessons + 1 audio): 6 reviewed, 1 deferred by D-010. B-011 (step-3) was corrected and re-read on 2026-10-19; see the addendum in `REVIEWS/po-content-review.md`.

## Steps (8)

| ID | Item (TH) | Verify | Reviewer | Status | Note |
|---|---|---|---|---|---|
| step-1 | เตรียมตัวก่อนเดินทาง | badge `sunnah`; recite `dua-travel`; summary wording | aos-po | reviewed | Title/summary/badge match SPEC C-1; "prepare" is a product teaching step, not a classical rite; travel du'a link correct. |
| step-2 | อิห์รอม + เนียต | badge `mandatory`; recite `dua-talbiyah`; niyyah wording | aos-po | reviewed | Ihram + niyyah mandatory; intention-in-the-heart wording correct; talbiyah access correct. |
| step-3 | ตัลบิยะห์ | badge `sunnah`; recite `dua-talbiyah` | aos-po | reviewed | B-011 re-read 2026-10-19: summary now ends the talbiyah at the start of tawaf ("จนถึงจุดเริ่มฏอวาฟ (หรือเมื่อเห็นกะอบะฮ์) แล้วจึงหยุด"), not the Haram boundary; badge `sunnah` and `dua-talbiyah` unchanged. Correct. |
| step-4 | เข้ามัสยิด (Masjid al-Haram) | badge `sunnah`; recite `dua-enter-masjid` | aos-po | reviewed | Right-foot entry + Muslim 713 du'a; badge correct. |
| step-5 | ฏอวาฟ 7 รอบ | badge `mandatory`; 3 recite refs; `rulesLink=true` only here | aos-po | reviewed | 7 rounds, start/end at Black Stone, 3 recite refs, rulesLink only here; mandatory correct. |
| step-6 | ละหมาด 2 ร็อกอะฮ์ | badge `sunnah`; "โดยทั่วไปถือเป็น…" wording; recite `dua-maqam` | aos-po | reviewed | Two raka'at near Maqam; K-003 softening present ("โดยทั่วไปถือเป็นสุนัต และบางทัศนะถือเป็นวาญิบ"); `dua-maqam` is the checklist mapping. |
| step-7 | สะแอ 7 เที่ยว | badge `mandatory`; recite `dua-safa`, `dua-sai` | aos-po | reviewed | Sa'i 7 trips, Safa → Marwa, both recite refs; mandatory correct. |
| step-8 | ตัดผม / ตัดเล็บ (تحلل) | badge `mandatory`; recite `dua-after-umrah` | aos-po | reviewed | Trim to exit ihram; after-umrah du'a; mandatory correct. |

## Du'as (10)

| ID | Item (TH) | Verify | Reviewer | Status | Note |
|---|---|---|---|---|---|
| dua-talbiyah | ตัลบิยะห์ (คำตอบรับ) | Arabic + transliteration + Thai meaning; Bukhari 1549 / Muslim 1184 wording | aos-po | reviewed | Standard talbiyah; harakat, transliteration and Thai meaning correct; single passage. |
| dua-black-stone | ดุอาที่หินดำ | takbir wording at the start of tawaf | aos-po | reviewed | "Bismillah Allahu Akbar" correct at tawaf start; single passage. |
| dua-between-corners | ดุอาระหว่างมุมยะมานีกับหินดำ | Qur'an 2:201 wording and placement | aos-po | reviewed | 2:201 wording and placement between Yemeni corner and Black Stone correct. |
| dua-maqam | ดุอาที่มะกอมอิบรอฮีม | Qur'an 2:125 wording and placement | aos-po | reviewed | 2:125 fragment; wording and Maqam placement correct. |
| dua-safa | ดุอาเมื่อขึ้นเศาะฟา | Qur'an 2:158 opening + takbir per practice | aos-po | reviewed | 2:158 opening + takbir; correct at Safa. |
| dua-sai | ดุอาขณะสะแอ | reported wording; sunnah framing | aos-po | reviewed | Reported sa'i wording verified; sourceRef correctly frames it as reported/sunnah, not a strong hadith. |
| dua-zamzam | ดุอาดื่มน้ำซัมซัม | reported wording | aos-po | reviewed | Reported zamzam wording verified; sourceRef says "reported", no strong-authenticity claim. |
| dua-enter-masjid | ดุอาเข้าสุเหร่า / มัสยิด | Muslim 713 wording | aos-po | reviewed | Muslim 713 entry wording correct; exit du'a correctly not merged. |
| dua-travel | ดุอาเดินทาง (อัสซะฟัร) | Qur'an 43:13–14 wording | aos-po | reviewed | 43:13–14 wording correct; Qur'anic core of as-safar, one passage (full additions not required). |
| dua-after-umrah | ดุอาหลังทำอุมเราะห์เสร็จ | Qur'an 2:127 wording; completion framing | aos-po | reviewed | 2:127 wording correct; appropriate completion framing. |

## Places (5)

| ID | Item (TH) | Verify | Reviewer | Status | Note |
|---|---|---|---|---|---|
| place-black-stone | หินดำ | do-here list; no-touch-under-crowd guidance | aos-po | reviewed | Start-of-tawaf + no-touch-under-crowd guidance correct; `duaRef: dua-black-stone` correct. |
| place-maqam | มะกอมอิบรอฮีม | do-here list; prayer guidance | aos-po | reviewed | Prayer near Maqam + crowded fallback correct; `duaRef: dua-maqam` correct. |
| place-safa | เศาะฟา | sa'i start framing | aos-po | reviewed | Sa'i start framing correct; `duaRef: dua-safa` correct. |
| place-marwa | มัรวะฮ์ | sa'i end framing; `dua-sai` mapping | aos-po | reviewed | Sa'i end framing correct; `duaRef: dua-sai` correct; trip-counting note matches US-3. |
| place-rawdah | เราฎอฮ์ | no du'a record; `cat-crowd` link; no play control | aos-po | reviewed | No du'a; guidance + `noDuaQaRef: cat-crowd`; no play control (US-7 AC). |

## Conditions — section A (4)

| ID | Item (TH) | Verify | Reviewer | Status | Note |
|---|---|---|---|---|---|
| cond-ihram | อยู่ในสภาพอิห์รอม | general framing | aos-po | reviewed | Ihram/intention before tawaf; soft "โดยทั่วไป" framing. |
| cond-purity | ความบริสุทธิ์ (ฏะฮารอฮ์) | menstrual-case pointer to a scholar | aos-po | reviewed | Taharah framing correct; menstruation case points to a scholar, respectfully. |
| cond-intention | เนียต (ความตั้งใจ) | intention-in-heart wording | aos-po | reviewed | Intention in the heart; no verbal requirement; correct. |
| cond-rite | อยู่ในสถานที่ประกอบพิธี | place-of-rite wording | aos-po | reviewed | Tawaf within the Kaaba area; sa'i between Safa and Marwa; correct. |

## Prohibitions — section B (exactly 9)

| ID | Item (TH) | Verify | Reviewer | Status | Note |
|---|---|---|---|---|---|
| proh-hair | ตัดหรือโกนผม | grouping; compensation pointer | aos-po | reviewed | Hair/beard prohibition; soft; `qa-ihram-hair` correct. |
| proh-nails | ตัดเล็บ | grouping with hair | aos-po | reviewed | Grouped with hair ("เช่นเดียวกับการตัดผม"), same Q; correct. |
| proh-perfume | ใช้น้ำหอม | scope (perfume/scented products) | aos-po | reviewed | Perfume/scented products scope; `qa-ihram-perfume` correct. |
| proh-clothing-men | สวมเสื้อผ้าที่ตัดเย็บ (ผู้ชาย) | men's stitched-clothing wording | aos-po | reviewed | Men's stitched clothing; `cat-ihram` (no specific Q exists); correct. |
| proh-cover | ปกปิดศีรษะ / ปิดหน้าหรือสวมถุงมือ | men/women distinction and school differences | aos-po | reviewed | Men's head vs women's face/gloves; school differences acknowledged; `cat-ihram` defensible; future deep link to `qa-women-face-cover` optional. |
| proh-hunting | ล่าสัตว์บก | game-animal scope | aos-po | reviewed | Game-animal scope; compensation category per DATA-MODEL default; correct. |
| proh-marriage | ทำสัญญาแต่งงาน | marriage-contract wording | aos-po | reviewed | Marriage contract/proxy wording; `qa-ihram-marriage` correct. |
| proh-intimacy | การสัมผัสทางเพศระหว่างสามีภรรยา | respectful wording; consequence pointer | aos-po | reviewed | Respectful wording; compensation category correct; generic fidyah Q defers to a scholar (dedicated answer optional). |
| proh-plants | ตัดหรือถอนพืชในเขตหะร็อม | sacred-area scope and exceptions | aos-po | reviewed | Naturally growing plants + necessity exception; `cat-ihram` (no specific Q). |

## Q&A (4 categories, ≥3 questions each)

Disclaimer reachability verified in DESIGN S-7/S-15 (`DESIGN.md:510,565-567,1410`): Q&A shows an inline disclaimer chip under the app bar opening the full sheet; Conditions S-14 shows an inline block; More/Settings also reach S-15. This is a content-requirement check, not an approval of the UI implementation.

| ID | Category | Item (TH) | Verify | Reviewer | Status | Note |
|---|---|---|---|---|---|---|
| qa-women-menstruation | cat-women | ขณะมีประจำเดือนสามารถทำอุมเราะห์ได้หรือไม่ | inclusive, respectful wording | aos-po | reviewed | Delay tawaf until purity correct; respectful; scholar pointer present; sa'i sentence is vague on sequence (future clarification, not a correction). |
| qa-women-ihram-clothing | cat-women | ผู้หญิงควรสวมอะไรขณะครองอิห์รอม | clothing guidance | aos-po | reviewed | Modest clothing, no fixed form like men's; avoid scent; correct. |
| qa-women-face-cover | cat-women | ผู้หญิงปิดหน้าหรือสวมถุงมือ… | school differences acknowledged | aos-po | reviewed | School differences acknowledged; no personal ruling; respectful. |
| qa-crowd-push | cat-crowd | ถูกเบียดในฝูงชน… | safety framing | aos-po | reviewed | Safety framing; practical; correct. |
| qa-crowd-touch | cat-crowd | แตะโดนผู้อื่นโดยไม่ตั้งใจ… | validity framing | aos-po | reviewed | Unintentional crowd contact does not invalidate tawaf; correct in context. |
| qa-crowd-lost | cat-crowd | หลงกลุ่มในมัสยิดอัลหะรอม… | practical guidance | aos-po | reviewed | Practical lost-group guidance; correct. |
| qa-ihram-perfume | cat-ihram | ใช้น้ำหอมโดยไม่ตั้งใจ… | compensation link target | aos-po | reviewed | Soft; link to `qa-comp-perfume`; correct. |
| qa-ihram-hair | cat-ihram | ตัดผมหรือตัดเล็บขณะครองอิห์รอม… | compensation link target | aos-po | reviewed | Hair/nails prohibition; link to `qa-comp-hair`; correct. |
| qa-ihram-marriage | cat-ihram | ทำสัญญาแต่งงานขณะครองอิห์รอม… | ruling framing | aos-po | reviewed | Marriage-contract prohibition; scholar pointer; correct. |
| qa-comp-fidyah | cat-compensation | ฟิดยะห์คืออะไรและเมื่อใดจำเป็น | forms of fidyah | aos-po | reviewed | Fidyah forms and conditions; general and correct. |
| qa-comp-hair | cat-compensation | ตัดผมขณะครองอิห์รอมต้องชดเชยอย่างไร | options and conditions | aos-po | reviewed | Compensation options depend on amount/type; correct general guidance. |
| qa-comp-perfume | cat-compensation | ใช้น้ำหอมขณะครองอิห์รอมต้องชดเชยอย่างไร | options and conditions | aos-po | reviewed | Perfume compensation depends on school/case; correct general guidance. |

## Lessons + quizzes (22 lessons, 3 questions each)

| ID | Item (TH) | Verify | Reviewer | Status | Note |
|---|---|---|---|---|---|
| lesson-ihram | อิห์รอมคืออะไร | body prose; 3 questions + explanations | aos-po | reviewed | Body correct/soft; 3 Qs with explanations; answers correct (intention in the heart; perfume prohibited; consult a scholar). |
| lesson-tawaf | ฏอวาฟอย่างเข้าใจ | body prose; 3 questions + explanations | aos-po | reviewed | Body correct (7 rounds; Black Stone start/end; two raka'at near Maqam); 3 Qs with explanations; answers correct. |
| lesson-heart-before-feet | หัวใจก่อนเท้า | inward tone; no ruling language; 3 Qs | aos-po | pending | Contemplative: intention precedes motion; explicitly non-legal. |
| lesson-niyyah-witness | เนียต คือการมีพยานภายใน | inward tone; no ruling language; 3 Qs | aos-po | pending | Niyyah as inner witness; no fiqh claim. |
| lesson-stop-not-end | การหยุด ที่ไม่ใช่การสิ้นสุด | inward tone; no ruling language; 3 Qs | aos-po | pending | Pausing as practice, not an endpoint. |
| lesson-clothes-of-simplicity | ผ้าขาวสองผืนกับความเท่ากัน | inward tone; gender-respectful; 3 Qs | aos-po | pending | Discerns simplicity from uniformity; no clothing rulings. |
| lesson-haram-gentleness | ความอ่อนโยนต่อผู้ที่มองไม่เห็น | inward tone; inclusive wording; 3 Qs | aos-po | pending | Gentle dealings with unseen others in the crowd. |
| lesson-forgiveness-not-permission | การขออภัย ที่ไม่ใช่การให้อนุญาตตัวเอง | careful framing; no permissiveness; 3 Qs | aos-po | pending | Distinguishes seeking forgiveness from licensing oneself. |
| lesson-return-dua-heart | เมื่อทุกคำเป็นของหัวใจ | dua framing; no fixed formulas asserted; 3 Qs | aos-po | pending | Dua as heart's speech; does not mandate wording. |
| lesson-crowd-silence | ความเงียบภายในฝูงชน | inward tone; practical; 3 Qs | aos-po | pending | Inner stillness amid crowds. |
| lesson-after-the-deeds | หลังการงาน ไม่ใช่ปลายทาง | inward tone; no ranking of deeds; 3 Qs | aos-po | pending | After-the-act reflection, not a finish line. |
| lesson-leave-a-mark | ฝากไว้เพียงรอยเท้า ไม่ใช่ร่องรอยของตัวตน | inward tone; no ego praise; 3 Qs | aos-po | pending | Leaving only footprints; humbled anonymity. |
| lesson-first-sight | แรกเห็นกะอ์บะฮ์ | expectation framing; no ruling language; 3 Qs | aos-po | pending | First sight of the Kaaba; sight not a condition; no mandatory wording. |
| lesson-talbiyah | เสียงที่ตอบรับ | meaning framing; no ruling language; 3 Qs | aos-po | pending | Talbiyah as response; timing stated as general; no scholarly ruling asserted. |
| lesson-sai | เจ็ดเที่ยวที่ไม่ใช่การวิ่ง | non-legal tone; crowd safety; 3 Qs | aos-po | pending | Sa'i as effort; count and start/end explained; no fiqh detail beyond the common description. |
| lesson-zamzam | น้ำที่ไม่มีวันเหือด | no healthcare claim; cautious wording; 3 Qs | aos-po | pending | Zamzam as provision, not remedy; explicitly directs to medical care. |
| lesson-halal-provision | เสบียงที่สะอาด | Qur'anic wording; no ruling language; 3 Qs | aos-po | pending | Taqwa as best provision; fair dealing; no halal certification claim. |
| lesson-body-trust | ร่างกายคือของฝากที่ต้องดูแล | no medical ruling; consult framing; 3 Qs | aos-po | pending | Body as trust; rest and hydration; allowances deferred to someone learned. |
| lesson-waiting | การรอที่ไม่เสียเปล่า | inward tone; practical; 3 Qs | aos-po | pending | Waiting as part of the journey; no promise of reward for waiting. |
| lesson-anger-heat | ความโกรธในที่ที่คนแน่น | hadith meaning only; no legal claim; 3 Qs | aos-po | pending | Anger restraint; hadith quoted by meaning; practical de-escalation only. |
| lesson-parents-dua | ดุอาอ์ที่พาพ่อแม่ไปด้วย | Qur'anic du'a; no ruling on behalf; 3 Qs | aos-po | pending | Parents in du'a; charity on their behalf kept general. |
| lesson-phone-presence | มือถือในที่ศักดิ์สิทธิ์ | no absolute prohibition; etiquette framing; 3 Qs | aos-po | pending | Phone etiquette; no blanket ban asserted; safety and non-disturbance first. |


## Janazah guide (S-25: 6 steps, 6 requested announcement phrases, 3 notes)

| ID | Item (TH) | Verify | Reviewer | Status | Note |
|---|---|---|---|---|---|
| jnz-stand | ก่อนตักบีรแรก: การยืนและแถว | body placed in front toward qiblah; rows; standing alone fulfils the obligation | aos-po | pending | Row layout + one-person sufficiency; framed as explanation, not a ruling. |
| jnz-takbir-1 | ตักบีรที่ 1 — เปิดการละหมาดและอ่านฟาติฮะห์ | takbirat al-ihram; Fatihah as an essential per the Shafi'i school | aos-po | pending | School named explicitly; an added surah is described as optional, not required. |
| jnz-takbir-2 | ตักบีรที่ 2 — เศาะละวาต | hands not raised for takbirs 2–4 (Shafi'i); salawat wording | aos-po | pending | Short form + Ibrahimiyyah both given; no other recitation inserted. |
| jnz-takbir-3 | ตักบีรที่ 3 — ดุอาอ์ให้ผู้ล่วงลับ | gendered pronoun hu/ha; wording when the deceased is a child | aos-po | pending | Explains hu/ha before the example; child case kept general; unknown-deceased fallback included. |
| jnz-takbir-4 | ตักบีรที่ 4 — ดุอาอ์ปิดท้าย | dua wording and its meaning | aos-po | pending | Meaning glossed; plain-language dua permitted explicitly. |
| jnz-salam | สลามครั้งเดียว — จบการละหมาด | one salam (Shafi'i) vs two (Hanafi); nothing added after it | aos-po | pending | Both schools named; says no extra dhikr/supplication belongs to the prayer. |
| announcements (6) | คำประกาศกรณีผู้เสียชีวิตชาย/หญิง/เด็ก และหลายคน | Arabic wording, Thai pronunciation and meaning match the requested cases | aos-po | pending | Three single-deceased cases marked uncommon; multiple-deceased combinations distinguished. |
| notes (3) | ต่างมัซฮับ / ฆอยบ์ / ไม่ใช่คำตัดสิน | school differences; ghaib described without asserting a rule; non-ruling caveat | aos-po | pending | Ghaib explained; disclaimer also rendered on the screen itself. |


## Terms (7 tooltip definitions)

| ID | Item (TH) | Verify | Reviewer | Status | Note |
|---|---|---|---|---|---|
| term-tawaf | ฏอวาฟ | definition | aos-po | reviewed | 7 circuits, start/end at Black Stone; correct. |
| term-sai | สะแอ | definition | aos-po | reviewed | Safa → Marwa, 7 trips; correct. |
| term-ihram | อิห์รอม | definition | aos-po | reviewed | Definition exists and is accurate but somewhat circular ("สภาวะการครองอิห์รอม"); future rewording recommended, not a correction. |
| term-talbiyah | ตัลบิยะห์ | definition + transliteration | aos-po | reviewed | Definition + transliteration correct. |
| term-yamani | ยะมานี | definition | aos-po | reviewed | Yemeni corner before the Black Stone; correct. |
| term-rukn | รุกน์ | definition | aos-po | reviewed | Essential element of worship; correct. |
| term-fidyah | ฟิดยะห์ | definition | aos-po | reviewed | Compensation forms and conditions; correct. |

## Audio

| Item | Verify | Reviewer | Status | Note |
|---|---|---|---|---|
| `data/audio-manifest.json` (empty) | **Deferred by D-010 (Option 3): recorded recitation does not ship in v1.** No clips are bundled; every du'a ships `audioRef: null`. Cleared audio is a v1.1 BACKLOG #25 commitment (CTO owner; v1.1-planning trigger). | aos-po | deferred (not reviewed as shipped) | **Not reviewed as shipped, not silently dropped.** Empty manifest + all `audioRef: null` confirmed; there is no recitation content to review. D-010 (`REVIEWS/ceo-3.md`) records the omission and v1.1 commitment. B-006 closes as "deferred by D-010", not "fixed". |
