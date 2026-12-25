export type CategoryId = 'ai' | 'cyber' | 'health' | 'space' | 'world';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  tagline: string;
  badgeClass: string;
  dotClass: string;
  borderAccentClass: string;
}

export interface NewsItem {
  id: string;
  category: CategoryId;
  title: string;
  summary: string;
  keyTakeaways: string[];
  sourceName: string;
  sourceUrl: string;
  publishedAt: string;
  publishedAtIso?: string;
  readTime: string;
  impactLabel: string;
  featured?: boolean;
  weightage?: 'high' | 'standard';
  pinnedUntil?: string;
}

export interface DailyEdition {
  dateLabel: string;
  editionNumber: string;
  updatedAt: string;
  items: NewsItem[];
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'ai',
    label: 'AI Developments',
    shortLabel: 'AI',
    tagline: 'Frontier models, robotics, policy & research',
    badgeClass:
      'bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300',
    dotClass: 'bg-violet-500',
    borderAccentClass: 'bg-violet-500',
  },
  {
    id: 'cyber',
    label: 'Cyber Threats & Security',
    shortLabel: 'Cyber',
    tagline: 'Zero-days, CISA alerts, encryption & defense',
    badgeClass:
      'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
    dotClass: 'bg-rose-500',
    borderAccentClass: 'bg-rose-500',
  },
  {
    id: 'health',
    label: 'Health & Fitness',
    shortLabel: 'Health',
    tagline: 'Longevity, clinical studies & exercise science',
    badgeClass:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
    dotClass: 'bg-emerald-500',
    borderAccentClass: 'bg-emerald-500',
  },
  {
    id: 'space',
    label: 'Space',
    shortLabel: 'Space',
    tagline: 'Launches, ISS missions & deep-space astronomy',
    badgeClass:
      'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
    dotClass: 'bg-sky-500',
    borderAccentClass: 'bg-sky-500',
  },
  {
    id: 'world',
    label: 'World News',
    shortLabel: 'World',
    tagline: 'Global diplomacy, maritime security & policy',
    badgeClass:
      'bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300',
    dotClass: 'bg-amber-500',
    borderAccentClass: 'bg-amber-500',
  },
];

/**
 * DAILY EDITION DATA
 * Update this object each day to publish fresh headlines across all 5 categories.
 */
