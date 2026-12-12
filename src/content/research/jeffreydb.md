---
title: "JeffreyDB (JDB)"
year: '2026'
subtitle: 'A visual database that shows its SQL'
category: 'Educational technology'
status: "Tool online · study at protocol stage"
tags: ['Databases', 'Education', 'HCI', 'Experimentation']
summary: "JeffreyDB is a free, browser-based SQL learning tool for business students. Its visual query builder shows the PostgreSQL behind each query."
image: 'https://res.cloudinary.com/dkndq6lyz/image/upload/f_auto,q_auto,w_1600,c_limit/v1797087533/PersonalSite/Portfolio/research/jeffreydb/query-designer.png'
imageAlt: 'JeffreyDB query designer: fields and criteria chosen visually, with the generated SQL beside them'
cardImage: 'https://res.cloudinary.com/dkndq6lyz/image/upload/f_auto,q_auto,w_800,h_450,c_fill,g_north/v1797087533/PersonalSite/Portfolio/research/jeffreydb/query-designer.png'
featured: true
sortOrder: 1
researchAreas: ['Database education', 'Multiple representations', 'Human-computer interaction']
methods: ['Design science', 'Software development', 'Randomized experiment (planned)']
highlightLabel: "What students can test"
highlight: "Students can build a query visually, inspect the PostgreSQL beside it and see what changes when they edit a condition. The tool is available now. A study of how it affects learning is still in preparation."
searchTitle: "JeffreyDB | Visual SQL Query Builder for Business Students"
---

