# Decisions log

Calls made while running the "no placeholders + guided tour" job on Dec 13, 2026, without stopping to ask the author. Each entry says what was decided and why. The author can reverse any of them.

## Setup

1. **PR #1 was already merged on GitHub.** `main` already held `educator-walkthrough`, so no merge was needed. The four agent worktrees, their branches and `educator-walkthrough-backup` were removed after checking that none held uncommitted work or commits missing from `main`.
2. **`.claude/` added to `.gitignore`.** It only holds local agent worktrees.

## Data rule

3. **The new three-kind rule (verified, proxy, estimate) is written into `CLAUDE.md` hard rules** and into the conventions lines that described the old "Placeholder data" badge. The shared agent brief lives outside the repo, so its copy was updated in place and not committed.
4. **Estimate record shape.** An estimate keeps the normal record shape and adds `estimate` (one plain sentence with the method and assumption), `estimate_inputs` (each published input with `label`, `value`, `source`, `url` and `year`) and `verified: false`. The name `estimate_inputs` avoids a clash with the existing stage-level `inputs` list in `data/pipeline.json`.
5. **Estimates and proxies are never compared with the baseline.** Their rows show the value and a sentence saying why no gap is drawn, as proxies already did.

## Before the classroom, rollback, readings and About

6. **2015 Google and Gallup figure shown as "About 1 in 4".** The report says three in four principals do not offer CS with programming, so the site shows the complement, 25%, and says so in notes. The survey of 9,693 principals is not representative, which the notes also say.
7. **2025 Code.org figure is 60% of public high schools offering foundational CS**, from the report PDF (the old advocacy URL now redirects). The chart says the 2015 and 2025 numbers are two different measures, not growth over time.
8. **SB 1 compliance outcome.** Filled from WOSU (24 identity centers and DEI offices closed) and WYSO (Cincinnati, Ohio State and Miami self-reported full compliance). No state summary or count of filed reports was found, and the outcome text says so. The follow-up bill HB 698 sits in committee.
9. **Pugach Chapter 7 card.** A short paraphrase replaces the placeholder. It is based only on the chapter's section headings in Wiley's published table of contents, not the chapter text, and the entry carries `paraphrase_by: "Claude, to be replaced by the author"`. The author should swap in their own sentence.
10. **ColorStack tiles.** The chapter's own site states "250+ Registered Members" and "10+ Industry Partners", so those two tiles show those numbers with that source. No public page states the e-board size or events held, so those two tiles are hidden (`hidden: true`) until the author supplies them. The "corporate sponsors" tile is relabeled "industry partners" to match the chapter site's wording.

## Guided tour

11. **The tour is a native `<dialog>` opened with `showModal()`**, styled as a full-page takeover. The browser makes the page behind inert and handles Escape, which is sturdier than a hand-built focus trap. Escape counts as Skip.
12. **Screens are built at build time inside `<template>`**, so without JS nothing shows and no hidden headings or duplicate ids enter the page.
13. **Eleven screens, not ten.** The closing "the site is open to explore" screen was asked for on its own, so it is screen 11.
14. **The tour starts only on the home page with no hash, or with `#tour` / `?tour`.** A deep link such as `index.html#pipeline` goes straight to that section. Following any link out of the tour counts as skipping it.
15. **Rollback screen shows one event per arena**, the earliest with a supporters' quote, picked by rule so it follows edits to `rollback.json`.
16. **"Take the tour again" sits in the footer**, because the nav is full. It is hidden until JS runs.
17. **Stage pages link to their walkthrough step** ("Follow this stage in the guided path"), since the walkthrough is the role-based detail behind the tour.

## Stage 6 and the workforce page

18. **Stage 6 now uses NSF 25-322 Table 2-1 (2023)**, so Pacific Islander (0.04%) and multiracial (2.67%) have figures. Shares divide each count by the published total of 4,573,000. The population label now says "younger than 76", which is what the survey covers. The workforce page chart moved to the same table, so the two match.
19. **Stage 6 income is an estimate, not a proxy.** NSF has no family-income or usable first-generation figure for computing workers. The estimate uses the Pell share of computing majors in the CRA Taulbee Survey 2024 (27,591 of 109,290, 25.25%) and assumes workers grew up low-income at the same rate. Pell was chosen over Taulbee's first-generation share (20.2%) because the dimension is family income.

## Stages 1, 4 and 5

