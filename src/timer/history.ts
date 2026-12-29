export interface DayRecord {
  minutes: number;
  rounds: number;
}

/** Finished focus rounds keyed by local calendar day, e.g. "2026-01-05". */
export type FocusHistory = Record<string, DayRecord>;

export interface DaySummary extends DayRecord {
  day: string;
  weekday: string;
  isToday: boolean;
}

export interface FocusSummary {
  week: DaySummary[];
  today: DaySummary;
  streak: number;
}

const DAYS_KEPT = 90;
const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

export function localDay(at: number | Date): string {
  const date = new Date(at);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function daysBefore(now: number, days: number): Date {
  const date = new Date(now);
  // Noon avoids landing on the wrong day when daylight saving time changes.
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - days, 12);
}

export function recordFocus(history: FocusHistory, at: number, minutes: number): FocusHistory {
  const day = localDay(at);
  const current = history[day] ?? { minutes: 0, rounds: 0 };
  const next = {
    ...history,
    [day]: { minutes: current.minutes + minutes, rounds: current.rounds + 1 }
  };
  return Object.fromEntries(
    Object.entries(next)
      .sort(([left], [right]) => left.localeCompare(right))
      .slice(-DAYS_KEPT)
  );
}

export function summarizeFocus(history: FocusHistory, now = Date.now()): FocusSummary {
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = daysBefore(now, 6 - index);
    const day = localDay(date);
    return {
      day,
      weekday: WEEKDAYS[date.getDay()],
      isToday: index === 6,
      ...(history[day] ?? { minutes: 0, rounds: 0 })
    };
  });

  // An unfinished today does not break a streak that ran through yesterday.
  let streak = 0;
  for (let offset = week[6].rounds > 0 ? 0 : 1; offset < DAYS_KEPT; offset += 1) {
    if (!history[localDay(daysBefore(now, offset))]) {
      break;
    }
    streak += 1;
  }

  return { week, today: week[6], streak };
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) > 0;
}

export function parseHistory(value: unknown): FocusHistory {
  if (typeof value !== 'object' || value === null) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(value).filter(
      ([day, record]) =>
        /^\d{4}-\d{2}-\d{2}$/.test(day) && isCount(record?.minutes) && isCount(record?.rounds)
    )
  ) as FocusHistory;
}
