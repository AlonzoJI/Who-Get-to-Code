# How the site meets the Applied Project checklist

ESPHE 3206 School & Society, Applied Project. Final product is a resource website for high school computer science teachers and school counselors.

This file maps each item of the syllabus checklist to the place on the site that meets it. It also lists the gaps that are still open. Reading pairings come from `data/readings.json`. Sources come from `data/bibliography.json` and the `studies[]`, `research[]` and `actions[]` lists in `/data`.

## 1. Addresses at least one course issue

The site's main issues are race, class and gender. It looks at them in computer science, from the first class a school offers to the first job in tech.

| Issue | Where | What it shows |
| --- | --- | --- |
| Race | `index.html` pipeline section, `data/pipeline.json` | Each group's share at each of the six stages next to its share of all public high school students |
| Race | `stage-4-college.html`, `data/college.json` | Who enrolled at colleges of each selectivity before and after *SFFA v. Harvard* (2023), plus three Ohio public universities |
| Race and gender | `who-gets-tracked-in.html`, `data/tracking.json` | Four studies on who gets recommended for advanced and CS courses |
| Race | `about.html`, `data/about.json` | ColorStack, a group for Black and Latinx CS students, and what Ohio Senate Bill 1 changes for it |
| Class | `before-the-classroom.html`, `data/before-classroom.json` | How family income shapes exposure to CS before Intro or AP CS |
| Gender | `stage-2-enrolls.html`, `stage-3-ap.html`, `stage-5-degree.html`, `stage-6-hired.html` | Enrollment, AP exams, degrees and the workforce by sex |
| Intersection of race and gender | `who-gets-tracked-in.html` "From class" card on Runyan | Why the gaps are not simply added together |

Not covered: sexuality and religion. Income is missing at most pipeline stages because few sources report it. Stages 3 and 4 now use proxies (first-generation AP exam takers and Pell grant recipients). Every other income gap says plainly why no figure exists.

## 2. Thoughtful, actionable next steps

| Where | What a teacher or counselor can do |
| --- | --- |
| `for-schools.html`, `data/next-steps.json` | Five practices open to every student, each with a cited source. Recruit from funds of knowledge (Moll et al., 1992). Use the Kapor Center framework (2021). Audit who you recommend each year (Francis et al., 2019). Open AP CS to any student who wants it (Hirschl and Smith, 2023). Bring in role models from many backgrounds (Scott et al., 2015). |
| `who-gets-tracked-in.html` self-check | Five private questions for counselors and teachers about how they recommend students. Answers stay in the browser and are shown next to the matching study. |
| `outreach.html` | STEM outreach directory. Filter programs by state, grade, format and cost, then connect students to them. Program leaders can list their own programs. |
| `share.html` and `from-the-classroom.html` | Educators share what they see in their own schools. Approved answers appear as summary charts. |
| `walkthrough.html` | A guided path with one step per pipeline stage. Each step shows that stage's gap panel and charts, what it means for a classroom, one action for a teacher, one for a counselor and a From class card. The reader picks "I teach" or "I counsel" at the start. The nav's "For your school" link points here. |

Gap. The stage pages themselves still show data without saying what a reader can do. A reader has to reach the walkthrough to find the actions.

## 3. Quality research

### Dimensions covered

- **History.** *Brown v. Board* and "The Problem We All Live With" frame the pipeline and the college page. The rollback timeline (`rollback.html`, `data/rollback.json`) traces eight events from 2023 to 2026. Loewen frames who students see as computer scientists.
- **Policy.** The rollback timeline covers *SFFA v. Harvard* (2023), Executive Order 14151 (2025), Ohio Senate Bill 1 (2025), the NSF grant terminations (2025) and company changes at Meta, Google, Amazon and Microsoft. Each event has a "What supporters argue" card with a cited source beside what the outcome data shows.
- **Practice.** The tracking studies, the five practices, the self-check and the outreach directory.
- **Philosophy.** Freire on banking education. hooks on engaged pedagogy and class. Mills on troubles and issues. Friedman beside the Center on Education Policy on who education is for.

### Course readings used (from `data/readings.json`)

