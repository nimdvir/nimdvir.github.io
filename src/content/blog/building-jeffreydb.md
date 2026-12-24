---
title: "I built a database. It's named after a chameleon."
date: "2026-12-11"
searchTitle: "How JeffreyDB Teaches SQL in the Browser | Nim Dvir"
searchDescription: "Nim Dvir built JeffreyDB so students can draw relationships and build queries on a Mac or PC. Each click reveals the PostgreSQL behind the visual design."
summary: "JeffreyDB is a database that runs in the browser and shows students the SQL behind every click."
tags: ["Teaching", "Databases", "Design"]
draft: false
image: "https://res.cloudinary.com/dkndq6lyz/image/upload/f_auto,q_auto,w_1600,c_limit/v1797087533/PersonalSite/Portfolio/research/jeffreydb/query-designer.png"
imageAlt: "JeffreyDB query designer: fields and criteria chosen visually, with the generated SQL beside them"
imageCaption: "The query designer. Click the fields, and the SQL appears on the right, where it can be checked."
cardImage: "https://res.cloudinary.com/dkndq6lyz/image/upload/f_auto,q_auto,w_720,h_450,c_pad,b_white/v1797043124/database-book-v2/General/nim-jeffrey-sql-pair-coding.svg"
---

Microsoft Access is still the tool many business database courses are built around. It runs only on Windows. Students with a Mac get a workaround, a lab computer or an apology.

So I built [JeffreyDB](https://jdb.dimapub.com/). JDB, to its friends.

## The technical side

JDB is a full relational database that runs inside a browser tab. No installation, no server, no sign-up. Under the hood it's PostgreSQL, compiled to run in the browser, which still strikes me as slightly unreasonable.

Students create tables, draw relationships and build queries by clicking, much as they would in Access. The difference is that the SQL behind each action appears right next to it. JDB also does forms, reports and saved workflows, and it imports spreadsheets, SQL scripts and Access files (and exports them back out). There's a demo music catalogue with real artists in it, a more motivating dataset than "Table1."

Before anything ships, more than 400 automated tests have to pass. Not bad for a side project.

<figure class="inline-figure shot-figure">
<img src="https://res.cloudinary.com/dkndq6lyz/image/upload/f_auto,q_auto,w_1400,c_limit/v1797087497/PersonalSite/Portfolio/research/jeffreydb/table-designer.png" alt="JeffreyDB table designer: defining fields and keys, with the SQL that creates the table" width="1440" height="900" loading="lazy" decoding="async" />
<figcaption>Designing a table. The SQL writes itself, and then it waits to be read.</figcaption>
</figure>

## The teaching side

JDB is the companion database for my textbook, whose [second edition](/blog/database-book-second-edition/) just came out. The idea is simple: students can stay in the visual tools while they learn, and look at the SQL whenever they're ready.

Graphical tools make it easy to get the right answer without knowing why it's right. Putting the SQL on the screen, next to the click that produced it, is meant to close that gap.

<figure class="inline-figure shot-figure">
<img src="https://res.cloudinary.com/dkndq6lyz/image/upload/f_auto,q_auto,w_1400,c_limit/v1797087529/PersonalSite/Portfolio/research/jeffreydb/relationships.png" alt="JeffreyDB relationships view: related tables connected by key lines" width="1440" height="900" loading="lazy" decoding="async" />
<figcaption>Relationships, drawn as lines between tables. Less romantic than it sounds.</figcaption>
</figure>

## The research side

"Meant to" is doing a lot of work in that last sentence. It's a hypothesis, so I'm planning to test it.

The study will compare students who practice with the SQL visible to students who use the same tools without it. Then both groups write SQL on their own, on a database they haven't seen. Seeing the SQL could help. It could also become a crutch. That's why it needs a study.

It's still at the protocol stage: no data yet, and no conclusions. The design, the theory and the prior work are on the [research page](/research/jeffreydb/).

## About the name

Jeffrey is the book's chameleon. He now has a database, which is more than most chameleons can say.

<div class="anim-rotator" role="group" aria-label="Animated illustrations of Nim Dvir and Jeffrey the chameleon, shown in turn">
<img src="https://res.cloudinary.com/dkndq6lyz/image/upload/v1797043124/database-book-v2/General/nim-jeffrey-sql-pair-coding.svg" alt="Nim Dvir and Jeffrey the chameleon pair-coding a SQL query on a laptop" width="500" height="486" loading="lazy" decoding="async" />
<img src="https://res.cloudinary.com/dkndq6lyz/image/upload/v1797043127/database-book-v2/General/nim-jeffrey-erd-whiteboard.svg" alt="Nim Dvir and Jeffrey linking Students and Courses on an entity-relationship whiteboard" width="500" height="515" loading="lazy" decoding="async" />
<img src="https://res.cloudinary.com/dkndq6lyz/image/upload/v1797043129/database-book-v2/General/nim-jeffrey-database-keys.svg" alt="Nim Dvir and Jeffrey unlocking a glowing database stack with a primary key" width="500" height="488" loading="lazy" decoding="async" />
<img src="https://res.cloudinary.com/dkndq6lyz/image/upload/v1797043132/database-book-v2/General/nim-jeffrey-analytics-dashboard.svg" alt="Nim Dvir and Jeffrey watching an analytics dashboard chart climb" width="500" height="548" loading="lazy" decoding="async" />
</div>
<p class="anim-caption">Jeffrey and me, taking turns: SQL, a whiteboard, a primary key, a chart going the right way.</p>

JDB also runs on Windows. No hard feelings.
