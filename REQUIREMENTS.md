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
| Race, gender and class in K-12 CS | `before-the-classroom.html#research`, `data/k12-research.json` | Seven peer-reviewed articles and one dissertation on who takes high school CS and why, as numbered cards |
| Culture and race in the classroom | `stage-2-enrolls.html` "Whose class is it built for?" with the Darder "From class" card | Whose culture a CS class is built around |
| Sexuality and religion | `before-the-classroom.html#research`, "Sexuality and religion" note | What little research exists, and where none does |

Sexuality and religion are covered only by an honest note. Research on LGBTQ+ students in computing is thin and almost all of it is about college (Stout and Wright, 2016; de Souza Santos et al., 2023). The site found no peer-reviewed study of LGBTQ+ students in high school CS and none on religion in CS education at any level, and it says so.

Few sources report income, so every income figure is a proxy. Stage 1 counts students on free or reduced-price lunch at high schools that offer CS (2023–24 Civil Rights Data Collection joined to NCES school lunch counts). Stage 3 uses first-generation AP exam takers, stage 4 and stage 5 use Pell grant recipients and stage 6 uses first-generation workers from the 2023 National Survey of College Graduates data file. No source yet reports Pell grants for fall 2024, so stage 4 shows income for fall 2023 only and says so in one line. Stage 1 sex now comes from CRDC counts too, so no figure on the site is an estimate or repeats another figure by assumption. A proxy is never compared with the baseline.

## 2. Thoughtful, actionable next steps

| Where | What a teacher or counselor can do |
| --- | --- |
| `for-schools.html`, `data/next-steps.json` | Five practices open to every student, each with a cited source. Recruit from funds of knowledge (Moll et al., 1992). Use the Kapor Center framework (2021). Audit who you recommend each year (Francis et al., 2019). Open AP CS to any student who wants it (Hirschl and Smith, 2023). Bring in role models from many backgrounds (Scott et al., 2015). |
| `who-gets-tracked-in.html` self-check | Five private questions for counselors and teachers about how they recommend students. Answers stay in the browser and are shown next to the matching study. |
| `outreach.html` | STEM outreach directory. Filter programs by state, grade, format and cost, then connect students to them. Program leaders can list their own programs. |
| `share.html` and `from-the-classroom.html` | Educators share what they see in their own schools. Approved answers appear as summary charts. |
| `index.html` guided tour | On a first visit the home page opens a short guided tour of the six stages that ends in free exploration. Readers can Skip tour at any point, and "Take the tour again" in the footer restarts it. |
| Stage pages | Each stage page links to its own step in the guided path ("Follow this stage in the guided path"). |
| `walkthrough.html` | A guided path with one step per pipeline stage. Each step shows that stage's gap panel and charts, what it means for a classroom, one action for a teacher, one for a counselor and a From class card. The reader picks "I teach" or "I counsel" at the start. The nav's "For your school" link points here. |

Still thin. The actions themselves live in the walkthrough. Stage pages link to them but do not repeat them.

## 3. Quality research

### Dimensions covered

- **History.** *Brown v. Board* and "The Problem We All Live With" frame the pipeline and the college page. The rollback timeline (`rollback.html`, `data/rollback.json`) traces eight events from 2023 to 2026. Loewen frames who students see as computer scientists.
- **Policy.** The rollback timeline covers *SFFA v. Harvard* (2023), Executive Order 14151 (2025), Ohio Senate Bill 1 (2025), the NSF grant terminations (2025) and company changes at Meta, Google, Amazon and Microsoft. Each event has a "What supporters argue" card with a cited source beside what the outcome data shows.
- **Practice.** The tracking studies, the five practices, the self-check and the outreach directory.
- **Philosophy.** Freire on banking education. hooks on engaged pedagogy and class. Mills on troubles and issues. Friedman beside the Center on Education Policy on who education is for.

### Course readings used (from `data/readings.json`)

Mills, Brown v. Board with "The Problem We All Live With", Love, Rothstein, hooks (two chapters), Banaji and Greenwald, Eisner, Runyan, Loewen, Takacs, Freire, Delpit, Pugach, Friedman, the Center on Education Policy, Paris, Darder and the course syllabus itself on Senate Bill 1. Every section ends with a "From class" card.

Darder is paired with stage 2 (`enrolls-darder`). Nothing in the repo named which Darder text the course assigns, so the card uses *Culture and Power in the Classroom* (2nd ed., 2012). It is a paraphrase with no quotes or page numbers.

### Academic sources outside the readings

Peer-reviewed journal articles
- Francis, de Oliveira and Dimmitt (2019), *B.E. Journal of Economic Analysis & Policy*. Counselor bias in recommendations.
- Hirschl and Smith (2023), *Sociology of Education*. AP gatekeeping and racialized tracking.
- Scott, Sheridan and Clark (2015), *Learning, Media and Technology*. Culturally responsive computing.
- Paris (2012), *Educational Researcher*. Culturally sustaining pedagogy.
- Moll, Amanti, Neff and Gonzalez (1992), *Theory Into Practice*. Funds of knowledge.
- Barros-Bustos and Chicas-Mosier (2026), *Frontiers in Education*. Federal STEM award terminations.
- Kim (2025), *Policy Futures in Education*. Intersectional gaps in North Carolina high school CS enrollment.
- Ryoo, Margolis, Lee, Sandoval and Goode (2013), *Learning, Media and Technology*. Exploring Computer Science and low-income students of color.
- Master, Cheryan and Meltzoff (2016), *Journal of Educational Psychology*. Classroom stereotypes and girls' interest in CS.
- Weston, Dubow and Kaminsky (2019), *ACM Transactions on Computing Education*. What predicts young women staying in computing majors.
- Ryoo (2019), *ACM Transactions on Computing Education*. Teaching practices that engage underrepresented students.
- Goode, Johnson and Sundstrom (2020), *Professional Development in Education*. Colorblind talk in CS teacher training.
- Vakil (2018), *Harvard Educational Review*. A justice-centered approach to equity in CS.
- Stout and Wright (2016), *Computing in Science & Engineering*. LGBTQ students' belonging in computing (college).
- de Souza Santos, Stuart-Verner and de Magalhães (2023), CHASE, IEEE/ACM (peer-reviewed proceedings). Mapping study of LGBTQIA+ research in CS education.

