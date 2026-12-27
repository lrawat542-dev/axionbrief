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
 * 6. Events occurring strictly on tomorrow's IST calendar date appear under
 *    "Scheduled Tomorrow"; events beyond tomorrow appear under "Coming Up".
 *
 * COMMENTED EXAMPLES (copy inside `UPCOMING_EVENTS` and fill in verified details):
 *
 *   {
 *     id: 'space-launch-example',
 *     title: 'Confirmed mission or launch window title',
 *     hiTitle: 'पुष्टि किए गए मिशन या लॉन्च विंडो का शीर्षक',
 *     beat: 'space',
 *     startsAt: '2026-12-28T10:30:00+05:30',
 *     whyItMatters: 'Short one-sentence explanation of why readers should watch this.',
 *     hiWhyItMatters: 'पाठकों को इस पर नज़र क्यों रखनी चाहिए, इसका संक्षिप्त विवरण।',
 *     sourceName: 'NASA',
 *     sourceUrl: 'https://www.nasa.gov/',
 *     status: 'scheduled',
 *   },
 *   {
 *     id: 'cyber-advisory-example',
 *     title: 'Expected security patch or advisory window',
 *     hiTitle: 'संभावित सुरक्षा पैच या एडवाइजरी विंडो',
 *     beat: 'cyber',
 *     startsAt: '2026-12-28T19:00:00+05:30',
 *     whyItMatters: 'Tentative release window badged clearly as Expected.',
 *     hiWhyItMatters: 'संभावित समय-सीमा जिसे स्पष्ट रूप से "संभावित" बैज के साथ दिखाया जाएगा।',
 *     sourceName: 'CISA',
 *     sourceUrl: 'https://www.cisa.gov/',
 *     status: 'expected',
 *   },
 *   {
 *     id: 'india-policy-example',
 *     title: 'Upcoming RBI or national policy briefing',
 *     hiTitle: 'आगामी आरबीआई या राष्ट्रीय नीति ब्रीफिंग',
 *     beat: 'india',
 *     startsAt: '2026-12-29T11:00:00+05:30',
 *     whyItMatters: 'Key domestic economic or governance update to watch.',
 *     hiWhyItMatters: 'भारत समाचार पाठकों के लिए प्रमुख आर्थिक या शासन अपडेट।',
 *     sourceName: 'RBI',
 *     sourceUrl: 'https://www.rbi.org.in/',
 *     status: 'expected',
 *   },
 */
export interface UpcomingEvent {
  id: string;
  title: string;
  hiTitle?: string;
  beat: CategoryId;
  /** ISO 8601 timestamp with timezone, e.g. "2026-12-28T10:00:00+05:30" */
  startsAt: string;
  whyItMatters: string;
  hiWhyItMatters?: string;
  sourceName: string;
  sourceUrl: string;
  status: 'scheduled' | 'expected';
}

export const UPCOMING_EVENTS: UpcomingEvent[] = [];

const IST_DATE_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const DAY_MS = 24 * 60 * 60 * 1000;

export function getIstDateKey(ms: number): string {
  return IST_DATE_FORMATTER.format(new Date(ms));
}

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

/**
 * Splits future events strictly by IST calendar date (Asia/Kolkata):
 * - `tomorrowEvents`: events occurring on tomorrow's IST calendar date ONLY.
 * - `comingUpEvents`: all other future non-past events (e.g. beyond tomorrow).
 */
export function partitionUpcomingEvents(
  nowMs: number,
  events: readonly UpcomingEvent[] = UPCOMING_EVENTS,
): {
  tomorrowEvents: UpcomingEvent[];
  comingUpEvents: UpcomingEvent[];
} {
  const upcoming = getUpcomingEvents(nowMs, events);
  const tomorrowKey = getIstDateKey(nowMs + DAY_MS);
  const tomorrowEvents: UpcomingEvent[] = [];
  const comingUpEvents: UpcomingEvent[] = [];

  for (const ev of upcoming) {
    const evKey = getIstDateKey(Date.parse(ev.startsAt));
    if (evKey === tomorrowKey) {
      tomorrowEvents.push(ev);
    } else {
      comingUpEvents.push(ev);
    }
  }

  return { tomorrowEvents, comingUpEvents };
}