export const DAILY_EDITION: DailyEdition = {
  "dateLabel": "Friday, December 25, 2026",
  "editionNumber": "Edition #359",
  "updatedAt": "Updated 7:33 PM IST",
  "items": [
    {
      "id": "ai-ebf483e09d",
      "category": "ai",
      "title": "What Language Model Agents Can Infer from the Weights of DNA and Protein Models",
      "summary": "Recent work reports that language-model agents can infer properties of neural networks directly from their weights. For biological sequence models, we are often interested in what a model learned from its training...",
      "keyTakeaways": [],
      "sourceName": "arXiv AI",
      "sourceUrl": "https://arxiv.org/abs/2612.39780",
      "publishedAt": "Dec 25, 2026",
      "publishedAtIso": "2026-12-25T05:00:00.000Z",
      "readTime": "2 min brief",
      "impactLabel": "AI Research",
      "weightage": "standard"
    },
    {
      "id": "ai-9a5f53fba6",
      "category": "ai",
      "title": "Linear-Attention Transformers Are Turing Complete: A Machine-Checked Proof in Lean 4",
      "summary": "Linear attention replaces the softmax of a transformer with a dot product, so the whole past fits in a fixed-size state matrix. Recent production models use it in most of their layers. We ask whether such a model can...",
      "keyTakeaways": [],
      "sourceName": "arXiv Machine Learning",
      "sourceUrl": "https://arxiv.org/abs/2612.39772",
      "publishedAt": "Dec 25, 2026",
      "publishedAtIso": "2026-12-25T05:00:00.000Z",
      "readTime": "2 min brief",
      "impactLabel": "AI Research",
      "weightage": "standard"
    },
    {
      "id": "ai-1e12594fb3",
      "category": "ai",
      "title": "PeerEval: An Open Toolkit and Leaderboard for Ranking LLMs by Peer Review",
      "summary": "Large language models (LLMs) are increasingly evaluated by other LLMs, but a single judge brings its own preferences into the ranking, including a strong preference for its own answers. We present PeerEval, an open...",
      "keyTakeaways": [],
      "sourceName": "arXiv Language & AI",
      "sourceUrl": "https://arxiv.org/abs/2612.39779",
      "publishedAt": "Dec 25, 2026",
      "publishedAtIso": "2026-12-25T05:00:00.000Z",
      "readTime": "2 min brief",
      "impactLabel": "AI Research",
      "weightage": "standard"
    },
    {
      "id": "cyber-c231f62fa3",
      "category": "cyber",
      "title": "CISA Adds Four Known Exploited Vulnerabilities to Catalog",
      "summary": "CISA has added four new vulnerabilities to its Known Exploited Vulnerabilities (KEV) Catalog, based on evidence of active exploitation. CVE-2026-125615 Six Apart Movable Type OS Command Injection Vulnerability...",
      "keyTakeaways": [],
      "sourceName": "CISA Advisories",
      "sourceUrl": "https://www.cisa.gov/news-events/alerts/2026/12/23/cisa-adds-four-known-exploited-vulnerabilities-catalog",
      "publishedAt": "Dec 23, 2026",
      "publishedAtIso": "2026-12-23T12:00:00.000Z",
      "readTime": "2 min brief",
      "impactLabel": "Lead Story",
      "weightage": "standard",
      "featured": true
    },
    {
      "id": "cyber-89b936b119",
      "category": "cyber",
      "title": "Supporting the UK through the migration to post-quantum cryptography",
      "summary": "How the NCSC will help organisations renew focus on PQC migration.",
      "keyTakeaways": [],
      "sourceName": "UK NCSC",
      "sourceUrl": "https://www.ncsc.gov.uk/blogs/supporting-the-uk-through-the-migration-to-post-quantum-cryptography",
      "publishedAt": "Dec 16, 2026",
      "publishedAtIso": "2026-12-16T12:00:00.000Z",
      "readTime": "2 min brief",
      "impactLabel": "Gov Advisory",
      "weightage": "standard"
    },
    {
      "id": "cyber-a05aa314a3",
      "category": "cyber",
      "title": "CISA Adds Two Known Exploited Vulnerabilities to Catalog",
      "summary": "CISA has added two new vulnerabilities to its Known Exploited Vulnerabilities (KEV) Catalog, based on evidence of active exploitation. CVE-2026-138442 ServiceNow AI Platform Unsafe Reflection Vulnerability...",
      "keyTakeaways": [],
      "sourceName": "CISA Advisories",
      "sourceUrl": "https://www.cisa.gov/news-events/alerts/2026/12/22/cisa-adds-two-known-exploited-vulnerabilities-catalog",
      "publishedAt": "Dec 22, 2026",
      "publishedAtIso": "2026-12-22T12:00:00.000Z",
      "readTime": "2 min brief",
      "impactLabel": "Gov Advisory",
      "weightage": "standard"
    },
    {
      "id": "health-a02b754497",
      "category": "health",
      "title": "The effects of physical activity calorie equivalent labelling on hot beverage vending machine transactions in consumers: A stepped-wedge cluster randomised trial",
      "summary": "Interventions to reduce overconsumption of energy are a key strategy to decrease obesity rates. Nutrition labels in out-of-home settings may be one way to achieve this. Evidence indicates that the impact of nutrition...",
      "keyTakeaways": [],
      "sourceName": "PLOS Medicine",
      "sourceUrl": "https://journals.plos.org/plosmedicine/article?id=10.1371%2Fjournal.pmed.1005314",
      "publishedAt": "Dec 18, 2026",
      "publishedAtIso": "2026-12-18T14:00:00.000Z",
      "readTime": "2 min brief",
      "impactLabel": "Public Health",
      "weightage": "standard"
    },
    {
      "id": "health-5750067770",
      "category": "health",
      "title": "'Vaccination protects against infection, just as fencing protects a mustard field from cattle': Exploring parental decision-making for participation in a phase III paediatric vaccine trial in Nepal",
      "summary": "Paediatric vaccine trials are essential for generating age-specific evidence, but there are few studies from low-and-middle-income countries on how parents/guardians make participation decisions. Understanding these...",
      "keyTakeaways": [],
      "sourceName": "PLOS Global Public Health",
      "sourceUrl": "https://journals.plos.org/globalpublichealth/article?id=10.1371%2Fjournal.pgph.0007535",
      "publishedAt": "Dec 23, 2026",
      "publishedAtIso": "2026-12-23T14:00:00.000Z",
      "readTime": "2 min brief",
      "impactLabel": "Public Health",
      "weightage": "standard"
    },
    {
      "id": "health-599b91bef8",
      "category": "health",
      "title": "Re-engaging men in HIV care: Lessons from the IDEaL trial",
      "summary": "The Identifying Efficient Linkage Strategies for Men (IDEaL) trial shows that re-engaging men in HIV care may depend less on where antiretroviral therapy is delivered and more on how men seeking care are received...",
      "keyTakeaways": [],
      "sourceName": "PLOS Medicine",
      "sourceUrl": "https://journals.plos.org/plosmedicine/article?id=10.1371%2Fjournal.pmed.1005294",
      "publishedAt": "Dec 18, 2026",
      "publishedAtIso": "2026-12-18T14:00:00.000Z",
      "readTime": "2 min brief",
      "impactLabel": "Public Health",
      "weightage": "standard"
    },
    {
      "id": "space-964fec8065",
      "category": "space",
      "title": "NASA’s Hubble Telescope Spots Host Star Stripping Planet’s Atmosphere",
      "summary": "Astronomers using Hubble found a planet whose atmosphere is being removed and funneled toward the star by the star’s magnetic field.",
      "keyTakeaways": [],
      "sourceName": "NASA",
      "sourceUrl": "https://science.nasa.gov/missions/hubble/nasas-hubble-telescope-spots-host-star-stripping-planets-atmosphere",
      "publishedAt": "Dec 24, 2026",
      "publishedAtIso": "2026-12-24T10:00:00.000Z",
      "readTime": "2 min brief",
      "impactLabel": "Space Ops",
      "weightage": "standard"
    },
    {
      "id": "space-803ab0e095",
      "category": "space",
      "title": "NASA’s MoonFall Lunar Drones Taking Shape at JPL",
      "summary": "Inspired by the pioneering flights made across the Red Planet’s skies by NASA’s Ingenuity Mars Helicopter, a mission to send a group of flying drones to the Moon’s South Pole region is moving forward at the agency’s...",
      "keyTakeaways": [],
      "sourceName": "NASA JPL",
      "sourceUrl": "https://www.nasa.gov/missions/moonfall/nasas-moonfall-lunar-drones-taking-shape-at-jpl",
      "publishedAt": "Dec 23, 2026",
      "publishedAtIso": "2026-12-23T17:00:09.000Z",
      "readTime": "2 min brief",
      "impactLabel": "Space Ops",
      "weightage": "standard"
    },
    {
      "id": "space-1be875c563",
      "category": "space",
      "title": "Hera’s asteroids spotlit in sunlight",
      "summary": "An alternative view from the European Space Agency’s Hera mission for planetary defence of the Didymos and Dimorphos asteroids, seen here bathed in direct sunlight from just 13.8 km away. Most previous images seen so...",
      "keyTakeaways": [],
      "sourceName": "ESA",
      "sourceUrl": "https://www.esa.int/articles/about-us/directorates/operations/space-safety/hera/hera-s-asteroids-spotlit-in-sunlight",
      "publishedAt": "Dec 23, 2026",
      "publishedAtIso": "2026-12-23T13:56:16.000Z",
      "readTime": "2 min brief",
      "impactLabel": "Space Ops",
      "weightage": "standard"
    },
    {
      "id": "world-bf97a929b2",
      "category": "world",
      "title": "UN rights chief ‘appalled’ by US plan to deport Somali refugees",
      "summary": "UN human rights chief Volker Türk said on Thursday he was “appalled” by a United States decision to remove Somali refugees who have not obtained permanent resident status, urging the US Administration to drop the plan.",
      "keyTakeaways": [],
      "sourceName": "UN News",
      "sourceUrl": "https://news.un.org/feed/view/en/story/2026/12/1169073",
      "publishedAt": "Dec 24, 2026",
      "publishedAtIso": "2026-12-24T12:00:00.000Z",
      "readTime": "2 min brief",
      "impactLabel": "Global",
      "weightage": "standard"
    },
    {
      "id": "world-4c6846bb59",
      "category": "world",
      "title": "Tirudui ped: A bamboo voice that carries a community in India",
      "summary": "The Tirudui ped is a small bamboo wind instrument of the Sora people in southern Odisha. It calls farmers to the fields besides playing music, as documented by Wikimedia Commons.",
      "keyTakeaways": [],
      "sourceName": "Global Voices",
      "sourceUrl": "https://globalvoices.org/2026/12/25/tirudui-ped-a-bamboo-voice-that-carries-a-community",
      "publishedAt": "Dec 25, 2026",
      "publishedAtIso": "2026-12-25T00:00:00.000Z",
      "readTime": "2 min brief",
      "impactLabel": "Global",
      "weightage": "standard"
    },
    {
      "id": "world-04fa20146b",
      "category": "world",
      "title": "World News in Brief: Deadly attacks in Ukraine, civilians killed in Afghanistan airstrike, Haiti appeal, record West Bank settler attacks",
      "summary": "At least 20 civilians were reportedly killed and more than 70 injured across Ukraine over the past day, as large-scale attacks hit the cities of Kyiv and Zaporizhzhia and hostilities continued in front-line areas...",
      "keyTakeaways": [],
      "sourceName": "UN Peace & Security",
      "sourceUrl": "https://news.un.org/feed/view/en/story/2026/12/1169066",
      "publishedAt": "Dec 23, 2026",
      "publishedAtIso": "2026-12-23T12:00:00.000Z",
      "readTime": "2 min brief",
      "impactLabel": "Global",
      "weightage": "standard"
    }
  ]
};
