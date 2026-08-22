import {
  acknowledgeFinished,
  createTimerSnapshot,
  editTimerDuration,
  pauseTimer,
  resetTimer,
  startTimer,
  tickTimer
} from './timerMachine';

describe('timestamp timer state machine', () => {
  beforeEach(() => {
    vi.spyOn(Date, 'now').mockReturnValue(10_000);
  });

  it('moves idle to running and records an absolute endAt timestamp', () => {
    const running = startTimer(createTimerSnapshot(25));

    expect(running).toMatchObject({
      state: 'running',
      selectedMinutes: 25,
      remainingMilliseconds: 1_500_000,
      endAt: 1_510_000
    });
  });

  it('derives remaining time from endAt instead of accumulated ticks', () => {
    const running = startTimer(createTimerSnapshot(25));

    const afterAThrottledMinute = tickTimer(running, 70_000);

    expect(afterAThrottledMinute.remainingMilliseconds).toBe(1_440_000);
    expect(afterAThrottledMinute.endAt).toBe(1_510_000);
  });

  it('moves running to paused with timestamp-correct remaining time', () => {
    const running = startTimer(createTimerSnapshot(25));

    const paused = pauseTimer(running, 42_500);

    expect(paused).toMatchObject({
      state: 'paused',
      remainingMilliseconds: 1_467_500,
      endAt: null
    });
  });

  it('moves paused back to running from the exact paused duration', () => {
    const running = startTimer(createTimerSnapshot(25));
    const paused = pauseTimer(running, 42_500);

    const resumed = startTimer(paused, 100_000);

    expect(resumed.state).toBe('running');
    expect(resumed.endAt).toBe(1_567_500);
  });

  it('moves running to finished as soon as now reaches or passes endAt', () => {
    const running = startTimer(createTimerSnapshot(1), 2_000);

    expect(tickTimer(running, 62_000)).toMatchObject({
      state: 'finished',
      remainingMilliseconds: 0,
      endAt: null
    });
    expect(tickTimer(running, 90_000).state).toBe('finished');
  });

  it('lets paused editing replace remaining time with a whole-minute duration', () => {
    const paused = pauseTimer(startTimer(createTimerSnapshot(25), 0), 87_000);

    const edited = editTimerDuration(paused, 20);

    expect(edited).toMatchObject({
      state: 'paused',
      selectedMinutes: 20,
      remainingMilliseconds: 1_200_000,
      endAt: null
    });
  });

  it('ignores dial edits while running', () => {
    const running = startTimer(createTimerSnapshot(25), 0);
    expect(editTimerDuration(running, 45)).toEqual(running);
  });

  it('resets paused state to idle using the latest selected duration', () => {
    const paused = editTimerDuration(
      pauseTimer(startTimer(createTimerSnapshot(25), 0), 30_000),
      15
    );

    expect(resetTimer(paused)).toEqual(createTimerSnapshot(15));
  });

  it('acknowledges finished state and returns to the last duration', () => {
    const finished = tickTimer(startTimer(createTimerSnapshot(1), 0), 60_000);
    expect(acknowledgeFinished(finished)).toEqual(createTimerSnapshot(1));
  });
});
