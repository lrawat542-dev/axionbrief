import type { CategoryId, CategoryMeta, LocalizedNewsContent, NewsItem } from '@/data/dailyBriefing';
import type { SignalLabelKey, SignalReason } from '@/lib/signalScore';
import { readStorageValue, writeStorageValue } from '@/lib/utils';

export type Language = 'en' | 'hi';

export const LANG_STORAGE_KEY = 'axionbrief-lang';

export function readLanguagePreference(): Language {
  return readStorageValue(LANG_STORAGE_KEY) === 'hi' ? 'hi' : 'en';
}

export function writeLanguagePreference(lang: Language): void {
  writeStorageValue(LANG_STORAGE_KEY, lang);
}

const CATEGORY_HI: Record<
  CategoryId,
  { label: string; shortLabel: string; tagline: string }
> = {
  ai: {
    label: 'एआई विकास',
    shortLabel: 'एआई',
    tagline: 'अग्रणी मॉडल, रोबोटिक्स, नीति और शोध',
  },
  cyber: {
    label: 'साइबर सुरक्षा और खतरे',
    shortLabel: 'साइबर',
    tagline: 'ज़ीरो-डे, CISA अलर्ट, एन्क्रिप्शन और बचाव',
  },
  health: {
    label: 'स्वास्थ्य और फिटनेस',
    shortLabel: 'स्वास्थ्य',
    tagline: 'दीर्घायु, क्लिनिकल अध्ययन और व्यायाम विज्ञान',
  },
  space: {
    label: 'अंतरिक्ष',
    shortLabel: 'अंतरिक्ष',
    tagline: 'प्रक्षेपण, ISS मिशन और गहन अंतरिक्ष खगोल विज्ञान',
  },
  world: {
    label: 'विश्व समाचार',
    shortLabel: 'विश्व',
    tagline: 'वैश्विक कूटनीति, समुद्री सुरक्षा और नीति',
  },
  india: {
    label: 'भारत समाचार',
    shortLabel: 'भारत',
    tagline: 'राष्ट्रीय नीति, शासन और नागरिक समाचार',
  },
};

const IMPACT_LABEL_HI: Record<string, string> = {
  'Lead Story': 'मुख्य समाचार',
  'AI Research': 'एआई शोध',
  'Gov Advisory': 'सरकारी अलर्ट',
  'Public Health': 'जन स्वास्थ्य',
  'Space Ops': 'अंतरिक्ष अभियान',
  Global: 'वैश्विक',
  'India Dispatch': 'भारत समाचार',
};

const WEEKDAY_HI: Record<string, string> = {
  monday: 'सोमवार',
  tuesday: 'मंगलवार',
  wednesday: 'बुधवार',
  thursday: 'गुरुवार',
  friday: 'शुक्रवार',
  saturday: 'शनिवार',
  sunday: 'रविवार',
};

const MONTH_FULL_HI: Record<string, string> = {
  january: 'जनवरी',
  february: 'फ़रवरी',
  march: 'मार्च',
  april: 'अप्रैल',
  may: 'मई',
  june: 'जून',
  july: 'जुलाई',
  august: 'अगस्त',
  september: 'सितंबर',
  october: 'अक्टूबर',
  november: 'नवंबर',
  december: 'दिसंबर',
};

const MONTH_SHORT_HI: Record<string, string> = {
  jan: 'जन',
  feb: 'फ़र',
  mar: 'मार्च',
  apr: 'अप्रै',
  may: 'मई',
  jun: 'जून',
  jul: 'जुला',
  aug: 'अग',
  sep: 'सितं',
  sept: 'सितं',
  oct: 'अक्टू',
  nov: 'नवं',
  dec: 'दिसं',
};

export function formatLocalizedDateLabel(dateLabel: string, lang: Language): string {
  if (lang !== 'hi' || !dateLabel) return dateLabel;
  const match = /^([A-Za-z]+),\s+([A-Za-z]+)\s+(\d{1,2}),\s+(\d{4})$/.exec(
    dateLabel.trim(),
  );
  if (!match) return dateLabel;
  const day = WEEKDAY_HI[match[1].toLowerCase()] ?? match[1];
  const month = MONTH_FULL_HI[match[2].toLowerCase()] ?? match[2];
  return `${day}, ${match[3]} ${month} ${match[4]}`;
}

export function formatLocalizedEdition(editionNumber: string, lang: Language): string {
  if (lang !== 'hi' || !editionNumber) return editionNumber;
  return editionNumber.replace(/^Edition\s+/i, 'संस्करण ');
}

export function formatLocalizedUpdatedAt(updatedAt: string, lang: Language): string {
  if (lang !== 'hi' || !updatedAt) return updatedAt;
  return updatedAt.replace(/^Updated\s+/i, 'अपडेट ');
}

export function formatLocalizedShortDate(publishedAt: string, lang: Language): string {
  if (lang !== 'hi' || !publishedAt) return publishedAt;
  const match = /^([A-Za-z]{3,4})\s+(\d{1,2}),\s+(\d{4})$/.exec(publishedAt.trim());
  if (!match) return publishedAt;
  const month = MONTH_SHORT_HI[match[1].toLowerCase()] ?? match[1];
  return `${match[2]} ${month} ${match[3]}`;
}

