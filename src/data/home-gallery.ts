// The home gallery: the rotating gallery on the home page (src/components/HomeGallery.astro).
//
// To add a slide, add an entry below; slides show in this order.
// - image: the Cloudinary path after /image/upload/ (version and public ID), no transformations.
// - crop: optional Cloudinary crop applied first, for example "c_crop,x_0,y_590,w_1125,h_465".
// - alt: what the photo shows. kicker: a short label. title: the caption.
// - href and linkLabel: optional link to the page the photo belongs to.
// - youtubeId: for video slides, use a Cloudinary poster and a YouTube ID instead of href.
// Images are shown whole over a blurred copy of themselves, so portrait and landscape both work.

export interface HomeGallerySlide {
  image: string;
  crop?: string;
  alt: string;
  kicker: string;
  title: string;
  youtubeId?: string;
  href?: string;
  linkLabel?: string;
}

export const homeGallery: HomeGallerySlide[] = [
  {
    image: "v1795472673/PersonalSite/Blog/2023-05-23-commencement/ualbany-commencement-post.jpg",
    crop: "c_crop,x_0,y_590,w_1125,h_465",
    alt: "Nim Dvir in a doctoral cap, eyes shut and grinning, being hugged by Ella Yaari",
    kicker: "Commencement 2023",
    title: "A whole dissertation, and UAlbany's highlight reel went with the hug. Fair.",
    href: "/blog/commencement-2023/",
    linkLabel: "Read the post",
  },
  {
    image: "v1797087533/PersonalSite/Portfolio/research/jeffreydb/query-designer.png",
    alt: "JeffreyDB query designer, with fields and criteria chosen visually and the generated SQL beside them",
    kicker: "JeffreyDB, 2026",
    title: "A database I built for my students. Click a few fields, get the SQL. Then check it.",
    href: "/research/jeffreydb/",
    linkLabel: "About JeffreyDB",
  },
  {
    image: "v1795368162/PersonalSite/Interviews/W004-lady-gaga/lead-photo.jpg",
    alt: "Lady Gaga dancing in a diner in the Telephone music video",
    kicker: "Ynet interview · 2009",
    title: "Lady Gaga called from Tokyo. I reminded her we’d been at NYU together.",
    href: "/articles/lady-gaga/",
    linkLabel: "Read the interview",
  },
  {
    image: "v1795465092/PersonalSite/Portfolio/research/less-is-more/cover.jpg",
    alt: "Illustration of a person at a computer surrounded by charts and devices",
    kicker: "Research · Less Is More",
    title: "Would you leave your email address on the long page or the short one?",
    href: "/research/less-is-more/",
    linkLabel: "Read the study",
  },
  {
    image: "v1797088561/PersonalSite/Media/dictator-2012.jpg",
    alt: "Sacha Baron Cohen in costume at a bank of microphones in front of gold curtains",
    kicker: "Video · New York, 2012",
    title: "I went to a press conference with Sacha Baron Cohen. He came as the Dictator.",
    youtubeId: "-ZLoYBUchmI",
  },
  {
    image: "v1795472870/PersonalSite/Blog/2023-05-23-commencement/hooding.jpg",
    alt: "Nim Dvir in a doctoral gown on the UAlbany Commencement stage, being hooded as faculty in academic regalia stand around him",
    kicker: "Commencement 2023",
    title: "Velvet gown, gold piping, three bars on each sleeve, a hood going on. And sneakers.",
    href: "/blog/commencement-2023/",
    linkLabel: "Read the post",
  },
  {
    image: "v1795472277/PersonalSite/Interviews/W122-aaron-eckhart-yvonne-strahovski/ynet-video-frame-nim-dvir.jpg",
    alt: "Nim Dvir asking a question beside an I, Frankenstein poster, with a Ynet caption showing his name",
    kicker: "Ynet, 2014",
    title: "Interviewing Aaron Eckhart. I got a name strap; he got a poster.",
    href: "/articles/aaron-eckhart-yvonne-strahovski/",
    linkLabel: "Read the interview",
  },
  {
    image: "v1795465095/PersonalSite/Portfolio/teaching/lecture/lecture-hall.jpg",
    alt: "Nim Dvir teaching a large lecture class",
    kicker: "Teaching",
    title: "A full lecture hall at UAlbany. Voluntarily, as far as I know.",
    href: "/teaching/",
    linkLabel: "Teaching",
  },
  {
    image: "v1795368166/PersonalSite/Interviews/W186-ryan-gosling/lead-photo.jpg",
    alt: "Ryan Gosling in a plaid shirt, resting his chin on his hand",
    kicker: "Ynet interview · 2013",
    title: "Ryan Gosling had the first question. How was Israel’s motorcycle bandit doing?",
    href: "/articles/ryan-gosling/",
    linkLabel: "Read the interview",
  },
  {
    image: "v1797087536/PersonalSite/Portfolio/research/using-data-edition-2/cover.jpg",
    alt: "Cover of Using Data to Drive Business Performance, second edition, by Dr. Nimrod Dvir, with data points and tables flowing through a funnel into a rising arrow",
    kicker: "Textbook, 2026",
    title: "The second edition of my database textbook. The arrow only goes up, as is customary.",
    href: "/research/using-data-to-drive-business-performance/",
    linkLabel: "About the book",
  },
  {
    image: "v1763929039/PersonalSite/Interviews/W002-jim-carrey/lead-photo.jpg",
    alt: "Jim Carrey smiling in a black jacket against a white background",
    kicker: "Ynet interview · 2006",
    title: "Téa Leoni fit Sonny’s clothes perfectly. That left Jim Carrey as Cher.",
    href: "/articles/jim-carrey/",
    linkLabel: "Read the interview",
  },
  {
    image: "v1795472871/PersonalSite/Blog/2023-05-23-commencement/with-suraj-commuri.jpg",
    alt: "Nim Dvir in a purple doctoral gown and cap next to Suraj Commuri, in front of a wall of greenery and white flowers",
    kicker: "Commencement 2023",
    title: "My dissertation advisor, Suraj Commuri, already out of his robe. Mine stayed on.",
    href: "/blog/commencement-2023/",
    linkLabel: "Read the post",
  },
  {
    image: "v1797088557/PersonalSite/Media/profile-2016.jpg",
    crop: "c_crop,x_0,y_0,w_1280,h_604",
    alt: "Nim Dvir and three other panelists at the round table on Israeli television",
    kicker: "Video · Israeli TV, 2016",
    title: "On Profile, talking about Donald Trump. English subtitles included.",
    youtubeId: "0cPdG0gx3fM",
  },
  {
    image: "v1795474492/PersonalSite/Interviews/W106-sex-and-the-city-2/photo-by-nim-dvir-israeli-poster.jpg",
    alt: "The Israeli Sex and the City 2 poster, with a highlighted quote from Nim Dvir and Dana Darvinsky's review above Kristin Davis and Sarah Jessica Parker",
    kicker: "nrg, 2010",
    title: "My name, Sarah Jessica Parker and the word “sex,” on one poster. It should happen more often.",
    href: "/blog/sex-and-the-city-2-poster/",
    linkLabel: "Read the post",
  },
  {
    image: "v1797087529/PersonalSite/Portfolio/research/jeffreydb/relationships.png",
    alt: "JeffreyDB relationships view, with related tables joined by key lines",
    kicker: "JeffreyDB, 2026",
    title: "Four tables, three foreign keys.",
    href: "/research/jeffreydb/",
    linkLabel: "About JeffreyDB",
  },
  {
    image: "v1795368163/PersonalSite/Interviews/W006-rupaul/lead-photo.jpg",
    alt: "RuPaul in a white wig and an iridescent jacket",
    kicker: "Ynet interview · 2009",
    title: "RuPaul’s tip for false lashes? Cut them into four pieces.",
    href: "/articles/rupaul/",
    linkLabel: "Read the interview",
  },
  {
    image: "v1795465092/PersonalSite/Portfolio/research/sticky-words/dissertation-talk.jpg",
    alt: "Nim Dvir at the lectern with the Sticky Words dissertation title on two screens",
    kicker: "Research",
    title: "My dissertation, Sticky Words, on two screens at once. Subtle.",
    href: "/research/sticky-words/",
    linkLabel: "About the research",
  },
  {
    image: "v1795472872/PersonalSite/Blog/2023-05-23-commencement/photo-booth-with-the-dogs.jpg",
    alt: "Nim Dvir in doctoral regalia holding two Yorkshire terriers in a UAlbany Magazine photo booth that reads Congrats Grad",
    kicker: "Commencement 2023",
    title: "The sign says “One of the greats.” It was talking about the Yorkies.",
    href: "/blog/commencement-2023/",
    linkLabel: "Read the post",
  },
  {
    image: "v1795465094/PersonalSite/Portfolio/research/information-engagement/cover.jpg",
    alt: "Illustration of a phone with a feed of people, messages and reactions",
    kicker: "Research · Information Engagement",
    title: "You saw the post. You read it. At what point were you engaged?",
    href: "/research/information-engagement/",
    linkLabel: "Explore the research",
  },
  {
    image: "v1795379164/PersonalSite/Interviews/W052-jennifer-lopez/lead-photo.jpg",
    alt: "Jennifer Lopez in a black leather coat with her hair blowing in the wind",
    kicker: "Ynet interview · 2005",
    title: "Jennifer Lopez’s mother visited the set. She’d come to see Robert Redford.",
    href: "/articles/jennifer-lopez/",
    linkLabel: "Read the interview",
  },
  {
    image: "v1795474493/PersonalSite/Blog/2025-10-10-cehc-sign/cehc-sign.jpg",
    alt: "A CEHC sign with a large close-up of Nimrod Dvir, class of 2022, listing his PhD, his teaching internship and his job after graduating",
    kicker: "CEHC, 2025",
    title: "Class of ’22, now available in poster size.",
    href: "/blog/cehc-sign/",
    linkLabel: "Read the post",
  },
];
