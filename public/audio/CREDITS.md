# Audio credits — Umrah Buddy

**No recorded recitation ships in v1 (D-010, Option 3).** `public/audio/` contains no media file,
`data/audio-manifest.json` has `items: []`, and every du'a record has `audioRef: null`. Every audio
surface shows the permanent-gap message from SPEC §C-5 — never the transient unavailable copy.
Cleared audio is a v1.1 commitment (BACKLOG #25, CTO owner, v1.1-planning trigger).

## Licence rule (applies when a clip is cleared for v1.1)
A clip is accepted only if it is **public domain** or a permissive licence that allows redistribution
inside an offline bundle (CC0, CC-BY with attribution, PD). Each file gets one clip row below; a file
with no row here fails the content-integrity review. Reciter / source / licence must be recorded, and
the 320 KB-per-clip budget is enforced by `scripts/audit-build.mjs` (T-041):

| File | Du'a id | Reciter / source | Licence | Duration | Size |
|---|---|---|---|---|---|
| _(none — no clip is cleared or bundled in v1; see "Not sourced" below)_ | | | | | |

## Budget (ARCH K-002)
≤320 KB per clip (≤40 s, 64 kbps mono). Total audio ≤3.2 MB. Anything over is re-encoded, not accepted.
A record with no cleared clip keeps `audioRef: null` and renders the C-30 permanent-gap message
(`SPEC.md` §C-5); no play control renders.

## Not sourced (D-010 — all 30 records)

Evidence: `.company/work/umrah-buddy/REVIEWS/audio-census.md`. The census is a bounded research pass,
not a clearance. Five rows below have a census-level candidate; none is cleared, and D-010 accepts no
partial set. No clip row is invented and no unlicensed/synthetic/TTS/stitched audio is used.

The census covered the 10 records that existed when D-010 was ruled. T-037 expanded the library to 28
records and `dua-niyyah` followed later; the 19 added records were never searched, so each row states
that plainly instead of claiming a search that did not happen. They still ship with `audioRef: null` and the same C-30
permanent-gap message, and extending the census to them is a v1.1 task (BACKLOG #25).

| Du'a id | Sources searched | Reason no clip ships in v1 |
|---|---|---|
| `dua-sayyid-al-istighfar` | _(none yet)_ | Not searched: added in T-037 after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-istighfar-short` | _(none yet)_ | Not searched: added in T-037 after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-rabbana-ghfir` | _(none yet)_ | Not searched: added in T-037 after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-tawbah-deep` | _(none yet)_ | Not searched: added in T-037 after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-ghafir-liwalidayya` | _(none yet)_ | Not searched: added in T-037 after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-thabbit-qalbi` | _(none yet)_ | Not searched: added in T-037 after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-anxiety-sorrow` | _(none yet)_ | Not searched: added in T-037 after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-hidayat-qalb` | _(none yet)_ | Not searched: added in T-037 after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-nur-qalb` | _(none yet)_ | Not searched: added in T-037 after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-love-allah` | _(none yet)_ | Not searched: added in T-037 after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-mustajab-laylatul-qadr` | _(none yet)_ | Not searched: added in T-037 after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-mustajab-safar` | _(none yet)_ | Not searched: added in T-037 after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-mustajab-after-adhan` | _(none yet)_ | Not searched: added in T-037 after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-mustajab-masjid` | _(none yet)_ | Not searched: added in T-037 after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-mustajab-zamzam` | _(none yet)_ | Not searched: added in T-037 after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-mustajab-tawaf` | _(none yet)_ | Not searched: added in T-037 after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-ramadan-iftar` | _(none yet)_ | Not searched: added in T-037 after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-heart-istikharah` | _(none yet)_ | Not searched: added in T-037 after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-talbiyah` | Freesound (12 queries; "Labbaika" by syenasweta, id 686834), archive.org licence-tagged search, Openverse audio (22 queries), Wikimedia Commons | Candidate only (CC-BY 4.0). The page is tagged "Tension" and has no description, so PO must confirm the complete talbiyah wording and no music/commentary; not cleared. |
| `dua-black-stone` | Wikimedia Commons, Openverse, Freesound, archive.org | No recording of "Bismillahi wallahu akbar" under a permitted licence. The CC0 "Bismillah-ir-rahman-ir-rahim" hit is a different wording; the CC0 "Praying at the Black Stone of Mecca" is crowd ambience, not the du'a. |
| `dua-between-corners` | Wikimedia Commons ("Chapter 2, Al-Baqarah (Murattal)", CC0), archive.org, Openverse, Freesound | Candidate only. The file page names Atcovi as author while the category credits Aaqib Azeez (chain-of-title inconsistency) and a contiguous 2:201 segment must be cut; not cleared. |
| `dua-maqam` | Wikimedia Commons ("Chapter 2, Al-Baqarah (Murattal)", CC0), archive.org, Openverse, Freesound | Candidate only. The shipped text is the second clause of 2:125, so a sub-verse cut is required, and the same author/category chain-of-title caveat applies; not cleared. |
| `dua-safa` | Wikimedia Commons (2:158 only), archive.org, Openverse, Freesound | The shipped text appends "Allahu akbar", which is not part of 2:158; no permitted source recites the combined formula and stitching is prohibited (D-009 condition 3). |
| `dua-sai` | archive.org ("rabbighfir" returned 0), Openverse, Freesound, Wikimedia Commons | No recording of "Rabbighfir warham innaka antal-a'azzul akram" under a permitted licence. |
| `dua-zamzam` | archive.org ("zamzam dua" returned 2 uncleared items), Openverse, Freesound, Wikimedia Commons | No recording of the shipped zamzam du'a under a permitted licence; searches returned unrelated music, radio and ambience. This is the BRIEF must-have-4 gap. |
| `dua-enter-masjid` | archive.org ("Invocation for entering the mosque", PD Mark 1.0), Wikimedia Commons, Openverse, Freesound | The only candidate has no named reciter (uploader is an email address) and rests on a third-party Public Domain Mark, failing affirmative provenance and the CREDITS reciter requirement. |
| `dua-travel` | archive.org ("SYAIKH ALI BASHFAR 043", uploader PD dedication), Wikimedia Commons (Chapter 43 is CC BY-SA, outside the gate), Openverse, Freesound | Candidate only. The PD dedication is made by the uploading masjid, not by a grant from Sheikh Ali Bashfar; chain of title is not independently evidenced. |
| `dua-after-umrah` | Wikimedia Commons ("Chapter 2, Al-Baqarah (Murattal)", CC0), archive.org, Openverse, Freesound | Candidate only. The shipped text is the second clause of 2:127, so a sub-verse cut is required, and the same author/category chain-of-title caveat applies; not cleared. |
| `dua-niyyah` | _(none yet)_ | Not searched: added after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |
| `dua-visit-grave` | _(none yet)_ | Not searched: added after the D-010 census closed. Ships with `audioRef: null`; census extension tracked in BACKLOG #25. |

## Licensing note
- The recitation text itself is Qur'an / traditional du'a and not copyrightable; the **recording** is.
- Attribution text for CC-BY clips must appear in Settings (`/more`) or this file is linked from the app.
- Until a clip is cleared, leave `audioRef: null` in `data/duas.json`; do not ship an unlabelled file.