20. **No published or proxy figure exists for stage 1 gender, stage 1 income, stage 4 fall 2024 income or stage 5 income**, so all are estimates.
21. **Stage 1 gender assumes girls and boys attend CS-offering schools at the same rate**, using the grade 9 to 12 sex split from ACS 2024 (48.52% girls). It shows no gap by construction, and its estimate sentence says so.
22. **Stage 1 income weights Code.org's four school offering rates by free or reduced lunch band** by NCES enrollment in each band, with each band's low-income share set at its midpoint (12.5, 37.5, 62.5, 87.5). Result: 46.69% low-income. The matching access-rate inputs rescale the band rates so all students average the published 81.57%, assuming the school-to-student gap is the same in every band.
23. **Stage 4 fall 2024 income carries fall 2023 forward (36.78% Pell).** The 2024–25 IPEDS aid file (SFA2425) is not published, so the estimate assumes the share held steady and cannot show change. Replace it when SFA2425 is out.
24. **Stage 5 income starts from B&B:16/20 (50.9% of 2015–16 graduates ever had Pell)** and scales it by how much more often CS graduates with federal aid had Pell than all graduates with federal aid in College Scorecard (ratio 1.033). Result: 52.58%. The College Scorecard share itself (67%) was not used as a proxy because it covers only graduates with federal aid and overstates Pell receipt.
25. **Pell-based estimates carry no `proxy` field.** Pell is named in the estimate sentence instead, so a record is one kind, not two.

## How estimates look on the site

26. **One module decides a figure's kind** (`lib/figure-kind.js`: verified, proxy, estimate, placeholder or hidden), so every renderer, the Methods page and the placeholders script agree.
27. **The Estimate badge is a dashed teal outline** and estimate marks are dashed or hatched, so they never look like verified data or like the old yellow placeholder badge. Each estimate links to its entry in the Methods page's new Estimates section, which lists the method, the assumption and every input with a link.
28. **The pipeline headline uses verified figures only**, never an estimate.
29. **If the database disagrees with the build about whether a figure is an estimate, live updates keep the build version.** The build reads `/data` directly, which is the source of truth.
30. **The Methods table has a Kind column** (Verified, Proxy, Estimate) in place of Verified Yes/No, in both the build and live versions.
31. **The Pugach paraphrase is not listed by `pnpm placeholders`** because it renders as a normal card. It is tracked here (decision 9) instead.

## Research, Darder and REQUIREMENTS

32. **Darder is paired with stage 2 (who enrolls)** using *Culture and Power in the Classroom* (2nd ed., 2012), since no Darder text was named in the repo. Stage 2 is where classroom culture decides who stays. The new section on `stage-2-enrolls.html` is "Whose class is it built for?".
33. **The research section lives on `before-the-classroom.html#research`**, with a link from stage 2, because the nav is full. It holds eight sources: seven peer-reviewed articles and one dissertation (Vakil 2016, UC Berkeley). Each DOI was resolved, and each finding was written from the abstract.
34. **Sexuality and religion note.** LGBTQ+ research in computing is thin and almost all about college; two sources are cited. No peer-reviewed study of LGBTQ+ students in high school CS, and none on religion in CS education at any level, was found. The note says so plainly instead of reaching.
35. **Left out on purpose.** Bruno and Lewis (2022) is about trade-offs, not equity. A dissertation on Muslim women in CS could not be verified at a real URL.

## Fixes from the final review