export function formatLocalizedReadTime(readTime: string, lang: Language): string {
  if (lang !== 'hi' || !readTime) return readTime;
  return readTime
    .replace(/\bmin\s+read\b/i, 'मि. पढ़ें')
    .replace(/\bmin\s+brief\b/i, 'मि. सारांश');
}

export const GRAPHIC_LABELS: Record<Language, Record<CategoryId, string>> = {
  en: {
    ai: 'Neural Systems',
    cyber: 'Threat Defense',
    health: 'Vitality & Science',
    space: 'Orbital & Deep Space',
    world: 'Global Dispatch',
    india: 'India Dispatch',
  },
  hi: {
    ai: 'न्यूरल सिस्टम',
    cyber: 'साइबर रक्षा',
    health: 'स्वास्थ्य एवं विज्ञान',
    space: 'अंतरिक्ष एवं कक्षा',
    world: 'वैश्विक संवाद',
    india: 'भारत संवाद',
  },
};

const FACTOR_LABEL_HI: Record<string, string> = {
  '24h High-Impact Pin': '24 घंटे उच्च-प्रभाव पिन',
  'Active exploitation alert': 'सक्रिय शोषण अलर्ट',
  'CVE / zero-day signal': 'CVE / ज़ीरो-डे संकेत',
  'High-risk event': 'उच्च-जोखिम घटना',
  'Policy / geopolitical shift': 'नीति / भू-राजनीतिक बदलाव',
  'Major milestone / policy': 'प्रमुख उपलब्धि / नीति',
  'Urgency / operational signal': 'तात्कालिक / अभियान संकेत',
  'Published ≤ 12h ago': '≤ 12 घंटे पहले प्रकाशित',
  'Published ≤ 24h ago': '≤ 24 घंटे पहले प्रकाशित',
  'Published ≤ 48h ago': '≤ 48 घंटे पहले प्रकाशित',
  'Published ≤ 72h ago': '≤ 72 घंटे पहले प्रकाशित',
  'Published within 7d': '7 दिनों के भीतर प्रकाशित',
  'In-depth brief': 'गहन सारांश',
  'Multi-paragraph brief': 'बहु-अनुच्छेद सारांश',
  'Standard summary': 'मानक सारांश',
  'Headline summary': 'संक्षिप्त शीर्षक',
};

export function localizeFactorLabel(label: string, lang: Language): string {
  if (lang !== 'hi') return label;
  if (FACTOR_LABEL_HI[label]) return FACTOR_LABEL_HI[label];
  const linkMatch = /^Links\s+(\d+)\s+other\s+beats?$/i.exec(label);
  if (linkMatch) {
    return `${linkMatch[1]} अन्य श्रेणियों से जुड़ा`;
  }
  return label;
}

export function localizeSignalTier(
  tier: 'High Signal' | 'Elevated' | 'Standard',
  lang: Language,
): string {
  if (lang !== 'hi') return tier;
  if (tier === 'High Signal') return 'उच्च संकेत';
  if (tier === 'Elevated') return 'महत्वपूर्ण';
  return 'सामान्य';
}

export function localizeStrength(
  strength: 'Strong' | 'Moderate',
  lang: Language,
): string {
  if (lang !== 'hi') return strength;
  return strength === 'Strong' ? 'मज़बूत' : 'मध्यम';
}

export function localizeSignalLabel(labelKey: SignalLabelKey, lang: Language): string {
  if (lang === 'hi') {
    switch (labelKey) {
      case 'futureDefining':
        return 'भविष्य-निर्माता';
      case 'highSignal':
        return 'उच्च संकेत';
      case 'worthKnowing':
        return 'जानने योग्य';
      case 'routine':
        return 'सामान्य';
      case 'lowSignal':
        return 'कम संकेत';
    }
  }
  switch (labelKey) {
    case 'futureDefining':
      return 'Future-defining';
    case 'highSignal':
      return 'High signal';
    case 'worthKnowing':
      return 'Worth knowing';
    case 'routine':
      return 'Routine';
    case 'lowSignal':
      return 'Low signal';
  }
}

const BEAT_SHORT_HI_MAP: Record<string, string> = {
  ai: 'AI',
  cyber: 'साइबर',
  health: 'स्वास्थ्य',
  space: 'अंतरिक्ष',
  world: 'विश्व',
  india: 'भारत',
};