Dissertation
- Vakil (2016), University of California, Berkeley. Learning, identity and power in an equity-oriented high school CS program.

Books
- Margolis, Estrella, Goode, Holme and Nao (2017), *Stuck in the Shallow End*.
- Margolis and Fisher (2002), *Unlocking the Clubhouse*.

Working papers and research reports
- Liu, Conrad and Blazar (2024), EdWorkingPaper 24-904. High school CS and later earnings (home page stats).
- Bloem et al. (2026), EdWorkingPaper 26-1392. College enrollment after *SFFA* (`data/college.json` `research[]`).
- Wyatt, Feng and Ewing (2020), College Board. AP CS Principles and the STEM pipeline.
- Kapor Center (2021). Culturally responsive-sustaining CS framework.

Federal and other data. NCES (IPEDS, Digest Table 203.60, Common Core of Data), the Civil Rights Data Collection, College Board AP results, NSF NCSES (including the National Survey of College Graduates public data file), the American Community Survey and Code.org state data. Every figure has a source, year, link and verified flag, and `sources.html` lists them all.

### Built for the audience

Every page is written for teachers and counselors. Charts are plain tables first, so they work without JavaScript and with screen readers. Each chart shows its source and year under it. A "technical version" fold holds the caveats so the main text stays short.

### Research gaps

- Most K-12 studies are from a few places (Los Angeles, the Bay Area, North Carolina). Kim (2025) is the only large statewide study of who enrolls.
- Several sources are qualitative or conceptual (Ryoo 2013 and 2019, Vakil 2016 and 2018). They show how gaps happen, not how large they are.
- Sexuality has two college-level sources and no K-12 study. Religion has none. The site says so instead of filling the gap.
- The two AP tracking studies (Francis et al. and Hirschl and Smith) are about AP math, not AP CS. The site says so.
- Much of the rollback and workforce evidence comes from news coverage of reports, not the reports themselves. The figure table says which source was read.
- The policy section describes events and early outcomes. It does not yet cite peer-reviewed policy analysis of Senate Bill 1 or Executive Order 14151.

## 4. Final product is a resource website

Built with MongoDB, Express, React and Node, and deployed on Vercel. Pages stay fast. Vite builds each page as plain HTML, and the interactive parts (the slide card decks, the home pipeline cards, the guided tour and the outreach directory) are React components rendered into that HTML at build time and brought to life in the browser. Without JavaScript every page still reads in full. The API is one Express app that reads MongoDB Atlas and takes the two contribution forms and the admin page. Addresses have no `.html`, so `about.html` is at `/about`. Pages in nav order:

- `index.html` Overview, the argument and the six-stage pipeline
- `before-the-classroom.html` Class before the CS classroom
- `who-gets-tracked-in.html` Tracking studies and the self-check
- `stage-1-offers.html` to `stage-6-hired.html` One page per pipeline stage
- `rollback.html` Timeline of the rollback since 2023
- `for-schools.html` Next steps, with links to `outreach.html`, `share.html` and `from-the-classroom.html`
- `sources.html` Methods, privacy, every figure and the full APA 7 bibliography
- `about.html` ColorStack and the author's reason for the project
- `walkthrough.html` Guided path for teachers and counselors

Data rule (Dec 13, 2026). Every figure is one of three kinds. Verified is a published number confirmed at its link. Proxy is a published number that measures something close, with a note naming what it measures instead. Estimate is calculated from published inputs with one stated assumption, shows an "Estimate" badge and lists its inputs. Proxies and estimates are never compared with the baseline. The only hidden figures are two ColorStack chapter tiles (e-board members and events) that wait for the author.

Real differences only (Dec 14, 2026). A figure that could only repeat the baseline, an earlier period or another stage is not shown. Where a public data file answers the question, the share is counted from it with every step in the notes. Where nothing does, that group type is left off the stage, and the card, the group panel, the pipeline table and the Methods page say in one line that no source reports it. Today that is only family income for fall 2024 at stage 4. The site has no estimates right now.

Guided tour. A first visit to `index.html` opens the tour. "Skip tour" closes it, and "Take the tour again" in every page footer restarts it.

Checks. `corepack pnpm build` builds the site. `corepack pnpm test:unit` runs the tests that need no database. `corepack pnpm placeholders` lists every placeholder still on the site. It now lists only the author's writing spots and the two hidden ColorStack tiles. With `-- --all` it also lists every estimate and proxy, and every group left off a stage because no source reports it.

## Author still needs to

These are writing tasks only the author can do. Nothing below asks for new research.

- Write the personal story on `index.html` ("Why this project").
- Write the three ColorStack sections on `about.html`.
- Supply the two hidden ColorStack chapter numbers in `data/about.json` (e-board members and events held). Members and industry partners now come from the chapter website.
- Write the author's note to teachers and counselors on `walkthrough.html`.
- Swap the Pugach paraphrase on the `next-paris` card in `data/readings.json` for a sentence from Chapter 7 in your own reading.
