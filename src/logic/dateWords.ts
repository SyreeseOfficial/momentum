import { addDays, dateKey, nextWeekday, today as todayOf } from './dates';

export type DateWords = { text: string; date: string | null; time: string | null };

const WEEKDAYS: Record<string, number> = {
  sun: 0, sunday: 0, mon: 1, monday: 1, tue: 2, tues: 2, tuesday: 2, wed: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4, fri: 5, friday: 5, sat: 6, saturday: 6,
};
const pad = (n: number) => String(n).padStart(2, '0');

// "3pm" or "3:30pm" -> 'HH:mm'; also 24h like "15:00" or "09:30". A bare "3:30" stays text.
function clock(word: string, suffix?: string): string | null {
  const w = suffix ? `${word}${suffix}` : word;
  let m = /^(\d{1,2})(?::([0-5]\d))?(am|pm)$/i.exec(w);
  if (m) {
    const h = Number(m[1]);
    if (h < 1 || h > 12) return null;
    const pm = m[3].toLowerCase() === 'pm';
    return `${pad((h % 12) + (pm ? 12 : 0))}:${m[2] ?? '00'}`;
  }
  m = !suffix ? /^(0\d|1[3-9]|2[0-3]):([0-5]\d)$/.exec(word) : null;
  return m ? `${m[1]}:${m[2]}` : null;
}

// "30m", "2h", "1h30m", "90min" -> minutes (1 to 5999). Anything else is null.
export function duration(word: string): number | null {
  const m = /^(?:(\d{1,2})h(?:rs?|ours?)?)?(?:(\d{1,3})m(?:ins?|inutes?)?)?$/i.exec(word);
  if (!m || (!m[1] && !m[2])) return null;
  const n = Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0);
  return n > 0 ? n : null;
}

// Date and 'HH:mm' that is `minutes` from now, rounded UP to the next whole minute (so it is never early).
export function fromNow(now: Date, minutes: number): { date: string; time: string } {
  const at = new Date(Math.ceil((now.getTime() + minutes * 60000) / 60000) * 60000);
  return { date: dateKey(at), time: `${pad(at.getHours())}:${pad(at.getMinutes())}` };
}

// A time with no date means today, or tomorrow if that time has already passed.
export function impliedDate(time: string, now: Date): string {
  const todayKey = todayOf(now);
  return time > `${pad(now.getHours())}:${pad(now.getMinutes())}` ? todayKey : addDays(todayKey, 1);
}

// Reads a date and/or time off the END of a todo ("call mom fri 3pm") and strips it.
// `date` is only a date the user typed; for a lone time use impliedDate.
// If stripping would leave no text, nothing is parsed.
export function parseDateWords(input: string, now: Date): DateWords {
  const none = { text: input, date: null, time: null };
  const words = [...input.matchAll(/\S+/g)].map((m) => ({ w: m[0], at: m.index! }));
  const todayKey = todayOf(now);
  let date: string | null = null;
  let time: string | null = null;
  let end = words.length; // words[end..] are consumed
  let inWord = false; // a duration was read, so "in" may join it ("call mom in 30m")

  for (let pass = 0; pass < 2 && end > 0; pass++) {
    const last = words[end - 1].w;
    const prev = end > 1 ? words[end - 2].w : '';
    const low = last.toLowerCase();
    let t: string | null;
    let mins: number | null;
    // "call mom 30m": a duration is a whole reminder by itself, so it never mixes with other words.
    if (pass === 0 && (mins = duration(last))) {
      ({ date, time } = fromNow(now, mins));
      end -= 1;
      inWord = true;
      break;
    }
    if (!time && (t = clock(last))) { time = t; end -= 1; }
    else if (!time && prev && /^(am|pm)$/i.test(last) && (t = clock(prev, last))) { time = t; end -= 2; }
    else if (!date && (low === 'today' || low === 'tomorrow' || low === 'tmrw')) { date = low === 'today' ? todayKey : addDays(todayKey, 1); end -= 1; }
    else if (!date && low in WEEKDAYS) { date = nextWeekday(todayKey, WEEKDAYS[low]); end -= 1; }
    else break;
  }
  if (end === words.length) return none;
  // "meet at 3pm" / "gym on fri": drop the joining word too.
  const join = inWord ? /^(at|on|in)$/i : /^(at|on)$/i;
  if (end > 1 && join.test(words[end - 1].w)) end -= 1;
  else if (end === 0 || (end === 1 && join.test(words[0].w))) return none; // nothing left to be a todo

  return { text: input.slice(0, words[end - 1].at + words[end - 1].w.length), date, time };
}