export function localizeSignalReason(reason: SignalReason, lang: Language): string {
  if (lang !== 'hi') return reason.label;
  switch (reason.key) {
    case 'beatBase':
      return `${reason.beat ? BEAT_SHORT_HI_MAP[reason.beat] ?? reason.beat : ''} श्रेणी आधार`;
    case 'breakthrough':
      return `प्रमुख कीवर्ड (${reason.matched ?? ''})`;
    case 'policyRisk':
      return `नीति / जोखिम कीवर्ड (${reason.matched ?? ''})`;
    case 'researchUpgrade':
      return `शोध / अपडेट कीवर्ड (${reason.matched ?? ''})`;
    case 'lowSignalTopic':
      return `कम-प्राथमिकता संकेत (${reason.matched ?? ''})`;
    case 'keywordCap':
      return 'कीवर्ड बोनस सीमा (+3.0 अधिकतम)';
    case 'officialSource':
      return 'आधिकारिक / प्राथमिक स्रोत';
    case 'establishedSource':
      return 'प्रतिष्ठित प्रकाशक';
    case 'crossBeat':
      return `क्रॉस-बीट जुड़ाव (${reason.matched ?? ''})`;
    case 'publishedToday':
      return 'आज प्रकाशित';
    case 'publishedYesterday':
      return 'कल प्रकाशित';
    case 'older3Days':
      return '3+ दिन पुराना';
    case 'older7Days':
      return '7+ दिन पुराना';
    case 'scaleClamp':
      return reason.delta < 0 ? 'अधिकतम 10.0 सीमा समायोजन' : 'न्यूनतम 1.0 सीमा समायोजन';
  }
}

export function formatCountdown(startsAt: string, nowMs: number, lang: Language): string {
  const targetMs = Date.parse(startsAt);
  if (!Number.isFinite(targetMs)) return '';
  const diffMs = Math.max(0, targetMs - nowMs);
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (lang === 'hi') {
    if (days > 0) return `${days} दि ${hours} घं में`;
    if (hours > 0) return `${hours} घं ${minutes} मि में`;
    return `${Math.max(1, minutes)} मि में`;
  }
  if (days > 0) return `in ${days}d ${hours}h`;
  if (hours > 0) return `in ${hours}h ${minutes}m`;
  return `in ${Math.max(1, minutes)}m`;
}

