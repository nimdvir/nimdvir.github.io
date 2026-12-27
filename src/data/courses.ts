// Courses on the Teaching page: code, title, context, description.
import { tagSlug } from "../utils/tags";

const graduateRows = [
  [
    "BITM 522",
    "Managing Information Technology",
    "University at Albany · MBA · Online and in person",
    "Teams act as the business school’s IT department. They interview the people who will use a system, build a prototype and deploy a working version. Along the way, they weigh the costs, risks and benefits of the project.",
  ],
  [
    "INF 501",
    "Case Studies in Digital Citizenship",
    "University at Albany · Online",
    "Graduate students investigate a case involving digital rights and responsibilities, from surveillance to the use of AI agents. Their papers explain why they chose a particular theory and research method, examine competing explanations and show what the case tells us about a wider problem.",
  ],
  [
    "BITM 691",
    "Field Study in Information Systems and Business Analytics",
    "University at Albany · Graduate fieldwork",
    "Students work with a business or nonprofit on an information systems or analytics project. Under faculty supervision, they apply the methods they’ve studied to a problem the organization faces.",
  ],
  [
    "INFO 646",
    "Digital Product Design (Advanced UX)",
    "Pratt Institute · In person",
    "Students investigate a design problem, test their assumptions with users and turn their findings into wireframes. They build and test a prototype for three screen sizes and explain their design decisions to the people involved in the project.",
  ],
  [
    "INFO 642",
    "Content Strategy",
    "Pratt Institute · In person",
    "Students audit an existing product’s content against what its users need and what the organization wants to accomplish. They then develop a strategy for creating, publishing and maintaining content across channels.",
  ],
];
const undergraduateRows = [
  [
    "BITM 330",
    "Improving Business Performance with Information Technologies",
    "University at Albany · Online and in person · Over 150 students in large lectures",
    "Students turn a business problem into a relational database. They decide what belongs in each table, connect the tables with keys and use normalization to reduce duplication. In labs and projects, they build applications in Microsoft Access and write SQL queries to answer business questions.",
  ],
  [
    "INF 401",
    "Case Studies in Digital Citizenship",
    "University at Albany · Online",
    "Who decides what shows up in your feed? Students study cases involving recommendation systems, deepfakes, privacy and access to technology. They use public evidence to build a case study about the rights and responsibilities of individuals, platforms and institutions.",
  ],
  [
    "BITM 434 / ISBA 434",
    "Business Analytics Practicum",
    "University at Albany · Client projects",
    "Teams work with a client and a faculty mentor to identify a decision the client needs to make. They analyze the organization’s data, build a prototype when the project calls for one and present their recommendations to the client.",
  ],
  [
    "INF 495",
    "Special Topics in Research, Applied and Experiential Learning",
    "University at Albany · Online",
    "In the e-commerce section I taught, students developed an online business from an initial idea through market research, visual design and prototyping. They presented a business plan and completed Google Ads certifications.",
  ],
  [
    "INF 462 / 562",
    "Current Technologies in Web Design",
    "SUNY Online · Undergraduate and graduate",
    "Students build and present web projects using techniques for both web and mobile applications. They practice agile development and test-driven development as they move from a prototype to working software.",
  ],
  [
    "INF 108",
    "Programming for Problem Solving (Introduction to Python)",
    "University at Albany and SUNY Online · Online and in person",
    "Students start with an everyday problem and break it into steps a computer can follow. They write Python programs using conditions, loops and data structures. No previous programming experience is required.",
  ],
  [
    "INF 308",
    "Programming for Informatics (Advanced Python)",
    "University at Albany · Online and in person",
    "Students choose algorithms and data structures for more complex problems, then write, modify and explain their Python programs. The course covers object-oriented design, user interfaces, databases, networking and security.",
  ],
  [
    "INF 496",
    "E-Commerce and E-Business Principles and Technologies",
    "University at Albany · Online",
    "Students research a market and its potential customers, define an online product and design the user experience. Their business plan connects those decisions to technology, content, marketing and ways to measure results.",
  ],
  [
    "INF 200",
    "Research Methods for Informatics",
    "University at Albany · Online and in person",
    "Students turn a research question into a study plan. They review the literature, choose how to collect data, analyze qualitative and quantitative evidence, and present their findings. They also evaluate published studies and consider the ethics of research with people.",
  ],
  [
    "INF 100",
    "Information in the 21st Century",
    "University at Albany · Online",
    "Students look for information in libraries, news coverage and online sources. They compare what they find, decide which sources they can trust and explain their reasoning in presentations and group work.",
  ],
  [
    "",
    "E-Commerce Principles and Technologies",
    "Academic College of Tel Aviv-Yaffo · In person",
    "Students analyze an existing online business and recommend changes. In teams, they develop a plan for a new venture, choosing a business model, the technology to support it and a way to reach customers.",
  ],
  [
    "",
    "Database Design and Management",
    "Academic College of Tel Aviv-Yaffo · Lab instructor",
    "I taught the lab for this course on relational databases. Students practice turning a conceptual model into tables, normalizing the design and writing SQL. The course also covers relational algebra, indexes and query optimization.",
  ],
];

export interface Course {
  id: string;
  code: string;
  title: string;
  context: string;
  description: string;
}
const course = ([code, title, context, description]: string[]): Course => ({
  id: `course-${tagSlug(`${code} ${title}`)}`,
  code,
  title,
  context,
  description,
});
export const graduate = graduateRows.map(course);
export const undergraduate = undergraduateRows.map(course);
export const courses = [...graduate, ...undergraduate];