Mills, Brown v. Board with "The Problem We All Live With", Love, Rothstein, hooks (two chapters), Banaji and Greenwald, Eisner, Runyan, Loewen, Takacs, Freire, Delpit, Pugach, Friedman, the Center on Education Policy, Paris and the course syllabus itself on Senate Bill 1. Every section ends with a "From class" card.

Not paired anywhere yet: Darder.

### Academic sources outside the readings

Peer-reviewed journal articles
- Francis, de Oliveira and Dimmitt (2019), *B.E. Journal of Economic Analysis & Policy*. Counselor bias in recommendations.
- Hirschl and Smith (2023), *Sociology of Education*. AP gatekeeping and racialized tracking.
- Scott, Sheridan and Clark (2015), *Learning, Media and Technology*. Culturally responsive computing.
- Paris (2012), *Educational Researcher*. Culturally sustaining pedagogy.
- Moll, Amanti, Neff and Gonzalez (1992), *Theory Into Practice*. Funds of knowledge.
- Barros-Bustos and Chicas-Mosier (2026), *Frontiers in Education*. Federal STEM award terminations.

Books
- Margolis, Estrella, Goode, Holme and Nao (2017), *Stuck in the Shallow End*.
- Margolis and Fisher (2002), *Unlocking the Clubhouse*.

Working papers and research reports
- Liu, Conrad and Blazar (2024), EdWorkingPaper 24-904. High school CS and later earnings (home page stats).
- Bloem et al. (2026), EdWorkingPaper 26-1392. College enrollment after *SFFA* (`data/college.json` `research[]`).
- Wyatt, Feng and Ewing (2020), College Board. AP CS Principles and the STEM pipeline.
- Kapor Center (2021). Culturally responsive-sustaining CS framework.

Federal and other data. NCES (IPEDS, Digest Table 203.60), the Civil Rights Data Collection, College Board AP results, NSF NCSES, the American Community Survey and Code.org state data. Every figure has a source, year, link and verified flag, and `sources.html` lists them all.

### Built for the audience

Every page is written for teachers and counselors. Charts are plain tables first, so they work without JavaScript and with screen readers. Each chart shows its source and year under it. A "technical version" fold holds the caveats so the main text stays short.

### Research gaps

- Only six peer-reviewed journal articles and two research books outside the course readings. No dissertations.
- The two AP tracking studies (Francis et al. and Hirschl and Smith) are about AP math, not AP CS. The site says so.
- Much of the rollback and workforce evidence comes from news coverage of reports, not the reports themselves. The figure table says which source was read.
- The policy section describes events and early outcomes. It does not yet cite peer-reviewed policy analysis of Senate Bill 1 or Executive Order 14151.

## 4. Final product is a resource website

Vite multi-page site deployed on Vercel. Pages in nav order:

- `index.html` Overview, the argument and the six-stage pipeline
- `before-the-classroom.html` Class before the CS classroom
- `who-gets-tracked-in.html` Tracking studies and the self-check
- `stage-1-offers.html` to `stage-6-hired.html` One page per pipeline stage
- `rollback.html` Timeline of the rollback since 2023
- `for-schools.html` Next steps, with links to `outreach.html`, `share.html` and `from-the-classroom.html`
- `sources.html` Methods, privacy, every figure and the full APA 7 bibliography
- `about.html` ColorStack and the author's reason for the project
- `walkthrough.html` Guided path for teachers and counselors

Checks. `corepack pnpm build` builds the site. `corepack pnpm test:unit` runs the tests that need no database. `corepack pnpm placeholders` lists every placeholder still on the site.

## Author still needs to

- Write the personal story on `index.html` ("Why this project").
- Write the three ColorStack sections on `about.html` and fill in the four chapter numbers in `data/about.json`.
- Add one sentence from Pugach, Chapter 7, to the `next-paris` card in `data/readings.json`.
- Decide whether to add more peer-reviewed sources, for example a study of AP CS placement or a policy analysis of Senate Bill 1.
- Decide whether to pair Darder with a section, or leave it out.
- Read the meaning and action copy for each walkthrough step, then decide whether each stage page should link to its step.
- Fill or drop the remaining data placeholders listed by `corepack pnpm placeholders`.