export function localizeTrend(
  trend: 'Recurring' | 'Rising' | 'New',
  lang: Language,
): string {
  if (lang !== 'hi') return trend;
  if (trend === 'Recurring') return 'बार-बार';
  if (trend === 'Rising') return 'उभरता';
  return 'नया';
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Pure relative freshness label computed against an explicit reference timestamp
 * (never calling Date.now() inside React render).
 */
export function formatRelativeAge(
  publishedAtIso: string | undefined,
  referenceMs: number | undefined,
  lang: Language,
): string {
  if (!publishedAtIso || typeof referenceMs !== 'number') return '';
  const publishedMs = Date.parse(publishedAtIso);
  if (!Number.isFinite(publishedMs)) return '';

  const pubDate = new Date(publishedMs);
  const refDate = new Date(referenceMs);
  const pubUtcDay = Date.UTC(
    pubDate.getUTCFullYear(),
    pubDate.getUTCMonth(),
    pubDate.getUTCDate(),
  );
  const refUtcDay = Date.UTC(
    refDate.getUTCFullYear(),
    refDate.getUTCMonth(),
    refDate.getUTCDate(),
  );
  const diffDays = Math.max(0, Math.round((refUtcDay - pubUtcDay) / DAY_MS));

  if (lang === 'hi') {
    if (diffDays === 0) return 'आज';
    if (diffDays === 1) return 'कल';
    return `${diffDays} दिन पहले`;
  }
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays} days ago`;
}

export function getLocalizedCategory(cat: CategoryMeta, lang: Language) {
  if (lang === 'hi') {
    const hi = CATEGORY_HI[cat.id];
    return {
      ...cat,
      label: hi.label,
      shortLabel: hi.shortLabel,
      tagline: hi.tagline,
    };
  }
  return cat;
}

export function getLocalizedImpactLabel(label: string, lang: Language): string {
  if (lang !== 'hi') return label;
  return IMPACT_LABEL_HI[label] ?? label;
}

export function getLocalizedStory(
  item: NewsItem,
  lang: Language,
): LocalizedNewsContent & { readTime: string } {
  if (lang === 'hi' && item.hi && item.hi.title) {
    return {
      title: item.hi.title,
      summary: item.hi.summary || item.summary,
      keyTakeaways:
        Array.isArray(item.hi.keyTakeaways) && item.hi.keyTakeaways.length > 0
          ? item.hi.keyTakeaways
          : item.keyTakeaways,
      fullContent:
        Array.isArray(item.hi.fullContent) && item.hi.fullContent.length > 0
          ? item.hi.fullContent
          : item.fullContent,
      impactLabel:
        item.hi.impactLabel || getLocalizedImpactLabel(item.impactLabel, 'hi'),
      readTime: item.readTime,
    };
  }
  return {
    title: item.title,
    summary: item.summary,
    keyTakeaways: item.keyTakeaways,
    fullContent: item.fullContent,
    impactLabel: getLocalizedImpactLabel(item.impactLabel, lang),
    readTime: item.readTime,
  };
}

export const UI_COPY = {
  en: {
    latest: 'Latest',
    briefs: 'Briefs',
    brief: 'brief',
    briefsLower: 'briefs',
    playTicker: 'Play headlines ticker',
    pauseTicker: 'Pause headlines ticker',
    searchPlaceholder: 'Search headlines, CVEs, missions...',
    searchPlaceholderShort: 'Search briefs…',
    searchAriaLabel: 'Search headlines',
    clearSearch: 'Clear search',
    saved: 'Saved',
    saveForLater: 'Save for Later',
    saveArticle: 'Save article',
    removeBookmark: 'Remove bookmark',
    toggleTheme: 'Toggle theme',
    appearanceSettings: 'Appearance settings',
    glass: 'Glass',
    clear: 'Clear',
    frosted: 'Frosted',
    solid: 'Solid',
    readerText: 'Reader Text',
    normal: 'Normal',
    large: 'Large',
    xl: 'XL',
    dailyProgress: 'Daily Progress',
    readToday: 'read today',
    reset: 'Reset',
    resetProgress: 'Reset reading progress',
    unreadOnly: 'Unread Only',
    copyDailyDigest: 'Copy Daily Digest',
    copied: 'Copied!',
    read: 'Read',
    pin24h: '24h Pin',
    keyTakeaways: 'Key Takeaways',
    courtesy: 'Courtesy:',
    byAuthor: 'By',
    licenseLabel: 'Licence',
    translatedFromEnglish: 'Translated from English',
    readFullBrief: 'Read Full Brief',
    source: 'Source',
    original: 'Original',
    briefArrow: 'Brief →',
    focusBeat: 'Focus beat →',
    allTopics: 'All Topics',
    backToAllTopics: '← All Topics',
    story: 'story',
    stories: 'stories',
    savedTag: 'saved',
    unreadTag: 'unread',
    snapshotTitle: '6-Domain Snapshot',
    snapshotSubtitle: 'Top signal from each beat at a glance',
    listen6Beat: 'Listen to 6-Beat Brief',
    pauseBrief: 'Pause Brief',
    resumeBrief: 'Resume Brief',
    sixBeats: '6 Beats',
    caughtUpTitle: 'You’re all caught up on this view.',
    noMatchesTitle: 'No matching stories found',
    caughtUpBody: 'Toggle off Unread Only or reset your filters to browse all briefs.',
    noMatchesBody: 'Try clearing your search or switching back to All Topics.',
    resetFilters: 'Reset Filters',
    focus: 'Focus',
    compact: 'Compact',
    listen: 'Listen',
    pause: 'Pause',
    resume: 'Resume',
    close: 'Close',
    audioPlayerLabel: 'Audio Briefing Player',
    playbackSpeedAria: (rate: number) => `Playback speed ${rate}x. Click to change.`,
    playbackSpeedTitle: 'Change playback speed',
    pauseAudioAria: 'Pause audio briefing',
    resumeAudioAria: 'Resume audio briefing',
    stopAudio: 'Stop audio briefing',
    paused: 'Paused',
    narratorVoice: 'Narrator voice',
    defaultVoice: 'Default voice',
    readOriginalArticle: 'Read Original Article',
    copyLink: 'Copy Link',
    linkCopied: 'Link Copied',
    featuredAbove: 'Featured Above',
    privacy: 'Privacy',
    signalPrefix: 'Signal',
    topSignalTag: 'Top signal',
    signalLegendTitle: 'Signal scale',
    signalLegendItems: [
      { key: 'gold', label: '#1 Top signal / 8.5+ Future-defining' },
      { key: 'highSignal', label: '7.0–8.4 High signal' },
      { key: 'worthKnowing', label: '5.5–6.9 Worth knowing' },
      { key: 'routine', label: '4.0–5.4 Routine' },
      { key: 'lowSignal', label: '< 4.0 Low signal' },
    ],
    whyThisScore: 'Why this score?',
    sortLatest: 'Latest',
    sortHighestSignal: 'Highest Signal',
    highSignalOnly: 'High Signal only',
    tomorrow: 'Tomorrow',
    tomorrowBackToToday: 'Back to Today',
    tomorrowEyebrow: 'Ahead of the Curve',
    tomorrowTitle: 'Tomorrow',
    tomorrowSubtitle:
      'High-signal briefs to carry forward, upcoming scheduled milestones, and topics worth watching.',
    tomorrowTeaserCount: (count: number) =>
      count === 1
        ? 'Tomorrow: 1 event to watch'
        : `Tomorrow: ${count} things to watch`,
    tomorrowTeaserEmpty: 'Tomorrow: Top signals & watchlist',
    tomorrowTopSignalHeading: 'Top Signal Today',
    tomorrowScheduledHeading: 'Scheduled Tomorrow',
    tomorrowComingUpHeading: 'Coming Up',
    tomorrowExpected: 'Expected',
    tomorrowEmptyEvents:
      "No scheduled events added yet — here's today's top signal instead.",
    tomorrowWatchlistHeading: 'Watchlist',
    tomorrowWatchlistSubtitle:
      'Topics derived deterministically from today’s highest-signal briefs.',
    tomorrowAudioCta: "Hear today's 2-minute briefing",
    dialogAttributionSuffix:
      'Use Read Original Article above for the full publication and figures.',
    audioEyebrow: 'Daily Audio Edition',
    audioHeading: 'Short on time? Hear all 6 beats in 2 minutes.',
    audioSubtitle:
      "Hands-free browser audio covering today's top signal across AI, Cyber Security, Health, Space, World, and India News.",
    privacyEyebrow: 'Privacy by Design',
    privacyHeading: 'Independent intelligence. Zero tracking.',
    privacyPillars: [
      {
        title: 'Zero Tracking & Ads',
        description:
          "No cookies, no ad scripts, and no login wall between you and today's briefing.",
      },
      {
        title: 'Stays on Your Device',
        description:
          'Bookmarks, read progress, and appearance settings remain strictly inside your browser.',
      },
      {
        title: 'Open-License Sources',
        description:
          'Every brief credits public-domain, Open Government, or Creative Commons publishers with direct source links.',
      },
    ],
    intelEyebrow: 'Axion Intelligence Center',
    intelHeading: 'Know what matters. Understand why.',
    intelPrivacyBadge: '100% On-Device · 0 External Calls',
    intelTabs: {
      signals: 'Top Signals',
      cross: 'Cross-Domain',
      ask: 'Ask Axion',
      trends: 'Trend Memory',
    },
    intelSignalsDisclaimer:
      'Unified Signal Score (1–10) computed locally from beat relevance, topic keywords, official-source authority, and freshness — never inflated by article length.',
    intelCrossEmptyTitle: 'No strong cross-beat overlap in this edition.',
    intelCrossEmptyBody:
      'AxionBrief never invents connections. Cross-domain links appear only when two different beats share extracted entities and meet strict lexical similarity thresholds.',
    intelAskDesc: (total: number, savedCount: number) =>
      `Grounded local Q&A over today's ${total} briefs and your ${savedCount} saved ${savedCount === 1 ? 'story' : 'stories'}. Extracts matching lines verbatim — no generative AI or external servers.`,
    intelAskPlaceholder: "Ask e.g. 'What matters for India?' or 'CISA'",
    intelAskBtn: 'Ask',
    intelAskEmpty:
      "Tap a quick prompt above or type a question to query today's edition locally.",
    intelQuickPrompts: [
      'Top 5 today',
      'What matters for India?',
      'AI & Cyber links',
      'Check my saved briefs',
    ],
    intelQueryLabel: 'Query:',
    intelSavedBadge: 'Saved',
    intelMentionsLabel: (mentions: number, editions: number) =>
      `${mentions} mention${mentions === 1 ? '' : 's'} · ${editions} edition${editions === 1 ? '' : 's'}`,
    bannerPreviewPrefix: 'Preview',
    bannerLiveSignal: 'Live Signal',
    bannerClassic: 'Classic',
    bannerSwitchToClassic: 'Switch banner to Classic SVG mode',
    bannerSwitchTo3D: 'Switch banner to live 3D mode',
    intelMemoryLabel: 'Local IndexedDB Memory',
    intelMemoryCount: (count: number, max: number) =>
      `${count} / ${max} editions stored on this device`,
    intelMemoryUnavailable:
      'Unavailable in this browser session (private/restricted storage)',
    intelMemoryCleared: 'Local intelligence history cleared.',
    intelMemoryClearBtn: 'Clear Local Intelligence Data',
    intelMemoryUnavailableBody:
      'Top Signals, Cross-Domain links, and Ask Axion continue working in memory without storing any history.',
    intelDay1Title: 'Day 1 baseline captured',
    intelDay1Body: (max: number) =>
      `Today's edition entities have been snapshotted locally in your browser. Revisit on future editions (up to ${max} days) to automatically spot recurring topics and rising cross-beat shifts.`,
    openBrief: 'Open Brief',
    footerDesc:
      'The future, briefed in 2 minutes. Independent daily intelligence across AI, Cyber Security, Health, Space, World, and India News.',
    footerTagline: 'The future, briefed in 2 minutes.',
    topSignalLabel: 'Top Signal',
    briefsCountLabel: (n: number) => `${n} ${n === 1 ? 'brief' : 'briefs'}`,
    footerStatus: (sources: number) =>
      `${sources} Open Sources · 30m Auto-Sync · 100% Static`,
    footerBeatsHeading: 'News Beats',
    footerPubHeading: 'Publication',
    aboutMe: 'About Me',
    copyrightOpenFeeds: 'Copyright & Open Feeds',
    copyright: 'Copyright',
    contactUs: 'Contact Us',
    footerPrivacyLine: 'No logins · No tracking · Open-distribution sources',
    navAll: 'All',
    navLight: 'Light',
    navDark: 'Dark',
    backToTop: 'Top',
    infoAboutTitle: 'About AxionBrief',
    infoContactTitle: 'Get in Touch',
    infoCopyrightTitle: 'Copyright & Attribution',
    infoCopyrightDesc: 'Site ownership, publisher attribution, and content removal.',
    infoBuiltWithFocus: 'Built With Focus',
    infoSixBeats: '6 Daily Coverage Beats',
    infoDirectEmail: 'Direct Email',
    infoCopyEmail: 'Copy Email',
    infoOpenMail: 'Open Mail App',
    infoQuickMsg: 'Quick Message',
    infoYourName: 'Your Name',
    infoSubject: 'Subject',
    infoMessage: 'Message',
    infoNamePlaceholder: 'Alex Rivera',
    infoSubjectPlaceholder: 'Feedback or source tip',
    infoMsgPlaceholder: 'Share feedback, report a broken link, or suggest a news feed...',
    infoMailNote: 'Opens your default email app pre-filled (no server storage).',
    infoComposeEmail: 'Compose Email',
    infoSiteOwnership: 'Site Ownership',
    infoAttributionTitle: 'Third-Party Attribution & No Affiliation',
    infoDisclaimerTitle: 'Informational Disclaimer',
    infoTakedownTitle: 'Content Removal / Takedown',
    infoRequestRemoval: 'Request Removal',
  },
  hi: {
    latest: 'ताज़ा',
    briefs: 'समाचार',
    brief: 'समाचार',
    briefsLower: 'समाचार',
    playTicker: 'समाचार टिकर चलाएं',
    pauseTicker: 'समाचार टिकर रोकें',
    searchPlaceholder: 'सुर्खियां, CVE, मिशन खोजें...',
    searchPlaceholderShort: 'ब्रीफ खोजें…',
    searchAriaLabel: 'सुर्खियां खोजें',
    clearSearch: 'खोज साफ करें',
    saved: 'सहेजे गए',
    saveForLater: 'बाद के लिए सहेजें',
    saveArticle: 'लेख सहेजें',
    removeBookmark: 'बुकमार्क हटाएं',
    toggleTheme: 'थीम बदलें',
    appearanceSettings: 'दिखावट सेटिंग्स',
    glass: 'ग्लास',
    clear: 'स्पष्ट',
    frosted: 'फ्रॉस्टेड',
    solid: 'ठोस',
    readerText: 'पठन आकार',
    normal: 'सामान्य',
    large: 'बड़ा',
    xl: 'अति बड़ा',
    dailyProgress: 'दैनिक प्रगति',
    readToday: 'आज पढ़े',
    reset: 'रीसेट',
    resetProgress: 'पठन प्रगति रीसेट करें',
    unreadOnly: 'केवल अपठित',
    copyDailyDigest: 'दैनिक सारांश कॉपी करें',
    copied: 'कॉपी हो गया!',
    read: 'पढ़ा',
    pin24h: '24 घंटे पिन',
    keyTakeaways: 'मुख्य बिंदु',
    courtesy: 'सौजन्य:',
    byAuthor: 'लेखक:',
    licenseLabel: 'लाइसेंस',
    translatedFromEnglish: 'अंग्रेज़ी से अनूदित',
    readFullBrief: 'पूरा सारांश पढ़ें',
    source: 'स्रोत',
    original: 'मूल लेख',
    briefArrow: 'सारांश →',
    focusBeat: 'इस श्रेणी पर जाएं →',
    allTopics: 'सभी विषय',
    backToAllTopics: '← सभी विषय',
    story: 'समाचार',
    stories: 'समाचार',
    savedTag: 'सहेजे गए',
    unreadTag: 'अपठित',
    snapshotTitle: '6-क्षेत्र झलक',
    snapshotSubtitle: 'हर श्रेणी का प्रमुख संकेत एक नज़र में',
    listen6Beat: '6-बीट ऑडियो सुनें',
    pauseBrief: 'ऑडियो रोकें',
    resumeBrief: 'फिर से चलाएं',
    sixBeats: '6 श्रेणियां',
    caughtUpTitle: 'इस दृश्य में आपने सभी समाचार पढ़ लिए हैं।',
    noMatchesTitle: 'कोई मेल खाने वाला समाचार नहीं मिला',
    caughtUpBody: 'सभी समाचार देखने के लिए "केवल अपठित" बंद करें या फ़िल्टर रीसेट करें।',
    noMatchesBody: 'खोज साफ करके या "सभी विषय" चुनकर फिर प्रयास करें।',
    resetFilters: 'फ़िल्टर रीसेट करें',
    focus: 'फोकस',
    compact: 'संक्षिप्त',
    listen: 'सुनें',
    pause: 'रोकें',
    resume: 'चलाएं',
    close: 'बंद करें',
    audioPlayerLabel: 'ऑडियो सारांश प्लेयर',
    playbackSpeedAria: (rate: number) => `चलाने की गति ${rate}x। बदलने के लिए क्लिक करें।`,
    playbackSpeedTitle: 'चलाने की गति बदलें',
    pauseAudioAria: 'ऑडियो सारांश रोकें',
    resumeAudioAria: 'ऑडियो सारांश फिर से चलाएं',
    stopAudio: 'ऑडियो सारांश बंद करें',
    paused: 'रुका हुआ',
    narratorVoice: 'आवाज़ चुनें',
    defaultVoice: 'डिफ़ॉल्ट आवाज़',
    readOriginalArticle: 'मूल लेख पढ़ें',
    copyLink: 'लिंक कॉपी करें',
    linkCopied: 'लिंक कॉपी हुआ',
    featuredAbove: 'ऊपर प्रमुख',
    privacy: 'गोपनीयता',
    signalPrefix: 'सिग्नल',
    topSignalTag: 'शीर्ष सिग्नल',
    signalLegendTitle: 'सिग्नल पैमाना',
    signalLegendItems: [
      { key: 'gold', label: '#1 शीर्ष सिग्नल / 8.5+ भविष्य-निर्माता' },
      { key: 'highSignal', label: '7.0–8.4 उच्च संकेत' },
      { key: 'worthKnowing', label: '5.5–6.9 जानने योग्य' },
      { key: 'routine', label: '4.0–5.4 सामान्य' },
      { key: 'lowSignal', label: '< 4.0 कम संकेत' },
    ],
    whyThisScore: 'यह स्कोर क्यों?',
    sortLatest: 'नवीनतम',
    sortHighestSignal: 'उच्चतम सिग्नल',
    highSignalOnly: 'केवल उच्च सिग्नल',
    tomorrow: 'कल',
    tomorrowBackToToday: 'आज पर लौटें',
    tomorrowEyebrow: 'आने वाला परिदृश्य',
    tomorrowTitle: 'कल की झलक',
    tomorrowSubtitle:
      'आज के प्रमुख सिग्नल, आगामी निर्धारित कार्यक्रम और ध्यान रखने योग्य विषय।',
    tomorrowTeaserCount: (count: number) =>
      count === 1
        ? 'कल: ध्यान देने योग्य 1 कार्यक्रम'
        : `कल: ध्यान देने योग्य ${count} विषय`,
    tomorrowTeaserEmpty: 'कल: प्रमुख सिग्नल और वॉचलिस्ट',
    tomorrowTopSignalHeading: 'आज के शीर्ष सिग्नल',
    tomorrowScheduledHeading: 'कल के निर्धारित कार्यक्रम',
    tomorrowComingUpHeading: 'आने वाले कार्यक्रम',
    tomorrowExpected: 'संभावित',
    tomorrowEmptyEvents:
      'अभी कोई निर्धारित कार्यक्रम नहीं जोड़ा गया है — यहाँ आज के शीर्ष सिग्नल देखें।',
    tomorrowWatchlistHeading: 'वॉचलिस्ट',
    tomorrowWatchlistSubtitle:
      'आज के उच्च-सिग्नल समाचारों से स्थानीय रूप से निकाले गए विषय।',
    tomorrowAudioCta: 'आज की 2-मिनट ऑडियो ब्रीफिंग सुनें',
    dialogAttributionSuffix: 'पूर्ण रिपोर्ट और आंकड़ों के लिए ऊपर "मूल लेख पढ़ें" खोलें।',
    audioEyebrow: 'दैनिक ऑडियो संस्करण',
    audioHeading: 'समय कम है? 2 मिनट में सभी 6 श्रेणियां सुनें।',
    audioSubtitle:
      'एआई, साइबर सुरक्षा, स्वास्थ्य, अंतरिक्ष, विश्व और भारत समाचार के प्रमुख बिंदु अब बिना हाथ लगाए सुनें।',
    privacyEyebrow: 'गोपनीयता-प्रथम डिज़ाइन',
    privacyHeading: 'स्वतंत्र समाचार। शून्य ट्रैकिंग।',
    privacyPillars: [
      {
        title: 'शून्य ट्रैकिंग और विज्ञापन',
        description:
          'न कोई कुकी, न विज्ञापन स्क्रिप्ट, और न ही आज की खबरों के बीच कोई लॉगिन दीवार।',
      },
      {
        title: 'सब कुछ आपके डिवाइस पर',
        description:
          'बुकमार्क, पठन प्रगति और दिखावट सेटिंग्स पूरी तरह आपके ब्राउज़र में ही रहती हैं।',
      },
      {
        title: 'ओपन-लाइसेंस स्रोत',
        description:
          'हर समाचार सार्वजनिक डोमेन, ओपन गवर्नमेंट या क्रिएटिव कॉमन्स प्रकाशकों का सीधा लिंक और श्रेय देता है।',
      },
    ],
    intelEyebrow: 'एक्सियन इंटेलिजेंस सेंटर',
    intelHeading: 'जानें क्या महत्वपूर्ण है। समझें क्यों।',
    intelPrivacyBadge: '100% डिवाइस पर · 0 बाहरी कॉल',
    intelTabs: {
      signals: 'शीर्ष संकेत',
      cross: 'क्रॉस-डोमेन',
      ask: 'एक्सियन से पूछें',
      trends: 'ट्रेंड मेमोरी',
    },
    intelSignalsDisclaimer:
      'एकीकृत सिग्नल स्कोर (1–10) स्थानीय रूप से श्रेणी, विषय कीवर्ड, आधिकारिक स्रोत और ताज़ापन से निकाला जाता है — लेख की लंबाई से कभी प्रभावित नहीं होता।',
    intelCrossEmptyTitle: 'इस संस्करण में कोई मजबूत क्रॉस-बीट जुड़ाव नहीं है।',
    intelCrossEmptyBody:
      'AxionBrief कभी भी काल्पनिक संबंध नहीं बनाता। क्रॉस-डोमेन लिंक तभी दिखते हैं जब दो अलग-अलग श्रेणियों में समान संस्थाएं और पर्याप्त समानता मिले।',
    intelAskDesc: (total: number, savedCount: number) =>
      `आज के ${total} समाचारों और आपके ${savedCount} सहेजे गए लेखों पर आधारित स्थानीय प्रश्नोत्तरी। सटीक पंक्तियां सीधे मूल लेख से निकाली जाती हैं।`,
    intelAskPlaceholder: "पूछें जैसे 'भारत के लिए क्या अहम है?' या 'CISA'",
    intelAskBtn: 'पूछें',
    intelAskEmpty: 'आज के संस्करण से पूछने के लिए ऊपर कोई विकल्प चुनें या प्रश्न लिखें।',
    intelQuickPrompts: [
      'आज की शीर्ष 5 खबरें',
      'भारत के लिए क्या अहम है?',
      'एआई और साइबर जुड़ाव',
      'मेरे सहेजे गए लेख देखें',
    ],
    intelQueryLabel: 'प्रश्न:',
    intelSavedBadge: 'सहेजा गया',
    intelMentionsLabel: (mentions: number, editions: number) =>
      `${mentions} उल्लेख · ${editions} संस्करण`,
    bannerPreviewPrefix: 'पूर्वावलोकन',
    bannerLiveSignal: 'लाइव सिग्नल',
    bannerClassic: 'क्लासिक',
    bannerSwitchToClassic: 'क्लासिक SVG मोड पर स्विच करें',
    bannerSwitchTo3D: 'लाइव 3D मोड पर स्विच करें',
    intelMemoryLabel: 'स्थानीय IndexedDB मेमोरी',
    intelMemoryCount: (count: number, max: number) =>
      `इस डिवाइस पर ${count} / ${max} संस्करण सहेजे गए`,
    intelMemoryUnavailable: 'इस ब्राउज़र सत्र में अनुपलब्ध (निजी/प्रतिबंधित स्टोरेज)',
    intelMemoryCleared: 'स्थानीय इंटेलिजेंस इतिहास साफ कर दिया गया।',
    intelMemoryClearBtn: 'स्थानीय डेटा साफ करें',
    intelMemoryUnavailableBody:
      'शीर्ष संकेत, क्रॉस-डोमेन लिंक और प्रश्नोत्तरी बिना कोई इतिहास सहेजे मेमोरी में काम करते रहते हैं।',
    intelDay1Title: 'दिन 1 का आधार रिकॉर्ड हो गया',
    intelDay1Body: (max: number) =>
      `आज के संस्करण की प्रमुख संस्थाएं आपके ब्राउज़र में स्थानीय रूप से सहेजी गई हैं। आगे के संस्करणों (${max} दिनों तक) में बार-बार आने वाले विषय स्वतः दिखेंगे।`,
    openBrief: 'सारांश खोलें',
    footerDesc:
      'भविष्य, सिर्फ 2 मिनट में। एआई, साइबर सुरक्षा, स्वास्थ्य, अंतरिक्ष, विश्व और भारत समाचार का स्वतंत्र दैनिक सारांश।',
    footerTagline: 'भविष्य, सिर्फ 2 मिनट में।',
    topSignalLabel: 'शीर्ष सिग्नल',
    briefsCountLabel: (n: number) => `${n} संक्षिप्त`,
    footerStatus: (sources: number) =>
      `${sources} ओपन स्रोत · 30 मिनट ऑटो-सिंक · 100% स्टैटिक`,
    footerBeatsHeading: 'समाचार श्रेणियां',
    footerPubHeading: 'प्रकाशन',
    aboutMe: 'मेरे बारे में',
    copyrightOpenFeeds: 'कॉपीराइट और ओपन फ़ीड',
    copyright: 'कॉपीराइट',
    contactUs: 'संपर्क करें',
    footerPrivacyLine: 'कोई लॉगिन नहीं · कोई ट्रैकिंग नहीं · ओपन-डिस्ट्रीब्यूशन स्रोत',
    navAll: 'सभी',
    navLight: 'लाइट',
    navDark: 'डार्क',
    backToTop: 'ऊपर',
    infoAboutTitle: 'AxionBrief के बारे में',
    infoContactTitle: 'संपर्क करें',
    infoCopyrightTitle: 'कॉपीराइट और श्रेय',
    infoCopyrightDesc: 'साइट स्वामित्व, प्रकाशक श्रेय और सामग्री हटाने की जानकारी।',
    infoBuiltWithFocus: 'उद्देश्य के साथ निर्मित',
    infoSixBeats: '6 दैनिक समाचार श्रेणियां',
    infoDirectEmail: 'सीधा ईमेल',
    infoCopyEmail: 'ईमेल कॉपी करें',
    infoOpenMail: 'मेल ऐप खोलें',
    infoQuickMsg: 'त्वरित संदेश',
    infoYourName: 'आपका नाम',
    infoSubject: 'विषय',
    infoMessage: 'संदेश',
    infoNamePlaceholder: 'आपका नाम लिखें',
    infoSubjectPlaceholder: 'प्रतिक्रिया या स्रोत सुझाव',
    infoMsgPlaceholder: 'प्रतिक्रिया दें, टूटा लिंक बताएं या नया फ़ीड सुझाएं...',
    infoMailNote: 'यह आपका डिफ़ॉल्ट ईमेल ऐप पूर्व-भरे संदेश के साथ खोलता है (कोई सर्वर संग्रह नहीं)।',
    infoComposeEmail: 'ईमेल लिखें',
    infoSiteOwnership: 'साइट स्वामित्व',
    infoAttributionTitle: 'तृतीय-पक्ष श्रेय और असंबद्धता',
    infoDisclaimerTitle: 'सूचनात्मक अस्वीकरण',
    infoTakedownTitle: 'सामग्री हटाना / संशोधन',
    infoRequestRemoval: 'हटाने का अनुरोध करें',
  },
} as const;
