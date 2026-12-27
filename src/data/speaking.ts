// Talks and workshops offered on the Speaking page.
export const talks = [
  {
    name: "AI agents in VS Code",
    audience: "Workshop for faculty and business teams",
    description: "Give an AI agent an old syllabus and a new calendar. You’ll compare the two files, review the changes and check whether the agent just scheduled a class on a holiday. Then we’ll use the same process to check a chart against its source data.",
    link: "/research/ai-pedagogy/",
    label: "Try the workshop exercises",
  },
  {
    name: "Which words stick?",
    audience: "Keynote for UX, editorial and product teams",
    description: "A button could say “help” or “assist.” How would you choose? We’ll look at experiments with pairs of words, then design a test that tells you what happens when readers see those words on your page.",
    link: "/research/sticky-words/",
    label: "Read about Sticky Words",
  },
  {
    name: "How much should a landing page say?",
    audience: "Talk or working session for marketing teams",
    description: "In two experiments, more visitors shared their email address on the shorter page. We’ll look at what stayed the same, what changed and how to run an A/B test that separates the effect of the text from the design of the form.",
    link: "/research/less-is-more/",
    label: "See the two landing pages",
  },
  {
    name: "Where did the missing orders go?",
    audience: "Live demo for business analytics instructors",
    description: "We’ll build a query in JeffreyDB, inspect the SQL and count the orders before and after a join. You’ll leave with an exercise students can run in a browser to explain why a plausible total can be wrong.",
    link: "/research/jeffreydb/",
    label: "Explore JeffreyDB",
  },
];

// Topics for interviews and panels.
export const questionTopics = [
  {
    title: "Word choice and AI",
    questions: "If an AI rewrites a button label, will people act on it? How would you test whether two synonyms work equally well?",
    link: "Sticky Words", href: "/research/sticky-words/",
  },
  {
    title: "AI agents at work",
    questions: "What can someone with no coding experience build with an agent? Who checks what it changed?",
    link: "The VS Code workshop", href: "/research/ai-pedagogy/#ai-agents-in-vs-code",
  },
  {
    title: "AI in the classroom",
    questions: "If a student can generate a database query in seconds, what should an exam measure? How can you tell if the answer makes sense?",
    link: "JeffreyDB in the classroom", href: "/research/jeffreydb/",
  },
  {
    title: "Forms, privacy and trust",
    questions: "When does extra information get in the way? How much will someone read before handing over an email address?",
    link: "Two landing page experiments", href: "/research/less-is-more/",
  },
  {
    title: "The language of the courts",
    questions: "What does a participant in a treatment court need to understand? How can a court check whether its instructions are clear?",
    link: "Words on Trial, a study in progress", href: "/research/words-on-trial/",
  },
];