[JeffreyDB](https://jdb.dimapub.com/) (JDB) is a visual relational database that runs entirely in the browser. Students create tables, connect relationships and build queries with graphical tools, and the PostgreSQL behind each supported operation appears beside them. I built it as the companion database for my textbook, [*Using Data to Drive Business Performance*](/research/using-data-to-drive-business-performance/), and as the platform for a study of how students learn SQL.

The project has three sides: the software, its use in teaching, and the research it makes possible. A shorter and less formal account is on the blog: [I built a database. It's named after a chameleon.](/blog/building-jeffreydb/)

<div class="anim-rotator" role="group" aria-label="Animated illustrations of Nim Dvir and Jeffrey the chameleon, shown in turn">
<img src="https://res.cloudinary.com/dkndq6lyz/image/upload/v1797043124/database-book-v2/General/nim-jeffrey-sql-pair-coding.svg" alt="Nim Dvir and Jeffrey the chameleon pair-coding a SQL query on a laptop" width="500" height="486" loading="lazy" decoding="async" />
<img src="https://res.cloudinary.com/dkndq6lyz/image/upload/v1797043127/database-book-v2/General/nim-jeffrey-erd-whiteboard.svg" alt="Nim Dvir and Jeffrey linking Students and Courses on an entity-relationship whiteboard" width="500" height="515" loading="lazy" decoding="async" />
<img src="https://res.cloudinary.com/dkndq6lyz/image/upload/v1797043129/database-book-v2/General/nim-jeffrey-database-keys.svg" alt="Nim Dvir and Jeffrey unlocking a glowing database stack with a primary key" width="500" height="488" loading="lazy" decoding="async" />
<img src="https://res.cloudinary.com/dkndq6lyz/image/upload/v1797043132/database-book-v2/General/nim-jeffrey-analytics-dashboard.svg" alt="Nim Dvir and Jeffrey watching an analytics dashboard chart climb" width="500" height="548" loading="lazy" decoding="async" />
</div>
<p class="anim-caption">Jeffrey, the book's chameleon, and me: pair-coding, drawing relationships, holding the key and watching the chart climb.</p>

## Technical design

JDB runs PostgreSQL inside the browser through PGlite, a WebAssembly build of PostgreSQL. There is no installation, no database server and no sign-up; each database opens in its own window and stays in the browser's local storage, and users can export a portable copy. The main components are:

| Component | What it does |
| --- | --- |
| Table design | Fields, data types, keys and constraints, with the `CREATE TABLE` statement shown as the table is built |
| Relationships | Interactive diagrams for connecting tables and exploring a schema |
| Visual queries | Joins, filters, calculated fields and summaries, saved for reuse; the generated SQL runs in the in-browser database |
| SQL side by side | The generated PostgreSQL, a text editor for writing statements directly, and an exportable SQL history |
| Forms and reports | Data-entry forms, and reports from query results that can be printed or saved as PDF |
| Automation | Saved workflows that run queries and supported operations in sequence |
| Import and export | CSV and TSV, Excel, SQL scripts and Microsoft Access databases in; project backups, portable SQL and supported Access objects out |

Two demo databases, a music catalogue and a sample store, open as fresh copies each time. Releases are checked against an automated suite of more than 400 tests.

<figure class="inline-figure shot-figure">
<img src="https://res.cloudinary.com/dkndq6lyz/image/upload/f_auto,q_auto,w_1400,c_limit/v1797087497/PersonalSite/Portfolio/research/jeffreydb/table-designer.png" alt="JeffreyDB table designer: defining fields and keys, with the SQL that creates the table" width="1440" height="900" loading="lazy" decoding="async" />
<figcaption>Table design: fields and keys on one side, the statement that creates them on the other.</figcaption>
</figure>

<figure class="inline-figure shot-figure">
<img src="https://res.cloudinary.com/dkndq6lyz/image/upload/f_auto,q_auto,w_1400,c_limit/v1797087529/PersonalSite/Portfolio/research/jeffreydb/relationships.png" alt="JeffreyDB relationships view: related tables connected by key lines" width="1440" height="900" loading="lazy" decoding="async" />
<figcaption>Relationships: how the tables in a schema connect.</figcaption>
</figure>

<figure class="inline-figure shot-figure">
<img src="https://res.cloudinary.com/dkndq6lyz/image/upload/f_auto,q_auto,w_1400,c_limit/v1797087533/PersonalSite/Portfolio/research/jeffreydb/query-designer.png" alt="JeffreyDB query designer: choosing fields and criteria visually, with the generated SQL" width="1440" height="900" loading="lazy" decoding="async" />
<figcaption>Visual queries: fields and criteria chosen by clicking, with the generated SQL beside them.</figcaption>
</figure>

These screenshots show the Sample store demo in JeffreyDB.

## Teaching design

Business database courses still rely heavily on Microsoft Access: in the syllabus study behind the textbook, Access was named in 47% of the 19 closest business-database and business-core courses. Access runs only on Windows. JDB keeps the way of working those courses expect (tables, relationship diagrams, a query designer, forms and reports) and moves it to a browser that runs on any laptop.

It also adds what a graphical tool usually hides. A student can build a correct query in a visual designer without knowing what the query does. Showing the SQL next to each visual action is meant to connect the two: students can stay with the visual tools while they learn, and read or write the SQL when they are ready. JDB is the textbook's companion database.

## Questions from instructors

### How does JeffreyDB compare with Microsoft Access and DB Browser for SQLite?

Access users will recognize the table designer, relationships, forms and reports. JeffreyDB runs PostgreSQL in the browser. DB Browser for SQLite is a desktop application for working with SQLite files. If students need to submit an Access application or a SQLite file, plan the final exercise in the required application. SQL dialects and file formats differ.

### What can I try in the first ten minutes?

Open the [Sample store demo](https://jdb.dimapub.com/). Ask students to choose two fields and predict which records a filter will keep. Have them build the query visually, find the condition in the generated `WHERE` clause and change one value. Before they run it again, ask which rows should disappear.

### How do students submit their work?

The database stays in that browser. Students can export the SQL history for review or save a project backup to continue on a different computer. Have them make a backup before clearing browser data.

## Research

### Question

Does showing executable SQL during matched graphical practice change students' later ability to write SQL on their own, on a schema they have not seen? The hypothesis is two-sided: the visible SQL could help, by linking the two representations, or hurt, by adding load or inviting students to lean on it.

### Framing

The primary framework is Ainsworth's (2006) account of learning with multiple representations. Competing predictions come from cognitive load theory (Sweller, 1988), the expertise reversal effect (Kalyuga et al., 2003) and the distinction between performance during practice and durable learning (Soderstrom & Bjork, 2015). Related work on cognitive offloading (Risko & Gilbert, 2016) and the assistance dilemma (Koedinger & Aleven, 2007) informs the design. The software itself is developed as a design science artifact (Hevner et al., 2004).

### Prior work

A purposive review of 47 records found related tools but few controlled tests of this question:

- **SQL in Steps** is the closest predecessor. In a randomized classroom study (N = 101), only 25% completed the final assessment, and the comparison of improvement rested on five active users [1, 2].
- **SQLVis**, a visualization of query structure, was associated with more correct queries in fewer attempts in a small study [3].
- **SQL Puzzles**, which has learners assemble query fragments, produced larger learning gains than text-entry practice [4].
- **Worked examples** for SQL showed no significant between-condition pre/post differences [5].
- **Block-based programming** gave early gains but no difference in achievement after ten weeks of text-based Java [6, 7].
- Work on **AI assistance** suggests that unguarded help can lift performance during practice while weakening later independent work [8], and that people often do not engage cognitively with AI output [9].

### Planned design

The planned study is a two-arm randomized comparison. Both groups practice with the same visual query builder; one sees the generated SQL, and the other sees an equal blank space. Allocation is concealed and scoring is masked. The primary outcome is a short, text-only SQL test on an unfamiliar schema. Secondary outcomes include a parallel test about two weeks later, self-reported effort and confidence, and error types. A small volunteer pilot will come first, after institutional review.

### Status

The study is at the protocol stage. No participant data have been collected, and this page reports no findings. Three publication tracks are under consideration: one on educational effectiveness, one on interaction design, and one on JDB as infrastructure for database teaching.

## Limitations and disclosures

The planned test covers near transfer on a narrow family of queries: joins, filters and aggregates. SQL on the screen does not show that students read or understood it. Participation will be voluntary, and students can practice SQL elsewhere. I am the instructor, the developer and the investigator; concealed allocation and masked scoring are there to limit that bias. No claims about effectiveness will be made before the data exist.

## References

1. Garner (2016). [*Easing access to relational databases*](https://eprints.lancs.ac.uk/id/eprint/81170) [Doctoral thesis, Lancaster University].
2. Garner and Mariani (2015). Learning SQL in steps. *Journal of Systemics, Cybernetics and Informatics, 13*(4).
3. Miedema and Fletcher (2021). SQLVis. *IEEE Symposium on Visual Languages and Human-Centric Computing*. [https://doi.org/10.1109/vl/hcc51201.2021.9576431](https://doi.org/10.1109/vl/hcc51201.2021.9576431)
4. Wu and Ericson (2024). SQL Puzzles. *CHI Conference on Human Factors in Computing Systems*. [https://doi.org/10.1145/3613904.3641910](https://doi.org/10.1145/3613904.3641910)
5. Akhüseyinoğlu et al. (2022). A study of worked examples for SQL programming. *ITiCSE*. [https://doi.org/10.1145/3502718.3524813](https://doi.org/10.1145/3502718.3524813)
6. Weintrop and Wilensky (2017). *ACM Transactions on Computing Education*. [https://doi.org/10.1145/3089799](https://doi.org/10.1145/3089799)
7. Weintrop and Wilensky (2019). *Computers & Education*. [https://doi.org/10.1016/j.compedu.2019.103646](https://doi.org/10.1016/j.compedu.2019.103646)
8. Bastani et al. (2025). Generative AI without guardrails can harm learning. *PNAS, 122*(26). [https://doi.org/10.1073/pnas.2422633122](https://doi.org/10.1073/pnas.2422633122)
9. Gajos and Mamykina (2022). Do people engage cognitively with AI? *ACM IUI*. [https://doi.org/10.1145/3490099.3511138](https://doi.org/10.1145/3490099.3511138)
