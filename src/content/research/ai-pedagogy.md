---
title: "AI in Teaching and Learning"
year: '2026'
subtitle: 'Current research expansion'
category: 'Teaching and Learning'
status: "Research in preparation"
tags: ['AI Literacy', 'Teaching', 'Digital Citizenship']
summary: "A faculty guide to using AI agents in VS Code for syllabi, lesson plans and data analysis, followed by my research questions about student learning."
image: "/images/research/academic-agents.webp"
imageAlt: "A code editor beside a lesson handout with a bar chart"
featured: false
sortOrder: 8
researchAreas: ['AI literacy', 'Curriculum design', 'Responsible use']
methods: ['Course design', 'Classroom observation', 'Student feedback analysis']
highlightLabel: "Workshop takeaway"
highlight: "At the October 2026 Cengage Computing Experience workshop, I used VS Code to show faculty how to check an AI agent’s work. The examples cover a syllabus, a lesson plan and a data analysis."
searchTitle: "AI Agents in VS Code for Teaching and Academic Work"
---

## AI agents in VS Code

An AI agent can read a folder, change a file and run a check. For academic work, I start with a copy of the source, tell the agent which facts to preserve and decide how I’ll check the result. I used this approach at the Cengage Computing Experience workshop in October 2026.

[Session recap](https://nimdvir.com/cce-2026/live.html) · [Workshop repository](https://github.com/nimdvir/cce-2026) · [Setup guide](https://nimdvir.com/cce-2026/explanation.html#setup)

### 1. Update a syllabus

Open a folder in VS Code with a copy of the old syllabus and a short file of confirmed changes. In the agent chat, ask for a plan before it edits anything.

> Compare the syllabus with the new schedule. List every date, room and lab that needs to change. Flag missing information. Save the revision as a separate file and leave the grading policy intact.

Compare the two versions side by side. Check the first class, holidays and final assignment against the official calendar. A date can fall on the right weekday and still be a holiday. [Syllabus walkthrough](https://nimdvir.com/cce-2026/examples/syllabus/index.html).

### 2. Prepare a database lesson

Start with a small table of fictional customer orders. Ask the agent to put the same customer on two orders, then change the address on just one.

> Build a five-slide demonstration of the problem. Ask students which address is correct before introducing separate customer and order tables. Finish with a query that joins the tables.

Run the query in [JeffreyDB](/research/jeffreydb/). Count the orders before and after the join. If an order disappears or appears twice, check the keys before using the example in class.

### 3. Check an attendance chart

Use a file with one row per meeting and an aggregate count. Leave student names, identifiers and grades out of the folder.

> Plot attendance by meeting. Mark missing counts as missing. Give three observations, identify the rows behind each one and save the script alongside the chart.

Check the largest and smallest counts against the source. A canceled class and a meeting with zero attendees are different observations. [Data analysis walkthrough](https://nimdvir.com/cce-2026/examples/data-analysis/index.html).

### What should I keep after the session?

Keep the source, your instructions, the revised file and a short record of what you verified. The [workshop examples](https://nimdvir.com/cce-2026/examples.html) show the prompts and results for four projects, including the presentation website itself.

## Research questions

How does AI-assisted summarization affect student learning? How might AI tools be used in academic advising? These questions are part of research I’m preparing alongside my teaching.

## Current stage

The studies listed in my September 2026 CV cover ChatGPT-assisted summarization, AI-enabled academic advising, information technology and product design teaching in MBA programs, and engagement in large STEM courses. They are in preparation; this page does not report findings.

## Related teaching

The [Teaching page](/teaching/#courseware) links to my courseware and describes the assignments and courses informing this work.
