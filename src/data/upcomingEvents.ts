import type { CategoryId } from '@/data/dailyBriefing';

/**
 * Editable list of upcoming events shown on the `#/tomorrow` view.
 *
 * HOW TO ADD OR EDIT REAL EVENTS:
 * 1. Add an entry inside `UPCOMING_EVENTS` below using a unique `id`.
 * 2. Set `startsAt` in ISO 8601 format WITH timezone offset (e.g. `+05:30` for IST).
 * 3. Use `status: 'scheduled'` for confirmed dates/times, or `status: 'expected'`
 *    for tentative windows (displayed with an "Expected" badge).
 * 4. Always use a real `https://` `sourceUrl`. Invalid or unsafe URLs are ignored.
 * 5. Events whose `startsAt` is in the past are automatically hidden.
 * 6. Replace or delete the `Sample:` placeholder entries below before publishing real dates.
 */
export interface UpcomingEvent {
  id: string;
  title: string;
  hiTitle?: string;
  beat: CategoryId;
  /** ISO 8601 timestamp with timezone, e.g. "2026-12-27T10:00:00+05:30" */
  startsAt: string;
  whyItMatters: string;
  hiWhyItMatters?: string;
  sourceName: string;
  sourceUrl: string;
  status: 'scheduled' | 'expected';
}

export const UPCOMING_EVENTS: UpcomingEvent[] = [
  {
    id: 'sample-space-launch',
    title: 'Sample: Replace with confirmed space mission or launch window',
    hiTitle: 'नमूना: यहाँ पुष्टि किए गए अंतरिक्ष मिशन या लॉन्च विंडो का शीर्षक जोड़ें',
    beat: 'space',
    startsAt: '2026-12-27T10:30:00+05:30',
    whyItMatters:
      'Sample placeholder showing how a confirmed scheduled event appears with its countdown and source link.',
    hiWhyItMatters:
      'यह नमूना दिखाता है कि पुष्टि किया गया आगामी कार्यक्रम काउंटडाउन और स्रोत लिंक के साथ कैसे दिखता है।',
    sourceName: 'NASA (Sample)',
    sourceUrl: 'https://www.nasa.gov/',
    status: 'scheduled',
  },
  {
    id: 'sample-cyber-advisory',
    title: 'Sample: Replace with expected security patch or policy release',
    hiTitle: 'नमूना: यहाँ संभावित सुरक्षा पैच या नीति जारी होने की सूचना जोड़ें',
    beat: 'cyber',
    startsAt: '2026-12-27T19:00:00+05:30',
    whyItMatters:
      'Sample placeholder demonstrating an unconfirmed expected window badged clearly as Expected.',
    hiWhyItMatters:
      'यह नमूना दिखाता है कि संभावित समय-सीमा को स्पष्ट रूप से "संभावित" बैज के साथ कैसे दिखाया जाता है।',
    sourceName: 'CISA (Sample)',
    sourceUrl: 'https://www.cisa.gov/',
    status: 'expected',
  },
  {
    id: 'sample-india-policy',
    title: 'Sample: Replace with upcoming RBI or national policy briefing',
    hiTitle: 'नमूना: यहाँ आगामी आरबीआई या राष्ट्रीय नीति ब्रीफिंग जोड़ें',
    beat: 'india',
    startsAt: '2026-12-28T11:00:00+05:30',
    whyItMatters:
      'Sample placeholder for domestic economic or governance updates relevant to India News readers.',
    hiWhyItMatters:
      'भारत समाचार पाठकों से जुड़े आगामी आर्थिक या शासन अपडेट के लिए नमूना प्रविष्टि।',
    sourceName: 'RBI (Sample)',
    sourceUrl: 'https://www.rbi.org.in/',
    status: 'expected',
  },
];

/**
 * Returns non-past upcoming events sorted chronologically (`startsAt` ascending).
 */
export function getUpcomingEvents(
  nowMs: number,
  events: readonly UpcomingEvent[] = UPCOMING_EVENTS,
): UpcomingEvent[] {
  return events
    .filter((event) => {
      const startsMs = Date.parse(event.startsAt);
      return Number.isFinite(startsMs) && startsMs > nowMs;
    })
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}