36. **The two debate cards that still said "Source: pending" are filled.** The workforce card's outcome side now uses the verified 2023 NSF records and says plainly that no federal workforce survey from after the changes was found. The About card's outcome side now uses the verified SB 1 facts already in `rollback.json` (Ohio State's report claims full compliance; 24 offices closed statewide) and says this chapter's own changes are not in any public record. A text-only outcome can now cite its own `sources`.
37. **`pnpm placeholders` now also checks debate outcomes**, which it had missed. Only the styleguide's two sample badges remain on the site, on purpose.
38. **The home page's technical note no longer says "Nothing is filled in."** It now explains estimates and why proxies and estimates get no gap bar, and links to the Methods page list.
39. **The ColorStack line in `CLAUDE.md` now matches decision 10.** A tile shows a number only when the chapter's own public site states it. Any other tile stays hidden until the author supplies it.
40. **NSF 23-315 removed from the bibliography.** Stage 6 and the workforce page now use NSF 25-322, and nothing cites the old report.
41. **Goode, RunningHawk Johnson and Sundstrom (2020)**: the second author's surname is "RunningHawk Johnson", per the publisher's metadata.
42. **Kept: the stage 6 income panel's year reads "2023–24 academic year".** That is the year of the Taulbee input the estimate rests on. Race and sex on the same stage use the 2023 survey, as the population label says.
43. **Kept: From class cards show no on-page "written by" line.** Every From class card is site copy that paraphrases a reading, not the author's personal writing. The Pugach paraphrase is tracked in decision 9 for the author to swap.
44. **Kept: the fall 2023 Pell share (36.78%).** The reviewer's own filter came within 0.03 points (36.75% to 36.82%), and an earlier review reproduced 36.78% and 2,180 colleges exactly from the same IPEDS files.

## After the deploy

45. **Live updates now apply only when the database matches the deployed build.** After the push, the live API still served the November seed (for example stage 6 Hispanic at 6.05% from 2021), and the browser would have painted those over the build's 2023 figures. Reseeding is the author's call, so instead the build records each figure's value, year and verified flag (`lib/seed-match.js`). If the API disagrees on any record, every chart keeps the build version. Once the author reseeds from this `/data`, live updates resume on their own.

# Barriers, slide cards and cleanup (Dec 13, 2026, second run)

## Setup

46. **Four agents with one shared contract.** The readings agent (1) works only in `~/Documents/ESPHE-3206-readings` and changes nothing in the repo. The barriers agent (2) starts after it. The slide card agent (3) and the cleanup agent (4) start at once. The contract fixes the slide card markup, the `data/barriers.json` shape, a `no_difference_assumed` flag and how hidden writing spots are marked, so agents 2 and 3 can build against each other without waiting.
47. **The readings agent never signs in.** If Carmen asks for a login it stops and reports, and the author is asked to sign in. Course reading files stay outside the repo and are never committed or uploaded.
48. **Author writing spots become HTML comments** (`<!-- AUTHOR-WRITING id="..." : ... -->`). Visitors see nothing, and `pnpm placeholders` still lists them for the author.

## Notices and estimates

49. **Every visible "coming soon", "pending" and "placeholder" notice is gone.** The six "Coming soon" pills on the home stage cards were removed. Lines like "has not yet found" and "stay pending" were rewritten as plain statements of what the source covers. The outreach funding chart now always says "Self-reported, unverified" instead of a placeholder badge. Code that can show a notice only when data is missing stays, since the data rule forbids missing data.
50. **The author's five writing spots are HTML comments**: `home-story` (index), `about-eboard`, `about-sponsors` and `about-missing` (about), `walkthrough-note` (walkthrough). The empty "The Ohio State chapter" heading on About was removed, and its comment says to restore it when those sections are written.
51. **Styleguide samples.** The unlabeled badge and the retired author-reflection sample were removed. The stat tile placeholder state and the From class empty state stay because headings label them as component samples.
52. **Stage 5 income is now a proxy, not an estimate.** The old 52.58% multiplied B&B's "ever received Pell" share (50.9%, any year of college) by a College Scorecard ratio. Its arithmetic was right but its measure was not comparable with the one-year 36.78% at stage 4. No NCES table gives a Pell share for CS graduates. The new figure is CRA Taulbee 2024 Table 2b, 27,591 Pell recipients of 109,290 computing majors, 25.25% low-income and 74.75% not. The caveats say these are enrolled majors at 69 PhD-granting departments, not graduates, and Pell covers one year.
53. **Stage 5 and stage 6 income now share the Taulbee figure (25.25%).** Stage 5 uses it as a proxy for CS majors. Stage 6 uses it as an estimate input with the stated assumption that workers grew up low-income at that rate. Stage 6 now lists Taulbee among its sources. The unused B&B and Scorecard references were removed.
54. **Stage 1 gender shows "No difference assumed".** No published access figure by sex exists, so both shares and both access-rate inputs carry `no_difference_assumed: true`, and the Methods page explains it.
55. **`pnpm placeholders` lists estimates and proxies only with `-- --all`**, so its default output is just what still needs the author. `CLAUDE.md` was updated to match.
56. **The Takacs card's tie line now ends "including the students the chapter never reached"** instead of saying the page leaves room for them.

## Slide cards and the home pipeline

57. **One slide card component everywhere.** Pure logic lives in `src/slides/model.js`, markup comes from `slideDeck()` in `lib/slides.js`, and `src/slides/slides.js` enhances every `[data-slides]`, including decks added later (so the tour's decks work with no tour change). A link into a card opens that card. Without JS every card shows as a normal list.
58. **Where the decks are.** Gap panels on the walkthrough steps, the tour and a new "Who is at this stage" section on each stage page; the rollback events (the timeline dots still open a card); the five practices on For schools and the company cards on stage 6 (new `@card-deck` marker). Stage 3 and stage 4 charts were left as they were, so stage 4's period switch keeps working.
59. **The home pipeline is one card per stage.** Each card shows the stage, its population and year, "N of every 100" for the selected group beside the high school number, a 100-dot grid, its barriers and the source line. The full table is behind "Show the table".
60. **The high school comparison appears only for verified figures.** Proxy and estimate cards show their badge and note and say why they are not compared, following the data rule.
61. **Headline numbers equal dot counts.** Both use the same largest-remainder rounding, so "6 of every 100" always matches six dots. A real share under 0.5% reads "Fewer than 1".
62. **A dot grid is drawn only when every group at that stage has a figure and none is "no difference assumed".** Estimate dots are dashed.
63. **The category and group choice is saved in localStorage (`wgc-pipeline-view`)**, not the URL hash, because the hash already serves `#pipeline` and the tour. Defaults are Black, female and low-income. Without JS the cards show Black students, the page says so, and the table lists every group.
64. **Stage 4 shows one figure and one dot grid per period** (fall 2023 and fall 2024), side by side on its card.

## Class readings (outside the repo)

65. **Readings and notes live only in `~/Documents/ESPHE-3206-readings`**: 31 course PDFs from Carmen course 219427 and the author's Downloads, 26 notes files, `index.md` and `barriers-evidence.md`. Nothing from that folder is committed or uploaded.
66. **The syllabus corrected the reading list.** Brown v. Board and "The Problem We All Live With" are watch or listen items, not readings. Burbules (1990), "The Tragic Sense of Education", is its own reading. Warnick, Goodman and Hudson were a pick-one set. Pugach is the 3rd edition.
67. **Pugach was not read.** The CarmenBooks e-reader loaded blank twice, and no terms were accepted on the author's behalf. No barrier cites a Pugach page.
68. **Runyan is a public web article,** so only notes and the URL were saved, not its text.
69. **Of the two Mills copies, the full Oxford 2000 scan with printed pages 3 to 24 was kept.** The retyped copy had no page numbers and edited wording. The "Darder" file in Downloads turned out to be a student slide deck, not the reading.
70. **Page numbers are the printed ones**, except Eck (PDF pages), Eisner (reader pages) and Friedman (printout pages), which the notes label.
71. **Gender evidence in the readings is thin and none of the readings is about CS.** Barrier cards say how a reading bears on schools generally instead of claiming more than it shows.

## Systemic barriers

72. **Barriers live in `data/barriers.json`, three categories with three or four barriers each.** Race has four (which schools offer CS, grade cutoffs for AP, bias in recommendations, teacher expectations). Gender and income have three each, because the readings did not support a fourth without stretching.
73. **Each barrier cites a class reading with printed pages and a peer-reviewed study with a DOI or publisher URL.** Every source is in `bibliography.json`. Wang (2016) and Mulhern (2023) were added.
74. **Six existing bibliography entries were corrected from the readings notes.** Page ranges for Banaji, hooks, Love and Delpit, Love's chapter title, Delpit's original year, Takacs volume and pages, and CEP credited to its authors (Kober, Rentner and Ferguson).
75. **Barrier copy holds no statistics.** The only number is Love's "three states", taken from the reading. Outcome numbers stay in the pipeline data.
76. **Each barrier links to the stage it affects most**, and each pipeline stage card shows its one or two tied barriers.
77. **Barriers show as slide cards, one category per card,** on the home page right before the pipeline and on a tour screen right after the welcome. The tour now has 12 screens.

## Review fixes

78. **A fresh reviewer checked the merged work** against the readings notes, the sources, axe (every page, dark, light and 375px, every slide and all 12 tour screens) and the keyboard. It found no must-fix issues. Every should-fix item below was fixed.
79. **Focus no longer drops to the page when an arrow key reaches the first or last slide.** If focus is on Back or Next and that button is about to be disabled, focus moves to the new slide's heading.
80. **"No difference assumed" records never show their number.** The two stage 1 gender estimate sentences no longer quote 48.52% and 51.48% (the numbers stay in `notes`). The stage panels, walkthrough and pipeline table now say "No difference assumed", as the Methods page already said. A test covers it.
81. **Eisner stays on the gender barrier "Fewer early chances to code", but only for the mechanism.** Eisner shows that a same-pace system favors students who start ahead and names no group. Wang et al. (2016) was added as the study showing female students were less likely to have learned CS. The barrier sentence now says both.
82. **Three study summaries were narrowed to their abstracts.** Francis et al. (2019): "less likely to be recommended and rated least prepared", not "least likely". Hirschl and Smith (2023): "similar, relatively low prior achievement", and both Black and Asian or Pacific Islander students for the selective-college effect. Goode et al. (2020): one CS teacher workshop, not "many CS teachers".
83. **Stage 6 low-income says it reuses the stage 5 Taulbee figure.** Stage 6 matches stage 5 by construction and can't show change, and its 2023–24 year is the year of the input. It stays an estimate.
84. **Small copy fixes.** The card's "From class" is a label, not "From class:". "No verified figure yet" and "no verified source yet" became "No published figure" and "no published source". The table's "Pending" became "No figure". Proxy dot grids say they come from a proxy. The styleguide's placeholder tile is labelled retired.
85. **Left as is.** The Love chapter title keeps APA title case ("The Hunger Games"). `admin.html` throws under `vite preview` because `/api` is not served there. That code was not changed in this job.

## Job 4 setup (real differences and the replay button)

86. **Job 3 had finished, so Agents C and D run now as a new job**, in parallel worktrees branched from `d38486a`. A shared contract assigns files so the two never edit the same one. Agent C owns the data, pipeline code, stage pages, Methods page, REQUIREMENTS.md and tests. Agent D owns the home hero, the tour, the footer link and the tour test.
87. **Agents do not edit DECISIONS.md or CLAUDE.md.** Each writes its calls to a log in the session scratchpad and the lead copies them here, so the merge has no conflicts in the log.
88. **Raw data files (CRDC, CCD, IPEDS) are downloaded only to the session scratchpad.** Only the derived figures, their arithmetic and their sources go into the repo.
89. **CLAUDE.md said every group-stage needs a record.** The author has now asked to remove groups that no source can show a difference for. The lead updates that line after the merge so the project rules match.

## Replay the intro (Agent D)

90. **The home hero has a large "Replay the intro" button right under the h1**, above the lede. Nothing was added to the nav. The footer link "Take the tour again" stays as a backup.
91. **The button shows only after the tour has been finished or skipped** (`wgc-tour` is `finished` or `skipped`). On a first visit the tour opens on its own as before and the button stays hidden behind it. When that tour closes, the button appears.
92. **The button starts `hidden`, so readers without JS never see it.** A small inline script right after it reveals it before first paint for returning readers, so the hero does not jump. It repeats the key and states from `src/tour/model.js`, and a test fails if they drift apart.
93. **Clicking it opens the tour on screen 1, and focus returns to the button when the tour closes.** When the tour opened on its own, focus still lands on the h1.
94. **The button is the first focusable element in `<main>`, not the first on the page.** Skip link, Enter, then Tab lands on it. Moving it ahead of the nav in the DOM would take it out of `<main>` and put it before the site name for screen reader users, which breaks reading order.
95. **Checked at desktop and 375px in dark and light, with the tour closed and open.** Axe reported 0 violations in all eight runs. The first light-mode run caught the 0.18s color fade mid-transition; the rerun after it settled was clean.

## Real differences (Agent C)

96. **The audit found four figure sets that matched another figure only by construction.** Stage 1 gender shares (48.52 / 51.48, the ACS baseline by assumption), stage 1 gender access rates (both 81.57%, the all-student rate), stage 4 fall 2024 income (36.78 / 63.22, fall 2023 carried forward) and stage 6 income (25.25 / 74.75, the stage 5 Taulbee figure reused). No other data file has such a figure. Complements like "100 minus low-income" are arithmetic on a real figure and were not counted.
97. **Stage 1 gender is now counted from the 2023–24 CRDC**, the same file stage 2 cites. It is newer than the 2021–22 file suggested. A school offers CS when `SCH_COMPCLASSES_CSCI` is 1 or more. Schools counted are the 16,301 serving only some of grades 9 to 12, with justice facilities left out, and 9,778 of them offer CS. Girls are 4,951,502 of 10,175,779, or 48.66%, and boys 51.34%. The figure is verified and derived. It shows almost no gap, which is a real finding and stays.
98. **Schools that mix high school with lower grades (9,790) were left out**, because their enrollment counts younger students. Counting them gives 48.83% girls, and the notes say so.
99. **Stage 1 gender access rates are from CRDC too.** Girls are 77.54% and boys 77.61%. They count any CS class, so they are not set beside Code.org's 81.57% foundational CS rate.
100. **Stage 1 income joins CRDC to the NCES CCD 2023–24 lunch and membership files** by school id. 4,231,134 of 8,559,472 students at 7,860 matched CS-offering high schools are lunch-eligible, or 49.43%. The access rates are 75.62% for eligible students and 81.43% for others. Unmatched or unusable schools were dropped, not imputed (265 with no match, 1,613 with no count and 40 reporting more eligible students than members). Eight states and D.C. reported no lunch counts and Ohio reported only some. This replaces the earlier midpoint estimate.
101. **Stage 1 income is a proxy.** Lunch eligibility stands in for family income and the file misses whole states. It is not set beside the 53% baseline, which comes from a different source.
102. **Stage 4 fall 2024 income is removed.** IPEDS SFA2425 is not published. The data files page lists only SFA2324 and the direct file URL returns 404 (checked Dec 14, 2026). No other source gives a fall 2024 Pell share for first-time four-year students.
103. **Stage 6 income is now a first-generation proxy from the NSCG 2023 public use file**, which surveys the workers themselves. The tally is weighted over computer and mathematical scientists, and the weighted total of 4,573,412 matches NSF 25-322. 1,613,461 of 4,502,978 workers with a known answer, or 35.83%, have no parent with a bachelor's degree. The figure is verified, derived and a proxy, because parents' education stands in for income. It measures something different from the stage 5 Pell share, so the two are not read as a change.
104. **No source gives the family income of U.S. computing workers.** Kapor Center and NCSES publications have no such share. UK figures were not used.
105. **A stage lists any group type no source reports in `no_source`, and its records are deleted, not hidden.** The card, panels, table and Methods page each show one line instead of a number. Removal is by whole group type, because shares inside a type add to 100. Today the only entry is stage 4 income for fall 2024.
106. **The group picker keeps every group.** It is shared by all six cards, and every group has real figures at other stages.
107. **`no_difference_assumed`, its rendering, the stage `gaps` field and the panel's "Placeholder data" row are gone.** No estimates remain on the site, so the Estimate legend line shows only when some figure is an estimate.
108. **Five references were added**: the CCD 2023–24 lunch and membership files, the CCD data page, the NSCG 2023 public use file and the NSCG microdata page. Raw files stayed in the session scratchpad.
109. **Lead follow-ups after the merge.** The home page technical note now says groups no source reports are left off, not estimated. Dead pipeline CSS was removed. The CLAUDE.md pipeline rule now names `no_source` and bans figures copied by construction.

## Job 4 review fixes

110. **A fresh reviewer recomputed every new figure from the raw files.** Stage 1 gender, stage 6 first-generation and the stage 1 income join all reproduced exactly. It ran axe on all 19 pages in dark, light and 375px, including every slide, the gender and income cards, all 12 tour screens and the hero button, with 0 violations. It found one must-fix and several smaller items.
111. **Must-fix. Stage 1 income now uses each school's reported free plus reduced-price lunch total.** The first join used only the two separate counts, which Illinois and Oklahoma do not report, so it wrongly said those states reported nothing. The total equals the sum of the parts in 79,656 of the 79,687 schools that report both. The join now keeps 8,496 CS-offering schools instead of 7,860. The new figures are 49.73% lunch-eligible at CS-offering high schools (4,486,076 of 9,021,141), 51.53% across all matched high schools, and access rates of 75.63% and 81.29%. The notes now name the six places that reported nothing (Arizona, Delaware, D.C., Massachusetts, Tennessee, West Virginia) and the four that reported only in part (Illinois, Nebraska, New York, Ohio).
112. **The stage 1 gender card keeps its comparison with the high school share.** The 0.14-point difference sets CRDC against the ACS baseline, the same kind of cross-dataset comparison every verified stage makes. The record's notes already say that inside CRDC alone the difference is about zero. It is a real measurement showing almost no gap, which the author asked to keep.
113. **The Methods page no longer says the site merges datasets "with two exceptions".** It now says a note always marks a new statistic. The Verified definition adds that some verified shares are counted from public data files, are marked derived and show every step.
114. **The Methods page's no-source list now renders from `no_source` in `data/pipeline.json`** through a new `<!-- @no-source -->` marker, so it can't drift. The test checks the rendered list.
115. **Small data fixes.** The gender notes give the mixed-grade school count as 9,696, plus 94 schools with no grade 9 to 12 flag. All 2023–24 CRDC records now use `year: 2024`, matching stage 2. The stage 1 share label now reads "Share of students at public high schools offering CS", so it does not read like an access rate.
116. **The replay button stays a large primary button under the h1.** The reviewer suggested a quieter style, but the author asked for exactly this. The button can show without working if the page's module script fails while inline script runs. The footer link already behaves the same way, so this was accepted.
117. **Colons inside technical notes were left as they are.** Notes cite table cells such as "White column: 2,620,000" throughout the data files. They appear only in the Methods figure table, not in running UI copy.

## Reseed (Dec 14, 2026, at the author's request)

118. **The seed now replaces each document whole and deletes datapoints and sources that are no longer in `/data`.** Before, it only added and updated. The three records removed this job, and nine retired references, would have stayed in the database, and the Methods page reads its table from there. It touches only the `datapoints` and `sources` collections, never submissions. A test covers removal and keeps each document's `createdAt`.
119. **The author asked in chat for the reseed, and it ran against Atlas once.** 370 datapoints were replaced and 3 removed. 13 sources were added, 99 updated and 9 removed. The live `/api/datapoints` then returned 370 records matching the build's values, years and verified flags exactly, so the site's stale-seed guard now lets live data through.

## The author's writing and chapter numbers (Dec 14, 2026)

120. **The author's writing fills all five spots word for word**: `home-story` on the home page, `about-eboard`, `about-sponsors` and `about-missing` on About, and `walkthrough-note` on the walkthrough. Nothing was edited. "I'd" and other contractions stay as written, because the author asked for typo fixes only and found none. The only change is HTML escaping of the "&" in "Procter & Gamble".
121. **The "The Ohio State chapter" heading is back on About**, as an h2 above the three chapter sections, right after the stat tiles.
122. **The e-board and events tiles are shown as the author's chapter records.** E-board members is 8. Events held reads "12 per semester" with "since 2023" in the caption, and no total is calculated. Neither number is published anywhere, so each has `author_record: true` and `verified: false`. They show a "Chapter records" label with the author's chapter records as the source and no year. A new figure kind, `author`, keeps them out of every verified count, chart and comparison. The Methods table labels them "Chapter records", and its summary says how many there are.
123. **Checked after the change.** The build passes and all 161 tests pass. `pnpm placeholders` shows nothing visible and nothing hidden. Axe found 0 violations on home, About and walkthrough at desktop and 375px in dark and light. The database still has the two tiles as hidden records until the next seed, and the stale-seed guard keeps the built version on screen meanwhile.

## Job 5 setup (MERN stack and a readability pass)

124. **The author chose MERN with pre-rendered pages** over a full React single-page app or clean URLs alone. The site already runs on MongoDB and Node, so MERN is the closer fit than PERN. The API moves to Express and the interactive pieces move to React. Pages stay rendered at build time, so they load fast, work without JS and keep the accessibility baseline.
125. **URLs drop ".html"**, for example `/about` instead of `/about.html`. Old links redirect to the new ones.
126. **Two agents run in parallel worktrees from `ba001be`.** Agent A owns the stack change, everything except stylesheets and the styleguide. Agent B owns only `src/styles/**` and `styleguide.html`, for a readability pass in dark and light that keeps the current style. Neither edits DECISIONS.md; the lead copies their logs here.
127. **This job is committed to main but not pushed** until the author asks. This request did not ask for a push.

## Readability pass (Agent B)

128. **The pass used design-review in drift mode**, because the author asked for readability in both themes and to keep the format. Layout, fonts, the hairline style and the dark-default theme are unchanged. Only stylesheets and the styleguide changed.
129. **Secondary text is brighter and matches across themes.** `--t2` went from .50 to .58 in dark (6.91:1) and from .62 to .66 in light (6.54:1).
130. **Form control borders and link underlines now pass WCAG 1.4.11.** The new `--ctl` token is 3.66:1 dark and 3.27:1 light, replacing borders as low as 1.14:1. The new `--link-line` token replaces all 28 faint `--t4` underlines at about 3.1:1.
131. **Card edges are visible in light mode.** `--line` and `--line-soft` went up slightly in both themes.
132. **Light-mode warning amber went from #fab219 to #b07800 (3.67:1)**, and the verified green went from #0f7d56 to #0c7550, so it passes on the Methods table's gray fill.
133. **Pipeline dots no longer rely on color alone.** Other groups' dots draw at 70% size, so the picked group reads by size as well as color.
134. **Smaller fixes.** Disabled buttons use opacity .5 instead of .35, placeholders use `--t2`, the smallest badges go from 9.5px to 10px, and chart row labels and Methods table cells get tighter line heights.
135. **Checked.** Axe found 0 violations on every page in dark, light and 375px, including every slide and all 12 tour screens. No page overflows at 375px. `--t3`, `--t4` and the chart axis stay faint on purpose, because they are decorative and every chart prints its values as text.

## MERN stack and clean URLs (Agent A)

136. **The API is one Express 5 app** (`server/app.js`). Each old function moved to `server/routes/` unchanged, and `server/web.js` adapts it to Express, so every check in `lib/` still reads the request exactly as before. Express adds a JSON 404, a 405 with an Allow header, a 64 KB outer body cap and no X-Powered-By header. The 20 KB form limits and the 30 KB moderation limit stay.
137. **On Vercel the app is the only function, `api/index.js`, behind a rewrite of `/api/(.*)`.** The app trusts the proxy, so the same-origin check and the Secure cookie still see the URL the browser used. The Vite dev and preview servers mount the same app, so preview now serves `/api` too.
138. **The API tests call the Express app over HTTP** on an ephemeral port. A new test file covers 404, 405, the body cap, the forwarded origin and the Vercel entry point.
139. **React components are written with `createElement`, not JSX**, so the build and `node --test` run them without a transform.
140. **Each island is pre-rendered with `renderToString` into its marker and hydrated with `hydrateRoot`.** The first browser render equals the built HTML. Browser-only state (localStorage, the URL, turning the carousel on) is applied in a layout effect before paint. Readers without JS still see each deck as a plain list, the pipeline cards' default view with the table, and the home page without the tour.
141. **The slide decks, home pipeline cards with their switch and picker, the tour dialog and the outreach directory are React.** A deck reads its cards back from the page, so they are not shipped twice. The tour screens stay in a `<template>`, so they add no duplicate ids.
142. **The educator form, the "List your program" form, the self-check, walkthrough, charts, cascade and admin page stay plain JS.** The forms must still post without JS, and rewriting their tested step and focus behavior risked that for little gain. The admin page is behind a password and not pre-rendered, so React would only add weight.
143. **React adds one shared chunk of about 220 KB (about 70 KB gzipped)** to pages with a deck, the tour or the directory. Pages without them load no React. Renderers that need `react-dom/server` moved to `lib/render-decks.js`, so the Methods page does not bundle it.
144. **A parity test compares the React markup with the old string renderers**, kept only as test fixtures, for every stage card and group, the home block and the decks.
145. **Clean URLs come from `cleanUrls: true` and `trailingSlash: false` in `vercel.json`.** `/about` serves `about.html`, and `/about.html` and `/about/` redirect to `/about`. Links stay relative (`about`, `sources#estimates`, `./` for home). Data files still name pages by file, and `pageHref` in `lib/urls.js` turns them into links. A test fails if any page, partial or data link still ends in `.html`. The lead fixed the one left in the styleguide.
146. **The `/admin` rewrite is gone**, because clean URLs serve `admin.html` at `/admin`. Its noindex and no-store headers stay.
147. **Checked before review.** The build passes and all 173 tests pass. The frozen-lockfile install passes. Axe found 0 violations on all 19 pages at their clean URLs in dark, light and 375px. There were no hydration warnings. The API worked end to end under `pnpm dev` against an in-memory database only, never Atlas. Four things can only be confirmed on Vercel after a push: the Express function gets the original path, the forwarded headers, clean URL redirects and the frozen-lockfile install on Vercel.

## Job 5 review fixes

148. **A fresh reviewer found no must-fix issues.**
    - Every security check in the Express API matched the old functions: same-origin, cookie flags, rate limits, body limits, honeypot, pending status, hidden contact emails and counts under 10.
    - Its crawl of 161 links at the clean URLs, including tour screens and links added after hydration, found no 404s or loops.
    - It saw no hydration warnings. With JS off, 17 of 19 pages showed exactly the same text as before.
    - Axe found 0 violations everywhere.
149. **The API now reads the public host from a single forwarded value only.** Express's own proxy trust is off. If a client sends a list in `x-forwarded-host` or `x-forwarded-proto`, the server ignores it and uses the Host header. Before, a non-browser client could pass the same-origin check with a list starting with its own host. Browsers could not exploit this, but this closes it anyway. A test covers it.
150. **The outreach form's no-JS redirect is now a relative `Location` (`/outreach#...`)**, so it never names a host taken from a request header.
151. **Left as is.**
    - The React chunk adds about 68 KB gzipped on 11 pages. That is the cost of the MERN choice, and the Methods page does not load it.
    - Local preview shows the home page for unknown paths, and Vercel will 404 them.
    - The theme button and outreach filters show without JS, as they did before this job.
152. **Four things can only be confirmed after a push.**
    - API calls reach Express at their original path (`/api/datapoints?stage=1` should return 200 JSON).
    - `/admin` carries the noindex and no-store headers.
    - `/about.html` redirects to `/about`.
    - The frozen-lockfile install passes on Vercel.
    These get checked on the live deploy right after the author approves the push.
