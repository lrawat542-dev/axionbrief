export type CategoryId = 'ai' | 'cyber' | 'health' | 'space' | 'world' | 'india';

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
  fullContent?: string[];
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
  {
    id: 'india',
    label: 'India News',
    shortLabel: 'India',
    tagline: 'National policy, governance & civic dispatches',
    badgeClass:
      'bg-orange-100 text-orange-900 dark:bg-orange-500/15 dark:text-orange-300',
    dotClass: 'bg-orange-600 dark:bg-orange-500',
    borderAccentClass: 'bg-orange-500',
  },
];

/**
 * DAILY EDITION DATA
 * Update this object each day to publish fresh headlines across all 5 categories.
 */
export const DAILY_EDITION: DailyEdition = {
  "dateLabel": "Saturday, December 26, 2026",
  "editionNumber": "Edition #360",
  "updatedAt": "Updated 11:53 AM IST",
  "items": [
    {
      "id": "ai-ebf483e09d",
      "category": "ai",
      "title": "What Language Model Agents Can Infer from the Weights of DNA and Protein Models",
      "summary": "Recent work reports that language-model agents can infer properties of neural networks directly from their weights. For biological sequence models, we are often interested in what a model learned from its training...",
      "fullContent": [
        "Recent work reports that language-model agents can infer properties of neural networks directly from their weights. For biological sequence models, we are often interested in what a model learned from its training data, including which organisms contributed sequences, which task it learned and which motifs it recognises.",
        "We tested five large language models (LLMs), two frontier and three open-weight, in a Python sandbox that prohibited forward passes and Internet access. We scrambled each target's weights without changing its function and varied the information available to the agent. From weights alone, Opus 5.5 correctly ordered checkpoints in all 54 attempts and identified the type of edit in 69 of 72.",
        "Given eight unlabelled references, Opus 5.5 and Fable 5.2 always found both DNA models from the target's training clade but named the clade correctly in only 13 of 36 and 7 of 12 attempts, respectively. Across the five LLMs, clade accuracy rose from 6-50% with transformer blocks alone to 92-100% with one labelled reference per clade. Fable 5.2 recovered the sequence period of all ten models trained with period 5 or 7, and when provided with attention measurements, Fable 5.2 and Opus 5.5 answered correctly on every attempt under both prompts. Across four ESM-2 model sizes, Opus 5.5 recovered 99.6% of the scrambled amino-acid assignments and identified 85% of the top attention heads for residue contacts in the largest model. In this study, we show how to disentangle the contributions of model weights, reference labels and prior knowledge to an agent's interpretation. By linking features such as residue contacts to individual components of biological foundation models, we can turn observations about what these models have learned into measurable hypotheses about how they make predictions."
      ],
      "keyTakeaways": [],
      "sourceName": "arXiv AI",
      "sourceUrl": "https://arxiv.org/abs/2612.39780",
      "publishedAt": "Dec 25, 2026",
      "publishedAtIso": "2026-12-25T05:00:00.000Z",
      "readTime": "1 min read",
      "impactLabel": "AI Research",
      "weightage": "standard"
    },
    {
      "id": "ai-9a5f53fba6",
      "category": "ai",
      "title": "Linear-Attention Transformers Are Turing Complete: A Machine-Checked Proof in Lean 4",
      "summary": "Linear attention replaces the softmax of a transformer with a dot product, so the whole past fits in a fixed-size state matrix. Recent production models use it in most of their layers. We ask whether such a model can...",
      "fullContent": [
        "Linear attention replaces the softmax of a transformer with a dot product, so the whole past fits in a fixed-size state matrix. Recent production models use it in most of their layers. We ask whether such a model can carry out any computation, and prove in Lean 4 that it can.",
        "For every partial recursive function f, there is one fixed transformer with a single layer that, given the prompt bos a^n and greedy chain-of-thought decoding over exact rational numbers, halts exactly when f(n) is defined and then outputs f(n) in unary. This holds for vanilla linear attention, normalized linear attention and the delta rule, and halting is undecidable for all three.",
        "The proof simulates counter machines one token per step: the last token carries the machine's label, and the attention state holds its counters. A Lean proof of Minsky's theorem links counter machines to the partial recursive functions, and all proofs use only Lean's standard axioms. With fixed precision the same models accept only regular languages, so precision is the resource that must grow. Our constructions need O(log t) bits after t tokens for vanilla and normalized attention, and O(t) bits for the delta rule. We compare the model part by part with deployed linear-attention models and with earlier proofs, and we read unbounded precision as an idealization of competence rather than a defect of the result."
      ],
      "keyTakeaways": [],
      "sourceName": "arXiv Machine Learning",
      "sourceUrl": "https://arxiv.org/abs/2612.39772",
      "publishedAt": "Dec 25, 2026",
      "publishedAtIso": "2026-12-25T05:00:00.000Z",
      "readTime": "1 min read",
      "impactLabel": "AI Research",
      "weightage": "standard"
    },
    {
      "id": "ai-1e12594fb3",
      "category": "ai",
      "title": "PeerEval: An Open Toolkit and Leaderboard for Ranking LLMs by Peer Review",
      "summary": "Large language models (LLMs) are increasingly evaluated by other LLMs, but a single judge brings its own preferences into the ranking, including a strong preference for its own answers. We present PeerEval, an open...",
      "fullContent": [
        "Large language models (LLMs) are increasingly evaluated by other LLMs, but a single judge brings its own preferences into the ranking, including a strong preference for its own answers.",
        "We present PeerEval, an open toolkit and public leaderboard that ranks LLMs by peer review: every model answers the same questions, every model judges anonymous pairs of answers in both display orders, and the verdicts are aggregated with PRD Peer Rank, which weights each judge by how well its own answers are rated by its peers.",
        "PeerEval reports bootstrap confidence intervals, rank upper bounds and Elo-scale ratings, and diagnoses judge self-preference and position bias. It is available as a pip-installable package with a command-line interface for generating answers, judging and scoring, and as an interactive leaderboard. In a case study with seven models, three benchmarks and 40,156 pairwise judgments, every judge favors its own answers, by up to 36 percentage points, and peer weighting removes the influence of a judge that mostly follows display order. Against human votes from LMArena, the peer-weighted panel agrees with people more often than single judges and an unweighted panel."
      ],
      "keyTakeaways": [],
      "sourceName": "arXiv Language & AI",
      "sourceUrl": "https://arxiv.org/abs/2612.39779",
      "publishedAt": "Dec 25, 2026",
      "publishedAtIso": "2026-12-25T05:00:00.000Z",
      "readTime": "1 min read",
      "impactLabel": "AI Research",
      "weightage": "standard"
    },
    {
      "id": "cyber-c231f62fa3",
      "category": "cyber",
      "title": "CISA Adds Four Known Exploited Vulnerabilities to Catalog",
      "summary": "CISA has added four new vulnerabilities to its Known Exploited Vulnerabilities (KEV) Catalog, based on evidence of active exploitation. CVE-2026-125615 Six Apart Movable Type OS Command Injection Vulnerability...",
      "fullContent": [
        "CISA has added four new vulnerabilities to its Known Exploited Vulnerabilities (KEV) Catalog, based on evidence of active exploitation.",
        "CVE-2026-125615 Six Apart Movable Type OS Command Injection Vulnerability",
        "CVE-2026-144980 Six Apart Movable Type Observable Discrepancy Vulnerability",
        "CVE-2026-156441 Quantum CatDV Server Missing Authentication for Critical Function Vulnerability",
        "CVE-2026-156442 Quantum CatDV Server Improper Neutralization of Special Elements used in an SQL Command Vulnerability",
        "These types of vulnerabilities are a frequent attack vector for malicious cyber actors and pose significant risks to the federal enterprise.",
        "Binding Operational Directive (BOD) 26-04: Prioritizing Security Updates Based on Risk establishes vulnerability management requirements for Federal Civilian Executive Branch (FCEB) agencies. BOD 26-04 reinforces the importance of the KEV Catalog and requires federal agencies to prioritize rapid remediation of high-risk vulnerabilities, specifically those identified by Common Vulnerabilities and Exposures (CVEs) listed in CISA’s KEV Catalog on publicly exposed assets that grant total control of the asset post-exploitation, while deferring action for lower-risk vulnerabilities. BOD 26-04 further establishes basic expectations for when agencies must check whether threat actors compromised the system before the patch was applied.",
        "While BOD 26-04 applies only to FCEB agencies, CISA encourages all organizations to adopt risk-based vulnerability management and prioritize remediation of KEV Catalog vulnerabilities. CISA will continue to add vulnerabilities to the catalog that meet the specified criteria.",
        "Aware of an exploited vulnerability not currently listed in the KEV Catalog? Submit it for potential addition through CISA’s KEV Nomination Form. Potential KEV additions must have a CVE ID, evidence of exploitation, and clear mitigation guidance."
      ],
      "keyTakeaways": [],
      "sourceName": "CISA Advisories",
      "sourceUrl": "https://www.cisa.gov/news-events/alerts/2026/12/23/cisa-adds-four-known-exploited-vulnerabilities-catalog",
      "publishedAt": "Dec 23, 2026",
      "publishedAtIso": "2026-12-23T12:00:00.000Z",
      "readTime": "1 min read",
      "impactLabel": "Lead Story",
      "weightage": "standard",
      "featured": true
    },
    {
      "id": "cyber-89b936b119",
      "category": "cyber",
      "title": "Supporting the UK through the migration to post-quantum cryptography",
      "summary": "How the NCSC will help organisations renew focus on PQC migration.",
      "fullContent": [
        "How the NCSC will help organisations renew focus on PQC migration.",
        "The recent disclosure of discoveries made by frontier AI on the security of some deployed cryptography has, understandably, sparked a lot of concern. While these findings do not present a widespread or immediate threat, the NCSC has been clear that the best way to mitigate the threats from future AI-enabled advances and from quantum computing, is the prompt and effective migration to post-quantum cryptography (PQC).",
        "NCSC CEO Richard Horne, together with our international partner cyber security agencies, also highlighted the importance of migration in his advisory on 2 nd December, with 1st January 2031 as the focus for migrating high priority systems and services. In this blog, I’ll describe what the NCSC will do to help organisations renew focus on their PQC migration.",
        "Early in the new year, we will publish guidance on ‘no regret’ actions which you can take to start managing some of your risk. These include things like configuring TLS 1.3 to support PQC in line with the NCSC’s existing guidance, and making sure you have a good record of your technology suppliers so that you can make sure you understand when their products will support post-quantum cryptography.",
        "At a similar time, we will also release guidance on what to ask your suppliers. This will include:",
        "In February, we will update our more detailed technical cryptography guidance. Specifically:",
        "Beyond the guidance and formal technical messaging described above, we are offering additional support to make sure organisations have all the information they need.",
        "We know that a lot of the systems operated by our regulated CNI sectors will be working towards the 2031 deadline. We want to ensure that cryptography and the PQC migration are managed as an integral part of building resilience in critical systems, so we are drafting a commentary on the Cyber Assessment Framework (CAF) showing how migrating to PQC will be necessary to support meeting a number of the CAF principles.",
        "Finally, we’d like to remind you that the NCSC’s Assured PQC consultancies are available to help all organisations with their migration.",
        "Managing the threat to cryptography from quantum computing and future developments enabled by AI is a ‘whole of government' challenge. In line with the aims of the government’s National Cyber Action Plan, the NCSC will provide ongoing support to DCMS, lead departments for key sectors, regulators and industry groups as they set direction for government and build the policy interventions that will underpin the UK’s PQC migration. But we will also continue to ensure that the foundational technical advice is in place for everyone else to build upon."
      ],
      "keyTakeaways": [],
      "sourceName": "UK NCSC",
      "sourceUrl": "https://www.ncsc.gov.uk/blogs/supporting-the-uk-through-the-migration-to-post-quantum-cryptography",
      "publishedAt": "Dec 16, 2026",
      "publishedAtIso": "2026-12-16T12:00:00.000Z",
      "readTime": "2 min read",
      "impactLabel": "Gov Advisory",
      "weightage": "standard"
    },
    {
      "id": "cyber-a05aa314a3",
      "category": "cyber",
      "title": "CISA Adds Two Known Exploited Vulnerabilities to Catalog",
      "summary": "CISA has added two new vulnerabilities to its Known Exploited Vulnerabilities (KEV) Catalog, based on evidence of active exploitation. CVE-2026-138442 ServiceNow AI Platform Unsafe Reflection Vulnerability...",
      "fullContent": [
        "CISA has added two new vulnerabilities to its Known Exploited Vulnerabilities (KEV) Catalog, based on evidence of active exploitation.",
        "CVE-2026-138442 ServiceNow AI Platform Unsafe Reflection Vulnerability",
        "CVE-2026-145459 Apple iOS and iPadOS SQL Injection Vulnerability",
        "These types of vulnerabilities are a frequent attack vector for malicious cyber actors and pose significant risks to the federal enterprise.",
        "Binding Operational Directive (BOD) 26-04: Prioritizing Security Updates Based on Risk establishes vulnerability management requirements for Federal Civilian Executive Branch (FCEB) agencies. BOD 26-04 reinforces the importance of the KEV Catalog and requires federal agencies to prioritize rapid remediation of high-risk vulnerabilities, specifically those identified by Common Vulnerabilities and Exposures (CVEs) listed in CISA’s KEV Catalog on publicly exposed assets that grant total control of the asset post-exploitation, while deferring action for lower-risk vulnerabilities. BOD 26-04 further establishes basic expectations for when agencies must check whether threat actors compromised the system before the patch was applied.",
        "While BOD 26-04 applies only to FCEB agencies, CISA encourages all organizations to adopt risk-based vulnerability management and prioritize remediation of KEV Catalog vulnerabilities. CISA will continue to add vulnerabilities to the catalog that meet the specified criteria.",
        "Aware of an exploited vulnerability not currently listed in the KEV Catalog? Submit it for potential addition through CISA’s KEV Nomination Form. Potential KEV additions must have a CVE ID, evidence of exploitation, and clear mitigation guidance."
      ],
      "keyTakeaways": [],
      "sourceName": "CISA Advisories",
      "sourceUrl": "https://www.cisa.gov/news-events/alerts/2026/12/22/cisa-adds-two-known-exploited-vulnerabilities-catalog",
      "publishedAt": "Dec 22, 2026",
      "publishedAtIso": "2026-12-22T12:00:00.000Z",
      "readTime": "1 min read",
      "impactLabel": "Gov Advisory",
      "weightage": "standard"
    },
    {
      "id": "health-a02b754497",
      "category": "health",
      "title": "The effects of physical activity calorie equivalent labelling on hot beverage vending machine transactions in consumers: A stepped-wedge cluster randomised trial",
      "summary": "Interventions to reduce overconsumption of energy are a key strategy to decrease obesity rates. Nutrition labels in out-of-home settings may be one way to achieve this. Evidence indicates that the impact of nutrition...",
      "fullContent": [
        "Interventions to reduce overconsumption of energy are a key strategy to decrease obesity rates. Nutrition labels in out-of-home settings may be one way to achieve this. Evidence indicates that the impact of nutrition labelling on kilocalories purchased is small, which may be because consumers find it difficult to understand the meaning of calorie information. Presenting calorie information in a more understandable way, specifically as a physical activity calorie equivalent (PACE), may have a greater impact on consumer choices. We assessed the effects of PACE labelling on consumers’ choice of hot beverages (e.g., cappuccino, hot chocolate, and americano) from vending machines compared to no labelling.",
        "A stepped-wedge cluster randomised trial was conducted where PACE labelling was placed on hot beverage vending machines in public buildings on a large university campus. Buildings (clusters of vending machines) were randomly allocated to one of eight cluster sequences over 34 weeks. The sequence dictated the duration for which building clusters displayed PACE labelling on the vending machines. The total intervention period lasted up to 24 weeks. The primary outcome was the average number of calories per hot beverage transaction and mixed effects linear regression with an identity link was used to estimate the mean difference. Pre-specified subgroup analyses tested the effects of type of building, number of vending machines in a cluster, and average baseline mocha transactions per cluster (most calorific hot beverage) on the primary outcome. Trial registration: ClinicalTrials.gov Identifier: NCT06072300. Based on 377,589 transactions from 39 vending machines in 25 buildings, PACE labelling did not significantly reduce average calories per hot beverage transaction (−1.02, 95% CI: −3.75 to 1.72, P = 0.467), total number of transactions (IRR: 1.00, 95% CI: −0.87 to 1.15, P = 0.988) or total number of high calorie transactions (IRR: 0.99, 95% CI: 0.86 to 1.15, P = 0.925). Subgroup analyses showed no evidence of an interaction by number of vending machines in a cluster ( P -value for interaction test p = 0.503), or average baseline mocha transactions per cluster ( P = 0.235), but indicated effects might vary by building type ( P < 0.001). The study took place on a university campus which may limit the generalisability of the results.",
        "In the primary analysis, there was no evidence that PACE labelling significantly reduced average number of calories per hot beverage transaction from vending machines."
      ],
      "keyTakeaways": [],
      "sourceName": "PLOS Medicine",
      "sourceUrl": "https://journals.plos.org/plosmedicine/article?id=10.1371%2Fjournal.pmed.1005314",
      "publishedAt": "Dec 18, 2026",
      "publishedAtIso": "2026-12-18T14:00:00.000Z",
      "readTime": "2 min read",
      "impactLabel": "Public Health",
      "weightage": "standard"
    },
    {
      "id": "health-5750067770",
      "category": "health",
      "title": "'Vaccination protects against infection, just as fencing protects a mustard field from cattle': Exploring parental decision-making for participation in a phase III paediatric vaccine trial in Nepal",
      "summary": "Paediatric vaccine trials are essential for generating age-specific evidence, but there are few studies from low-and-middle-income countries on how parents/guardians make participation decisions. Understanding these...",
      "fullContent": [
        "Paediatric vaccine trials are essential for generating age-specific evidence, but there are few studies from low-and-middle-income countries on how parents/guardians make participation decisions. Understanding these decision-making processes is important for improving paediatric trial acceptability.",
        "This qualitative study explored parental decision-making regarding vaccine uptake in a phase III, paediatric typhoid vaccine trial in Lalitpur, Nepal. Ten focus group discussions (n = 60) and 23 semi-structured interviews were conducted between September 2022 and September 2023 with parents/guardians of the trial participants and adult trial participants after unblinding and crossover vaccination.",
        "Interviews and discussions were conducted in Nepali, transcribed and translated for analysis in NVivo using a reflexive thematic approach. Partial understanding of trial procedures, particularly blinding and randomisation, contributed to uncertainty and perceptions of experimentation. Trust in community health volunteers, study team and participating institutions, together with community engagement and follow-up support, shaped how participants interpreted trial information. Participants’ decisions during the unblinding and crossover vaccination reflected an evolving understanding of the trial, shaped by earlier vaccination experiences, follow-up contact and access to trial-related healthcare services. Social networks of family members, neighbours, health professionals and media narratives also influenced continued participation and trial vaccine uptake. Practical considerations such as convenient access to vaccination, familiarity with health institutions and free vaccines together with healthcare services further shaped decision-making. Decision-making in paediatric vaccine trials is dynamic and continues to evolve after enrolment. Future trials should support this through ongoing communication about trial procedures and sustained community engagement."
      ],
      "keyTakeaways": [],
      "sourceName": "PLOS Global Public Health",
      "sourceUrl": "https://journals.plos.org/globalpublichealth/article?id=10.1371%2Fjournal.pgph.0007535",
      "publishedAt": "Dec 23, 2026",
      "publishedAtIso": "2026-12-23T14:00:00.000Z",
      "readTime": "1 min read",
      "impactLabel": "Public Health",
      "weightage": "standard"
    },
    {
      "id": "health-599b91bef8",
      "category": "health",
      "title": "Re-engaging men in HIV care: Lessons from the IDEaL trial",
      "summary": "The Identifying Efficient Linkage Strategies for Men (IDEaL) trial shows that re-engaging men in HIV care may depend less on where antiretroviral therapy is delivered and more on how men seeking care are received...",
      "fullContent": [
        "The Identifying Efficient Linkage Strategies for Men (IDEaL) trial shows that re-engaging men in HIV care may depend less on where antiretroviral therapy is delivered and more on how men seeking care are received. Starting with counselling, escalating support only when needed, and planning transitions could help guide programs to maximise engagement as funding becomes scarce.",
        "In this Perspective, Kombatende Sikombe and Aaloke Mody discuss how results from the IDEaL trial demonstrate that re-engaging men in HIV care may depend less on where antiretroviral therapy is delivered and more on how men seeking care are received."
      ],
      "keyTakeaways": [],
      "sourceName": "PLOS Medicine",
      "sourceUrl": "https://journals.plos.org/plosmedicine/article?id=10.1371%2Fjournal.pmed.1005294",
      "publishedAt": "Dec 18, 2026",
      "publishedAtIso": "2026-12-18T14:00:00.000Z",
      "readTime": "1 min read",
      "impactLabel": "Public Health",
      "weightage": "standard"
    },
    {
      "id": "space-964fec8065",
      "category": "space",
      "title": "NASA’s Hubble Telescope Spots Host Star Stripping Planet’s Atmosphere",
      "summary": "Explore Hubble Science Hubble Space Telescope NASA’s Hubble Telescope… Hubble Home Overview About Hubble The History of Hubble Hubble Timeline Why Have a Telescope in Space? Hubble by the Numbers At the Museum FAQs...",
      "fullContent": [
        "NASA’s Hubble Telescope Spots Host Star Stripping Planet’s Atmosphere",
        "Young planets outside our solar system, called exoplanets, can be subjected to severe stresses under the influence of their host star, particularly if they are in close orbits. The active star’s powerful winds and strong radiation can strip the planet’s atmosphere, blowing it away into space. Astronomers using NASA’s Hubble Space Telescope have found a planet whose atmosphere is not only being removed, but also is being funneled toward the star by the star’s magnetic field. This represents a never-before-seen example of magnetic siphoning, a type of phenomenon known as magnetic star-planet interaction.",
        "The finding, published Thursday in Nature Astronomy, illustrates the extreme environments that planets can be exposed to in their early lives. It also demonstrates the role that stellar magnetic fields can play in shaping the early evolution of some planetary systems.",
        "The planet, DS Tucanae A b, is a warm, Neptune-sized world that orbits its star every eight days at a distance of less than 8 million miles (13 million kilometers). Its host star, DS Tuc A, is a young, Sun-like star located only about 140 light-years from Earth. When NASA’s TESS (Transiting Exoplanet Survey Satellite) discovered DS Tuc A b in 2019 through the transit method, astronomers recognized that it would be a perfect target to look for signs of atmospheric escape due to its close orbit around an active star.",
        "A team led by lead author Leonardo dos Santos, associate astronomer at the Space Telescope Science Institute, first observed DS Tuc A b with Hubble in 2020. Hubble’s ability to observe ultraviolet light and obtain high-resolution spectra were critical to the study. Ultraviolet light allowed the team to study the planet’s upper atmosphere and determine the motion of any escaping hydrogen gas.",
        "“When I analyzed that data, I realized that there was something interesting happening, but we didn’t know exactly what it was. So, we applied for more Hubble time to observe more transits. And with more observations came more questions. We spent a few years trying to make heads or tails of what we were observing,” said dos Santos.",
        "The puzzle was that the observations showed hydrogen gas streaming toward the star at high speeds, between 60 and 250 miles per second (100 to 400 kilometers per second). The team expected to see gas flowing outward under the influence of the star’s winds, not inward.",
        "They also detected signs of hydrogen gas both preceding and following the planet. After comparing the data to models created by co-author Andres Presa of Leiden University, Netherlands, the team concluded that the best way to explain the observations was if the planet’s escaping atmosphere was being trapped by the star’s magnetic field lines and funneled toward the star. Much like Earth’s magnetic field, stars like DS Tuc A have both a north and south magnetic pole. But because the star is made of plasma, and is young and active, its magnetic field gets more complicated. Some of its magnetic field lines loop from one pole to the other, some make smaller loops on its surface, and other lines curve outward into space.",
        "“You need a strong atmospheric outflow from the planet to make its way inward until it intersects and is captured by the star’s magnetic field,” said dos Santos. The gas then streams along those field lines and is swallowed into the star."
      ],
      "keyTakeaways": [],
      "sourceName": "NASA",
      "sourceUrl": "https://science.nasa.gov/missions/hubble/nasas-hubble-telescope-spots-host-star-stripping-planets-atmosphere",
      "publishedAt": "Dec 24, 2026",
      "publishedAtIso": "2026-12-24T10:00:00.000Z",
      "readTime": "3 min read",
      "impactLabel": "Space Ops",
      "weightage": "standard"
    },
    {
      "id": "space-803ab0e095",
      "category": "space",
      "title": "NASA’s MoonFall Lunar Drones Taking Shape at JPL",
      "summary": "5 min read Preparations for Next Moonwalk Simulations Underway (and Underwater) The three propulsive drones that make up NASA’s MoonFall mission scout the lunar surface in this artist’s concept. One drone is depicted...",
      "fullContent": [
        "Preparations for Next Moonwalk Simulations Underway (and Underwater)",
        "Inspired by the pioneering flights made across the Red Planet’s skies by NASA’s Ingenuity Mars Helicopter, a mission to send a group of flying drones to the Moon’s South Pole region is moving forward at the agency’s Jet Propulsion Laboratory in Southern California. The mission, MoonFall, is part of Phase 1 of Moon Base, humanity’s first lunar outpost.",
        "Since NASA announced MoonFall in March 2026, a team of about 140 JPL engineers and specialists has worked to refine the mission concept and drone design, construct prototypes, test systems in real and simulated environments, and plan the build-out of hardware. They’re currently field-testing flight software using a commercial drone. About a year from now, the first MoonFall drone will be complete and ready for environmental testing to ensure it can withstand the rigors of launch and landing.",
        "“It’s been a whirlwind. We went from something that was barely a concept back in February to preliminary design to building hardware in such a short amount of time,” said Ray Baker, project manager for the MoonFall mission at JPL. “Now we’re entering a critical period, and we’re pumped to begin cutting metal.”",
        "By the end of 2028, a trio of three-legged drones — each about 6.6 feet (2 meters) in diameter and 3.8 feet (1.2 meters) tall — will fly to the Moon (a fourth drone will stay on Earth as a spare). The mission will launch from Cape Canaveral Space Force Station in Florida aboard a Blue Origin New Glenn rocket. A customized version of Firefly Aerospace’s Elytra Dark spacecraft will separate from the rocket and transport the drones from Earth orbit to the Moon, then deploy them about 22 miles (35 kilometers) above the lunar surface. Each 550-pound (250-kilogram) drone will employ six small rocket engines to autonomously land in separate, strategically important locations.",
        "Then, during the daylight hours of a single lunar day (about 14 Earth days), the drones will make up to four parabolic hops, with each drone aiming to cover about 3.1 miles (5 kilometers) in total. (Their total range will depend on the amount of fuel they expend on their initial descent to the surface.) The goal is to demonstrate the viability of MoonFall drones for future exploration and science endeavors while also transmitting never-before-seen images and other science data back to Earth.",
        "“They’ll fly over and survey the terrain we can’t access with astronauts or rovers — doing reconnaissance for the Moon Base,” said Autumn Lui, deputy project manager for the mission at JPL. “We’re calling them drones because they’ll perform a similar function to terrestrial drones, but really these are small spacecraft in their own right.”",
        "While route planning will be completed before the mission launches, the drones will rely on software and algorithms like those Ingenuity relied on to take off and land autonomously, using their navigation and hazard-avoidance cameras as well as other sensors to make adjustments in flight and pinpoint safe landing spots."
      ],
      "keyTakeaways": [],
      "sourceName": "NASA JPL",
      "sourceUrl": "https://www.nasa.gov/missions/moonfall/nasas-moonfall-lunar-drones-taking-shape-at-jpl",
      "publishedAt": "Dec 23, 2026",
      "publishedAtIso": "2026-12-23T17:00:09.000Z",
      "readTime": "2 min read",
      "impactLabel": "Space Ops",
      "weightage": "standard"
    },
    {
      "id": "space-1be875c563",
      "category": "space",
      "title": "Hera’s asteroids spotlit in sunlight",
      "summary": "An alternative view from the European Space Agency’s Hera mission for planetary defence of the Didymos and Dimorphos asteroids, seen here bathed in direct sunlight from just 13.8 km away. Most previous images seen so...",
      "fullContent": [
        "An alternative view from the European Space Agency’s Hera mission for planetary defence of the Didymos and Dimorphos asteroids, seen here bathed in direct sunlight from just 13.8 km away. Most previous images seen so far include angled shadows that highlight surface textures and relief; this is more like looking at the full Moon from Earth.",
        "Michael Kueppers, ESA’s Hera project scientist, comments: “This ‘low phase angle’ view – with the Sun shining onto the asteroids from directly behind the Hera spacecraft – minimises shadows in favour of direct reflectivity, highlighting underlying surface brightness and markings.",
        "“Notably the equatorial ridge of the 730-m-diameter Didymos asteroid appears brighter than its polar regions. This might either mean the presence of finer material that scatters light more efficiently, or a surface exposed to the weathering effects of space for less time – perhaps because the body’s rapid 2.2-hour rotation causes material to flow towards the equator. Similarly its 151-m-diameter Dimorphos moonlet appears brighter still, possibly suggesting a younger origin compared to its parent asteroid.”",
        "The large crater left by the 2022 impact of NASA’s DART mission with Dimorphos is shown side-on in this view. Look closely to see how the entire side of Dimorphos has been left flattened by this cratering event.",
        "Hera is currently in its ‘detailed characterisation phase’, involving flying just 13-25 km from the asteroids.",
        "Because the gravity field of the asteroids are so low, Hera cannot orbit in the traditional sense but instead moves in a series of ‘hyperbolic arcs’ at a typical velocity of just 12 cm/s relative to the asteroids.",
        "The spacecraft fires its thrusters every three then four days to maintain a series of bowtie-shaped manoeuvres which include 13-km distant flybys to maximise the resolution of its images.",
        "“The closer we come, the more detail we hope to make out, and answer some of our scientific questions,” adds Hera principal investigator Patrick Michel, Director of Research at CNRS / Observatoire de la Côte d'Azur. “We have also commenced operations of Hera’s Planetary Altimeter instrument, which employs laser pulses to measure surface topography.”",
        "During January the spacecraft will deploy a pair of shoebox-sized CubeSats to fly even nearer.",
        "Do you have questions about Hera’s journey? Ask the Hera Space Companion: not just an AI chatbot but a dynamic mission-linked communication platform, designed to make the European Space Agency’s first planetary defence mission accessible to everyone!"
      ],
      "keyTakeaways": [],
      "sourceName": "ESA",
      "sourceUrl": "https://www.esa.int/articles/about-us/directorates/operations/space-safety/hera/hera-s-asteroids-spotlit-in-sunlight",
      "publishedAt": "Dec 23, 2026",
      "publishedAtIso": "2026-12-23T13:56:16.000Z",
      "readTime": "2 min read",
      "impactLabel": "Space Ops",
      "weightage": "standard"
    },
    {
      "id": "world-20b3b42717",
      "category": "world",
      "title": "Christmas in Gaza: Wishes of peace and justice for all",
      "summary": "At the Church of the Holy Family in the Old City of Gaza, Palestinians gathered to celebrate Christmas Eve mass on Thursday under difficult humanitarian conditions, carrying wishes for peace and for their children to...",
      "fullContent": [
        "At the Church of the Holy Family in the Old City of Gaza, Palestinians gathered to celebrate Christmas Eve mass on Thursday under difficult humanitarian conditions, carrying wishes for peace and for their children to be able to live in safety and security.",
        "Despite the limited celebrations, the parishioners exchanged greetings, while the children participated in the festive atmosphere and took pictures with Santa Claus.",
        "In the church courtyard, people hung decorations on Christmas Eve, with a tree and festive lights.",
        "Father Gabriele Romanelli, parish priest of the Holy Family, said that Christmas prayers carry a message of peace and justice for all.",
        "“We pray for everyone and we ask the Lord Almighty for the grace of peace and the grace of justice because we are certain that peace is a result of justice,” he said.",
        "Father Romanelli said prayers included all those who lost their lives as a result of the war, both Christians and Muslims, expressing his hope that this would be the last Christmas that the people of Gaza celebrate under the shadow of war.",
        "In Mousa Ayad’s family home in Gaza City, the children were busy decorating the Christmas tree in an attempt to preserve the holiday traditions despite the difficult living conditions.",
        "Young Faiqa Ayad said her family’s celebrations this year were very simple and limited, noting the continued suffering and difficulty in obtaining the necessary supplies for the celebration.",
        "“Unfortunately, we are still suffering from difficult conditions,” she said.",
        "The devastating two-year war left much of Gaza in ruins. More than 1.4 million Palestinians are still living in tents and other makeshift shelters amid growing humanitarian needs despite the October 2025 Hamas-Israel ceasefire agreement that ended the conflict."
      ],
      "keyTakeaways": [],
      "sourceName": "UN News",
      "sourceUrl": "https://news.un.org/feed/view/en/story/2026/12/1169074",
      "publishedAt": "Dec 25, 2026",
      "publishedAtIso": "2026-12-25T12:00:00.000Z",
      "readTime": "1 min read",
      "impactLabel": "Global",
      "weightage": "standard"
    },
    {
      "id": "world-4c6846bb59",
      "category": "world",
      "title": "Tirudui ped: A bamboo voice that carries a community in India",
      "summary": "‘An instrument becomes meaningful when it is carried in the habits of a community’ Originally published on Global Voices Tirurdui ped, a traditional Sora musical instrument, Gunupur, Rayagada, Odisha, India...",
      "fullContent": [
        "‘An instrument becomes meaningful when it is carried in the habits of a community’",
        "Originally published on Global Voices",
        "Tirurdui ped, a traditional Sora musical instrument, Gunupur, Rayagada, Odisha, India. Screenshot from a video hosted on Wikimedia Commons ( CC BY-SA 4.0 ).",
        "The Tirudui ped is a traditional bamboo musical instrument, played by the Sora, an Indigenous people who primarily live in Rayagada and Gajapati districts in southern Odisha, in eastern India. It can be mistaken for a simple bamboo stick. Listeners often confuse it with the Tarate, another instrument made of bamboo and brass, and the Sura Campet, made of horn and brass. All three are wind instruments, usually made of hollow wood with small holes, and few outsiders know them well. The Tirudui ped differs from both.",
        "The Tirudui Ped is a wind instrument made from hollowed bamboo. It has five or more holes on one side and one on the other, and players direct air through them to produce different notes. The sound is silky and mellow, and has a lovely quality which seems to reflect that of the area in which the bamboo was sourced.",
        "Furthermore, the sal leaf is also a key component in the making of this instrument. Sal trees grow in forests across eastern and central India, and people have long put them to practical use. Sal leaves are used to help join the bamboo sections. Plant resin can additionally be used when they can get it. As Panuel Gamango, a Sora cultural activist, explains:",
        "When an instrument is made from the forest, its music carries the memory of the forest.",
        "When I first heard the Tirudui ped, I thought of a “voice.” It was soft and surprisingly vivid. Unlike a drum or a trumpet, it did not seek to dominate those around it. Rather, it drifted through the air as if the forest, the open spaces and the village were talking with one another.",
        "As a Wikimedian and cultural heritage researcher, I often find myself drawn to simple objects which are imbued with significant human importance. Tirudui ped is just such an item. Both its materials and the sounds it produces are sourced from, and then given back to, the local community.",
        "Tirudui ped is a traditional bamboo musical instrument used by the Sora community of southern Odisha State, India. The device is small and easy to carry, and is used by farmers out in the fields. Photo via Wikimedia Commons by Abhishek Kumar Dash ( CC BY-SA 4.0 )."
      ],
      "keyTakeaways": [],
      "sourceName": "Global Voices",
      "sourceUrl": "https://globalvoices.org/2026/12/25/tirudui-ped-a-bamboo-voice-that-carries-a-community",
      "publishedAt": "Dec 25, 2026",
      "publishedAtIso": "2026-12-25T00:00:00.000Z",
      "readTime": "2 min read",
      "impactLabel": "Global",
      "weightage": "standard"
    },
    {
      "id": "world-77304bc37a",
      "category": "world",
      "title": "Yemen: Women forced into roadside births amid funding cuts",
      "summary": "As fighting displaces hundreds of thousands and humanitarian access becomes increasingly restricted in Yemen, pregnant women are delivering babies without medical care while funding shortages threaten vital services...",
      "fullContent": [
        "As fighting displaces hundreds of thousands and humanitarian access becomes increasingly restricted in Yemen, pregnant women are delivering babies without medical care while funding shortages threaten vital services for survivors of gender-based violence.",
        "For some women fleeing the escalating hostilities in Yemen, the journey to safety has become a matter of life and death, particularly for those nearing childbirth.",
        "Conflict in Yemen between the internationally recognized Government in Aden and Iran-backed Houthi opposition forces in the capital, Sana’a, has shattered the relative calm that followed a UN-brokered truce in 2022.",
        "Speaking to UN News from Taiz, the UN Population Fund’s ( UNFPA ) representative in Yemen, Francesco Galtieri, described deeply troubling accounts from humanitarian partners of women giving birth on the road while other women hold up makeshift curtains around them to provide some privacy.",
        "“Some of the community midwives we support through our partners are real heroes these days, assisting with deliveries and complications wherever they can reach these women,” he said.",
        "Since hostilities escalated in August 2026, more than 400,000 people have been newly displaced, primarily from frontline areas along Yemen’s western coast and in Taiz governorate, compounding an already desperate humanitarian situation, with shortages of food, water and fuel, soaring prices and increasingly restricted access to essential services.",
        "By the end of November, more than 8,300 displaced women were estimated to be pregnant. For women and girls, the consequences of the escalation extend far beyond displacement itself.",
        "“We have thousands of pregnant women who are currently highly malnourished, living on a cup of tea and a biscuit per day while carrying a new life,” he added, calling for urgent funding.",
        "In Taiz, where fighting and restrictions on movement have severely disrupted access, humanitarian organisations are struggling to replenish supplies and maintain essential services.",
        "“Supplies of common goods have become extremely scarce,” Mr. Galtieri warned. “Prices of some of the most basic items families need have skyrocketed, rising by more than 100 per cent compared with levels before the escalation.”"
      ],
      "keyTakeaways": [],
      "sourceName": "UN Peace & Security",
      "sourceUrl": "https://news.un.org/feed/view/en/story/2026/12/1169056",
      "publishedAt": "Dec 25, 2026",
      "publishedAtIso": "2026-12-25T12:00:00.000Z",
      "readTime": "2 min read",
      "impactLabel": "Global",
      "weightage": "standard"
    },
    {
      "id": "india-4c6846bb59",
      "category": "india",
      "title": "Tirudui ped: A bamboo voice that carries a community in India",
      "summary": "‘An instrument becomes meaningful when it is carried in the habits of a community’ Originally published on Global Voices Tirurdui ped, a traditional Sora musical instrument, Gunupur, Rayagada, Odisha, India...",
      "fullContent": [
        "‘An instrument becomes meaningful when it is carried in the habits of a community’",
        "Originally published on Global Voices",
        "Tirurdui ped, a traditional Sora musical instrument, Gunupur, Rayagada, Odisha, India. Screenshot from a video hosted on Wikimedia Commons ( CC BY-SA 4.0 ).",
        "The Tirudui ped is a traditional bamboo musical instrument, played by the Sora, an Indigenous people who primarily live in Rayagada and Gajapati districts in southern Odisha, in eastern India. It can be mistaken for a simple bamboo stick. Listeners often confuse it with the Tarate, another instrument made of bamboo and brass, and the Sura Campet, made of horn and brass. All three are wind instruments, usually made of hollow wood with small holes, and few outsiders know them well. The Tirudui ped differs from both.",
        "The Tirudui Ped is a wind instrument made from hollowed bamboo. It has five or more holes on one side and one on the other, and players direct air through them to produce different notes. The sound is silky and mellow, and has a lovely quality which seems to reflect that of the area in which the bamboo was sourced.",
        "Furthermore, the sal leaf is also a key component in the making of this instrument. Sal trees grow in forests across eastern and central India, and people have long put them to practical use. Sal leaves are used to help join the bamboo sections. Plant resin can additionally be used when they can get it. As Panuel Gamango, a Sora cultural activist, explains:",
        "When an instrument is made from the forest, its music carries the memory of the forest.",
        "When I first heard the Tirudui ped, I thought of a “voice.” It was soft and surprisingly vivid. Unlike a drum or a trumpet, it did not seek to dominate those around it. Rather, it drifted through the air as if the forest, the open spaces and the village were talking with one another.",
        "As a Wikimedian and cultural heritage researcher, I often find myself drawn to simple objects which are imbued with significant human importance. Tirudui ped is just such an item. Both its materials and the sounds it produces are sourced from, and then given back to, the local community.",
        "Tirudui ped is a traditional bamboo musical instrument used by the Sora community of southern Odisha State, India. The device is small and easy to carry, and is used by farmers out in the fields. Photo via Wikimedia Commons by Abhishek Kumar Dash ( CC BY-SA 4.0 )."
      ],
      "keyTakeaways": [],
      "sourceName": "Global Voices India",
      "sourceUrl": "https://globalvoices.org/2026/12/25/tirudui-ped-a-bamboo-voice-that-carries-a-community",
      "publishedAt": "Dec 25, 2026",
      "publishedAtIso": "2026-12-25T00:00:00.000Z",
      "readTime": "2 min read",
      "impactLabel": "India Dispatch",
      "weightage": "standard"
    },
    {
      "id": "india-4f9575f46e",
      "category": "india",
      "title": "Six Days, Three Deals with Eyes Fixed on Viksit Bharat",
      "summary": "How India turned a VUCA world into negotiating tables, and why 2027 must be the year of delivery In cricket, a hat-trick is rare enough to bring a stadium to its feet. In trade diplomacy, where a single agreement...",
      "fullContent": [
        "How India turned a VUCA world into negotiating tables, and why 2027 must be the year of delivery",
        "In cricket, a hat-trick is rare enough to bring a stadium to its feet. In trade diplomacy, where a single agreement takes decades to close, it is almost unknown. Yet, between 12 and 16 December 2026, India delivered this hat-trick. Negotiations on a Comprehensive Economic Partnership Agreement with Canada were concluded. The first tranche of an Interim Bilateral Trade Agreement with USA was substantially concluded on the sidelines of the G20 Summit in Florida. And in Brussels, the India-European Union Free Trade Agreement, nearly two decades in the making, was finally signed.",
        "Six days. Three of the world’s largest markets. A combined opportunity the government pegs at US$60 trillion. That is not a lucky week. It is the dividend of a doctrine.",
        "Ours is a textbook VUCA world: volatile, uncertain, complex and ambiguous. Tariffs have been turned into weapons, export controls into instruments of leverage, and supply chains into theatres of strategic rivalry. Wars in Europe and West Asia have rattled energy and shipping routes, while the multilateral trading system limps along without a functioning dispute settlement mechanism. In such a world, many middle powers either froze or chose sides.",
        "India did neither. It negotiated with everyone, on its own terms and at its own pace. Barely a year ago, Indian exporters were absorbing punitive US tariffs of up to 50 per cent. Today, the interim agreement with Washington reportedly caps those duties at 17 per cent. This turnaround did not come from pleading. It came from patience, preparation and the quiet confidence of an economy the world can no longer afford to ignore.",
        "Before 2014, India had a trade agreement with just one G7 nation: Japan, in 2011. Today, with the UK CETA in force since July 2026, the EU agreement embracing France, Germany and Italy, and the Canada and US deals now on the table, India’s trade architecture spans all seven G7 economies, a combined bloc worth US$55.47 trillion. Around this core sits a wider ring of partnerships built since 2021, with Mauritius, the UAE, Australia, the EFTA nations, Oman and New Zealand, diversifying India’s corridors across the Indo-Pacific, West Asia and Europe.",
        "This is the same India that walked away from RCEP in 2019 because the terms did not serve its farmers and manufacturers. The lesson was clear then and is vindicated now: the ability to say no to a bad deal, is what earns you a good one.",
        "The India-EU FTA links two economies worth over US$25 trillion and nearly two billion people. Indian goods gain preferential access across about 97 per cent of EU tariff lines, covering 99.5 per cent of India’s export value, with 90.7 per cent of exports entering duty-free from day one. For textiles, apparel, leather and footwear, where duties of 12 to 17 per cent had left Indian makers trailing Bangladesh and Vietnam, the playing field is finally level. Indian shrimp, which faced duties of up to 26 per cent, can now compete fairly in Europe’s US$64.6 billion seafood market."
      ],
      "keyTakeaways": [],
      "sourceName": "DD News Business",
      "sourceUrl": "https://ddnews.gov.in/en/six-days-three-deals-with-eyes-fixed-on-viksit-bharat",
      "publishedAt": "Dec 25, 2026",
      "publishedAtIso": "2026-12-25T13:20:05.000Z",
      "readTime": "3 min read",
      "impactLabel": "India Dispatch",
      "weightage": "standard"
    },
    {
      "id": "india-113791d749",
      "category": "india",
      "title": "India-Peru Joint WTO Chairs Conference examines gender equality in international trade",
      "summary": "The Centre for Trade and Investment Law (CTIL) and Chanakya National Law University (CNLU), Patna, have organised the first India-Peru Joint WTO Chairs Programme Academic Research Conference, focusing on gender...",
      "fullContent": [
        "The Centre for Trade and Investment Law (CTIL) and Chanakya National Law University (CNLU), Patna, have organised the first India-Peru Joint WTO Chairs Programme Academic Research Conference, focusing on gender equality and women’s participation in international trade.",
        "The two-day conference, titled “Beyond the Text: Reimagining International Trade through a Gendered Lens”, was held from December 15 to 16, 2026, at CNLU, Patna, under the World Trade Organization’s (WTO) Chairs Programme. It was organised by CTIL, Indian Institute of Foreign Trade (IIFT), under the Ministry of Commerce and Industry, in collaboration with CNLU’s Centre for Research in International Trade and Investment Law (CRITIL).",
        "The conference brought together academicians, researchers, legal and trade professionals, and students to examine structural barriers affecting women’s participation in global trade and explore ways to make international trade policies more inclusive.",
        "The inaugural session began with a welcome address by CNLU Vice-Chancellor Prof. Dr. Faizan Mustafa. Ujal Singh Bhatia, former Member of the WTO Appellate Body (2011–2020) and former Ambassador and Permanent Representative of India to the WTO, delivered the inaugural address as the chief guest.",
        "Judit Fabian, Founding Core Member of the Trade and Gender Research Hub at the WTO and Fellow at the Canadian Global Affairs Institute, and Satwik Shekhar, WTO India Chair-Coordinator and Legal Consultant (Assistant Professor) at CTIL, attended as guests of honour.",
        "In his address, Prof. Mustafa stressed the need to incorporate constitutional values of equality and social justice into international trade policymaking. He also highlighted structural barriers that continue to restrict women’s participation in global trade.",
        "Fabian underlined the importance of cross-regional academic exchanges, observing that gender-related concerns have largely remained on the margins of international trade policy discussions. Shekhar highlighted practical challenges faced by women entrepreneurs, particularly in accessing land and property, technology and finance. He also called for responsive domestic trade policies for women-centric sectors and affirmative measures in international trade agreements to support women-led businesses.",
        "Delivering the first expert talk, Bhatia observed that international trade rules, despite appearing gender-neutral, can perpetuate structural inequalities affecting women workers, entrepreneurs and consumers, particularly in developing economies.",
        "He advocated a pragmatic South-South approach to gender-responsive trade governance, emphasising inclusive trade facilitation, accessible trade finance, greater representation of women in policymaking and targeted cooperation under the proposed India-Peru Free Trade Agreement.",
        "Discussions focus on women’s participation in trade and global value chains"
      ],
      "keyTakeaways": [],
      "sourceName": "DD News Business",
      "sourceUrl": "https://ddnews.gov.in/en/india-peru-joint-wto-chairs-conference-examines-gender-equality-in-international-trade",
      "publishedAt": "Dec 25, 2026",
      "publishedAtIso": "2026-12-25T11:56:20.000Z",
      "readTime": "2 min read",
      "impactLabel": "India Dispatch",
      "weightage": "standard"
    }
  ]
};
