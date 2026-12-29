import { parseHistory, recordFocus, summarizeFocus } from './history';

const at = (month: number, day: number, hour = 12) => new Date(2026, month - 1, day, hour).getTime();

describe('focus history', () => {
  it('adds rounds finished on the same day together', () => {
    const history = recordFocus(recordFocus({}, at(1, 5, 9), 25), at(1, 5, 21), 50);
    expect(history).toEqual({ '2026-01-05': { minutes: 75, rounds: 2 } });
  });

  it('summarizes the seven days that end today', () => {
    const history = recordFocus(recordFocus({}, at(1, 5), 25), at(1, 12), 40);
    const { week, today } = summarizeFocus(history, at(1, 12));

    expect(week.map(({ day }) => day)).toEqual([
      '2026-01-06',
      '2026-01-07',
      '2026-01-08',
      '2026-01-09',
      '2026-01-10',
      '2026-01-11',
      '2026-01-12'
    ]);
    expect(today).toMatchObject({ minutes: 40, rounds: 1, weekday: '一', isToday: true });
  });

  it('keeps a streak alive until a whole day is missed', () => {
    let history = {};
    for (const day of [8, 9, 10]) {
      history = recordFocus(history, at(1, day), 25);
    }
    expect(summarizeFocus(history, at(1, 10)).streak).toBe(3);
    expect(summarizeFocus(history, at(1, 11)).streak).toBe(3);
    expect(summarizeFocus(history, at(1, 12)).streak).toBe(0);
  });

  it('forgets days beyond the storage limit', () => {
    let history = {};
    for (let day = 0; day < 100; day += 1) {
      history = recordFocus(history, at(1, 1 + day), 25);
    }
    expect(Object.keys(history)).toHaveLength(90);
    expect(history).not.toHaveProperty('2026-01-01');
  });

  it('ignores malformed records', () => {
    expect(parseHistory(undefined)).toEqual({});
    expect(
      parseHistory({
        '2026-01-05': { minutes: 25, rounds: 1 },
        '2026-01-06': { minutes: 'x', rounds: 1 },
        '2026-01-07': null,
        today: { minutes: 25, rounds: 1 }
      })
    ).toEqual({ '2026-01-05': { minutes: 25, rounds: 1 } });
  });
});
