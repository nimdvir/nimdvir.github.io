---
title: "Interactive Book Reader"
summary: "A web reader that turns a manuscript into a book people can search, run, practice and resume. I built it for my database textbook. Then I gave it Alice in Wonderland."
category: "Product Design"
role: "Concept, UX design, content and development"
year: "2026"
tags: ["Product Design", "UX", "Education", "Books"]
sortOrder: 0
featured: true
image: "/images/projects/interactive-reader/cover.webp"
imageAlt: "The interactive reader on a desktop screen, open at Chapter 1, and on a phone, showing an interactive figure"
projectType: "Independent project"
searchTitle: "Interactive Book Reader | UX Design Project by Nim Dvir"
searchDescription: "Try the interactive book reader Nim Dvir designed for his database textbook: search that forgives typos, live SQL, working figures and quizzes."
---

I designed and built this reader for [*Using Data to Drive Business Performance*](/research/using-data-to-drive-business-performance/), my database textbook. Students read, practice and check themselves on the same page, on a laptop or a phone, with nothing to install. You can [open the live reader](https://dbook.dimapub.com/book/ch01/introduction/1) and use the first chapters without an account.

Most of it has nothing to do with databases. Give the reader a manuscript and it builds the book around it: contents, page numbers, reading times, search and progress.

## The problem

A textbook asks a student to read in one place, practice in a second, take the quiz in a third and remember the page number in between. Every move is a chance to stop. I wanted one place where the explanation, the exercise and the answer sit together, and where a student who leaves can find the way back.

## What it does

| Feature | What readers get |
| --- | --- |
| Search | Definitions first, then examples and mentions. It tolerates typos and opens the exact passage. |
| Live practice | PostgreSQL running inside the page. Edit the query, run it, break it, reset it. |
| Interactive figures | Diagrams with controls, for ideas that need more than a caption. |
| Quizzes | An immediate answer, with the reason a wrong choice is wrong. |
| Progress | A button that continues where you left off. Without an account, your place stays in your browser. |
| Reading settings | Light, dark or system theme, three text sizes, line spacing, page width, focus mode and less animation. |
| Zoomable images | Large diagrams open full screen, where you can zoom and move around. |
| Access control | A free preview, sign-in and paid chapters. Locked text stays on the server until access is confirmed. |

In December 2026 the textbook edition holds 252 pages, 63 SQL exercises and 112 interactive figures, with more than 20,000 searchable passages.

<figure class="inline-figure phone-row">
<img src="/images/projects/interactive-reader/phone-1.webp" alt="The opening of Chapter 1 on a phone" width="780" height="1688" loading="lazy" decoding="async" />
<img src="/images/projects/interactive-reader/phone-2.webp" alt="An interactive figure on a phone, stacked to fit the narrow screen" width="780" height="1688" loading="lazy" decoding="async" />
<img src="/images/projects/interactive-reader/phone-3.webp" alt="Search results for KPI on a phone" width="780" height="1688" loading="lazy" decoding="async" />
<figcaption>A chapter opening, a working figure and a search for “kpi” on a phone. No pinching.</figcaption>
</figure>

## How I designed it

**I started with students.** The first version of the book went to a small group in summer 2026, and the second to about 500 students that fall. Their feedback changed the interface. The numbered page tabs used to hide their titles until you hovered over them, so now the current tab shows its title. Worked examples used to give the answer away. Now it stays folded until you’ve had a try.

**Then I wrote the rules down.** The visual language is documented as 54 elements, including definitions, callouts, tables, business cases and questions. Color, type, spacing and motion come from one file, so a change made once reaches every page.

**Then I fixed what reading exposed.** Some pages slid sideways on a phone. Some text needed more contrast. The heading that stays in view as you scroll was revised at least five times in two days, which is a lot of attention for something nobody should notice.

**I checked it by machine too.** Automated tests cover search, the SQL exercises, reading position and access to locked chapters. In a December 2026 scan of three public pages, axe found no violations of its WCAG 2.2 A and AA rules at phone width. On desktop it found one, the label on the search button. A scan covers only part of accessibility, so it’s a start, not a certificate.

## Can it hold another book?

For this page, a test copy of the reader was given two chapters of *Alice’s Adventures in Wonderland*, a few glossary entries and a short quiz. The contents, page numbers, reading times, search and answer checking all worked from the new text. It’s the last tab in the walkthrough above.

The textbook left fingerprints. Alice’s central question still arrives as a SQL query, and her quiz still mentions Brightspace. A new book needs its own title, artwork, labels and activities. The reading, search, quizzes, settings and progress are already there.

That makes it a good starting point for textbooks, course readers, training manuals and handbooks: anything people need to read, use and return to.

## See it or use it

- [Read the first chapters](https://dbook.dimapub.com/book/ch01/introduction/1) in the live reader.
- [Write to me about your book](/contact/) if you have a manuscript that should do more than sit in a PDF.
- [See JeffreyDB](/research/jeffreydb/), the visual database that goes with the textbook.
