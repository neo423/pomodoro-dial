import {
  advanceSession,
  createSession,
  editSessionMinutes,
  pauseSession,
  restoreSession,
  selectPhase,
  serializeSession,
  startSession,
  tickSession
} from './session';
import type { PomodoroSession } from './session';

const MINUTE = 60_000;
const NOON = new Date(2026, 0, 15, 12).getTime();

function finish(session: PomodoroSession, now = NOON): PomodoroSession {
  return tickSession(startSession(session, now), now + session.timer.remainingMilliseconds);
}

describe('pomodoro session', () => {
  it('runs four focus rounds with short breaks, then a long break and a new set', () => {
    let session = createSession(25);
    const phases: string[] = [];
    for (let step = 0; step < 8; step += 1) {
      phases.push(session.phase);
      session = advanceSession(finish(session));
    }

    expect(phases).toEqual([
      'focus',
      'shortBreak',
      'focus',
      'shortBreak',
      'focus',
      'shortBreak',
      'focus',
      'longBreak'
    ]);
    expect(session).toMatchObject({ phase: 'focus', completedRounds: 0 });
  });

  it('counts a finished round once, even when ticks repeat', () => {
    const finished = finish(createSession(1));
    expect(finished.completedRounds).toBe(1);
    expect(tickSession(finished, NOON + 10 * MINUTE)).toBe(finished);
  });

  it('begins a new set when the long break is skipped', () => {
    const skipped = selectPhase(
      advanceSession(finish({ ...createSession(1), completedRounds: 3 })),
      'focus'
    );
    expect(skipped.completedRounds).toBe(4);
    expect(finish(skipped).completedRounds).toBe(1);
  });

  it('remembers a duration per phase', () => {
    const onBreak = editSessionMinutes(selectPhase(createSession(45), 'shortBreak'), 8);
    const focus = selectPhase(onBreak, 'focus');
    expect(focus.timer.selectedMinutes).toBe(45);
    expect(selectPhase(focus, 'shortBreak').timer.selectedMinutes).toBe(8);
  });

  it('refuses to switch phase during a countdown', () => {
    const running = startSession(createSession(25), NOON);
    expect(selectPhase(running, 'shortBreak')).toBe(running);
  });
});

describe('restoring a stored session', () => {
  const running = startSession(createSession(25), NOON);
  const stored = serializeSession(running, NOON);

  it('continues a running countdown from its deadline', () => {
    const restored = restoreSession(stored, NOON + 10 * MINUTE)!;
    expect(restored.timer.state).toBe('running');
    expect(restored.timer.remainingMilliseconds).toBe(15 * MINUTE);
  });

  it('shows a countdown that ended moments ago as finished', () => {
    const restored = restoreSession(stored, NOON + 27 * MINUTE)!;
    expect(restored.timer.state).toBe('finished');
    expect(restored.completedRounds).toBe(1);
  });

  it('closes a countdown that ended long ago without ringing', () => {
    expect(restoreSession(stored, NOON + 90 * MINUTE)).toMatchObject({
      phase: 'shortBreak',
      completedRounds: 1,
      timer: { state: 'idle' }
    });
  });

  it('credits focus time to the day the countdown ended, across midnight', () => {
    const lateNight = new Date(2026, 0, 15, 23, 50).getTime();
    const late = serializeSession(startSession(createSession(25), lateNight), lateNight);
    expect(restoreSession(late, lateNight + 8 * 60 * MINUTE)?.history).toEqual({
      '2026-01-16': { minutes: 25, rounds: 1 }
    });
  });

  it('keeps the exact paused time', () => {
    const paused = pauseSession(running, NOON + 28_000);
    expect(restoreSession(serializeSession(paused, NOON), NOON + MINUTE)).toEqual(paused);
  });

  it('starts a fresh set on a new day but keeps the chosen durations', () => {
    const idle = { ...createSession(45), completedRounds: 2 };
    expect(restoreSession(serializeSession(idle, NOON), NOON + 24 * 60 * MINUTE)).toEqual(
      createSession(45)
    );
  });

  it('resets a deadline that a clock change pushed out of range', () => {
    expect(restoreSession(stored, NOON - 5 * 60 * MINUTE)?.timer).toMatchObject({
      state: 'idle',
      remainingMilliseconds: 25 * MINUTE
    });
  });

  it.each([
    null,
    '',
    '{',
    '[]',
    '{"phase":"focus"}',
    stored.replace('"focus"', '"nap"'),
    stored.replace('"running"', '"paused"'),
    stored.replace('"completedRounds":0', '"completedRounds":9'),
    stored.replace('"shortBreak":5', '"shortBreak":0')
  ])('rejects malformed data %#', (value) => {
    expect(restoreSession(value, NOON)).toBeNull();
  });
});
