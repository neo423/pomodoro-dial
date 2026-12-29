import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as audio from './audio';
import { PomodoroTimerPage } from './PomodoroTimerPage';

function setDialBounds(dial: HTMLElement) {
  vi.spyOn(dial, 'getBoundingClientRect').mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 320,
    bottom: 320,
    width: 320,
    height: 320,
    toJSON: () => ({})
  });
}

function storedPreferences() {
  return JSON.parse(window.localStorage.getItem('pomodoroDial.preferences.v1')!);
}

function openSettings() {
  fireEvent.click(screen.getByRole('button', { name: '開啟設定' }));
}

describe('PomodoroTimerPage', () => {
  beforeEach(() => {
    vi.spyOn(Date, 'now').mockReturnValue(0);
  });

  afterEach(() => {
    vi.useRealTimers();
    document.title = '';
    delete document.documentElement.dataset.theme;
    delete document.documentElement.dataset.themeMode;
    document.querySelector('meta[name="theme-color"]')?.remove();
    vi.unstubAllGlobals();
  });

  it('shows the default 25 minute idle state', () => {
    render(<PomodoroTimerPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Pomodoro Dial' })).toHaveClass(
      'sr-only'
    );
    const startButton = screen.getByRole('button', { name: '開始倒數' });
    expect(within(startButton).getByText('25')).toBeVisible();
    expect(within(startButton).getByText('分鐘')).toBeVisible();
    expect(startButton).toBeVisible();
    expect(screen.getByRole('slider', { name: '設定倒數分鐘' })).toHaveAttribute(
      'aria-valuenow',
      '25'
    );
  });

  it('starts running and locks dial editing', async () => {
    const user = userEvent.setup();
    render(<PomodoroTimerPage />);
    const dial = screen.getByRole('slider', { name: '設定倒數分鐘' });
    setDialBounds(dial);

    await user.click(screen.getByRole('button', { name: '開始倒數' }));
    fireEvent.pointerDown(dial, { pointerId: 1, clientX: 320, clientY: 160 });

    expect(screen.getByRole('button', { name: '暫停倒數' })).toBeVisible();
    expect(dial).toHaveAttribute('aria-disabled', 'true');
    expect(dial).toHaveAttribute('aria-valuenow', '25');
  });

  it('allows a paused dial edit and resumes from the new whole minute', async () => {
    const user = userEvent.setup();
    render(<PomodoroTimerPage />);
    const dial = screen.getByRole('slider', { name: '設定倒數分鐘' });
    setDialBounds(dial);

    await user.click(screen.getByRole('button', { name: '開始倒數' }));
    await user.click(screen.getByRole('button', { name: '暫停倒數' }));
    fireEvent.pointerDown(dial, { pointerId: 2, clientX: 320, clientY: 160 });

    expect(dial).toHaveAttribute('aria-disabled', 'false');
    expect(dial).toHaveAttribute('aria-valuenow', '15');
    expect(screen.getByText('15:00')).toBeVisible();

    await user.click(screen.getByRole('button', { name: '繼續倒數' }));
    expect(screen.getByRole('button', { name: '暫停倒數' })).toBeVisible();
  });

  it('resets a paused timer to idle without losing the selected duration', async () => {
    const user = userEvent.setup();
    render(<PomodoroTimerPage />);

    await user.click(screen.getByRole('button', { name: '開始倒數' }));
    await user.click(screen.getByRole('button', { name: '暫停倒數' }));
    await user.click(screen.getByRole('button', { name: '重設計時器' }));

    const startButton = screen.getByRole('button', { name: '開始倒數' });
    expect(startButton).toBeVisible();
    expect(within(startButton).getByText('25')).toBeVisible();
  });

  it('reconciles against endAt and displays finished after a throttled interval', async () => {
    window.localStorage.setItem('lastDurationMinutes', '1');
    const user = userEvent.setup();
    render(<PomodoroTimerPage />);

    await user.click(screen.getByRole('button', { name: '開始倒數' }));
    vi.mocked(Date.now).mockReturnValue(75_000);
    fireEvent(document, new Event('visibilitychange'));

    expect(screen.getByRole('button', { name: '關閉完成提醒' })).toBeVisible();
    expect(screen.getByText('完成')).toBeVisible();
    expect(screen.getByText('關閉')).toBeVisible();
  });

  it('repeats the finished alarm until Close and then lines up a short break', () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    window.localStorage.setItem('lastDurationMinutes', '1');
    window.localStorage.setItem(
      'pomodoroDial.preferences.v1',
      '{"themeMode":"light","soundEnabled":true,"vibrationEnabled":false}'
    );
    const stopAudio = vi.fn();
    const playAlert = vi
      .spyOn(audio, 'playCompletionChime')
      .mockReturnValue(stopAudio);
    render(<PomodoroTimerPage />);

    fireEvent.click(screen.getByRole('button', { name: '開始倒數' }));
    vi.setSystemTime(75_000);
    fireEvent(document, new Event('visibilitychange'));

    expect(playAlert).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(4_400));
    expect(playAlert).toHaveBeenCalledTimes(3);
    expect(screen.getByRole('button', { name: '關閉完成提醒' })).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: '關閉完成提醒' }));

    expect(stopAudio).toHaveBeenCalled();
    expect(within(screen.getByRole('button', { name: '開始倒數' })).getByText('5')).toBeVisible();
    expect(screen.getByRole('button', { name: '短休息' })).toHaveAttribute('aria-pressed', 'true');
    act(() => vi.advanceTimersByTime(4_400));
    expect(playAlert).toHaveBeenCalledTimes(3);
  });

  it('runs the supported vibration pattern and cleans up the alarm on unmount', () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    window.localStorage.setItem('lastDurationMinutes', '1');
    window.localStorage.setItem(
      'pomodoroDial.preferences.v1',
      '{"themeMode":"light","soundEnabled":true,"vibrationEnabled":true}'
    );
    const stopAudio = vi.fn();
    vi.spyOn(audio, 'playCompletionChime').mockReturnValue(stopAudio);
    const vibrate = vi.fn();
    vi.stubGlobal('navigator', { ...window.navigator, vibrate });
    const view = render(<PomodoroTimerPage />);

    fireEvent.click(screen.getByRole('button', { name: '開始倒數' }));
    vi.setSystemTime(75_000);
    fireEvent(document, new Event('visibilitychange'));

    expect(vibrate).toHaveBeenCalledWith([220, 130, 220]);
    act(() => vi.advanceTimersByTime(2_200));
    expect(vibrate).toHaveBeenCalledWith([220, 130, 220]);

    view.unmount();
    expect(stopAudio).toHaveBeenCalled();
    expect(vibrate).toHaveBeenLastCalledWith(0);
    const callCountAfterUnmount = vibrate.mock.calls.length;
    act(() => vi.advanceTimersByTime(4_400));
    expect(vibrate).toHaveBeenCalledTimes(callCountAfterUnmount);
  });

  it('keeps Finished visible without starting audio when sound is disabled', () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    window.localStorage.setItem('lastDurationMinutes', '1');
    window.localStorage.setItem(
      'pomodoroDial.preferences.v1',
      '{"themeMode":"light","soundEnabled":false,"vibrationEnabled":false}'
    );
    const playAlert = vi.spyOn(audio, 'playCompletionChime');
    render(<PomodoroTimerPage />);

    fireEvent.click(screen.getByRole('button', { name: '開始倒數' }));
    vi.setSystemTime(75_000);
    fireEvent(document, new Event('visibilitychange'));
    act(() => vi.advanceTimersByTime(4_400));

    expect(playAlert).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: '關閉完成提醒' })).toBeVisible();
  });

  it('stops finished audio immediately when sound is turned off and resumes one loop', () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    window.localStorage.setItem('lastDurationMinutes', '1');
    window.localStorage.setItem(
      'pomodoroDial.preferences.v1',
      '{"themeMode":"light","soundEnabled":true,"vibrationEnabled":false}'
    );
    const stopAudio = vi.fn();
    const playAlert = vi
      .spyOn(audio, 'playCompletionChime')
      .mockReturnValue(stopAudio);
    render(<PomodoroTimerPage />);

    fireEvent.click(screen.getByRole('button', { name: '開始倒數' }));
    vi.setSystemTime(75_000);
    fireEvent(document, new Event('visibilitychange'));
    expect(playAlert).toHaveBeenCalledTimes(1);

    openSettings();
    fireEvent.click(screen.getByRole('switch', { name: '提示音' }));
    expect(stopAudio).toHaveBeenCalled();
    expect(screen.getByText('完成')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(4_400));
    expect(playAlert).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('switch', { name: '提示音' }));
    expect(playAlert).toHaveBeenCalledTimes(2);
    act(() => vi.advanceTimersByTime(2_200));
    expect(playAlert).toHaveBeenCalledTimes(3);
  });

  it('persists a dial change as the next launch duration', () => {
    render(<PomodoroTimerPage />);
    const dial = screen.getByRole('slider', { name: '設定倒數分鐘' });
    setDialBounds(dial);

    fireEvent.pointerDown(dial, { pointerId: 3, clientX: 160, clientY: 320 });

    expect(dial).toHaveAttribute('aria-valuenow', '30');
    expect(window.localStorage.getItem('lastDurationMinutes')).toBe('30');
  });

  it('removes every vibration setting trace when the Vibration API is unavailable', () => {
    vi.stubGlobal('navigator', { ...window.navigator, vibrate: undefined });
    const { container } = render(<PomodoroTimerPage />);
    openSettings();

    expect(screen.getByRole('switch', { name: '提示音' })).toBeVisible();
    expect(screen.queryByRole('switch', { name: '震動回饋' })).not.toBeInTheDocument();
    expect(screen.queryByText('震動回饋')).not.toBeInTheDocument();
    expect(container.querySelectorAll('.setting-list .setting-row')).toHaveLength(1);
    expect(container.querySelector('.setting-row + .setting-row')).not.toBeInTheDocument();
  });

  it('renders the vibration setting when the Vibration API is available', () => {
    vi.stubGlobal('navigator', { ...window.navigator, vibrate: vi.fn() });
    render(<PomodoroTimerPage />);
    openSettings();

    expect(screen.getByRole('switch', { name: '震動回饋' })).toBeVisible();
  });

  it('applies a quick preset when idle and clears presets away while running', async () => {
    const user = userEvent.setup();
    render(<PomodoroTimerPage />);

    await user.click(screen.getByRole('button', { name: '設定 45 分鐘' }));
    expect(screen.getByRole('slider', { name: '設定倒數分鐘' })).toHaveAttribute(
      'aria-valuenow',
      '45'
    );
    expect(screen.getByRole('button', { name: '設定 45 分鐘' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    await user.click(screen.getByRole('button', { name: '開始倒數' }));
    expect(screen.queryByRole('group', { name: '快速時間' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '短休息' })).toBeDisabled();
  });

  it('persists dark mode and follows system changes in auto mode', async () => {
    const themeColor = document.createElement('meta');
    themeColor.name = 'theme-color';
    themeColor.content = '#f3f1ec';
    document.head.append(themeColor);
    let prefersDark = true;
    const listeners = new Set<(event: MediaQueryListEvent) => void>();
    vi.stubGlobal('matchMedia', () => ({
      get matches() {
        return prefersDark;
      },
      media: '(prefers-color-scheme: dark)',
      onchange: null,
      addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) =>
        listeners.add(listener),
      removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) =>
        listeners.delete(listener),
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => true
    }));
    const user = userEvent.setup();
    render(<PomodoroTimerPage />);

    openSettings();
    await user.click(screen.getByRole('button', { name: '純黑' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(themeColor).toHaveAttribute('content', '#000000');
    expect(storedPreferences()).toMatchObject({ themeMode: 'dark', soundEnabled: true });

    await user.click(screen.getByRole('button', { name: '自動' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    prefersDark = false;
    act(() => {
      for (const listener of listeners) {
        listener({ matches: false } as MediaQueryListEvent);
      }
    });
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
    expect(themeColor).toHaveAttribute('content', '#f3f1ec');
  });

  it('prepares audio from the gesture that enables sound while running', async () => {
    window.localStorage.setItem(
      'pomodoroDial.preferences.v1',
      '{"themeMode":"light","soundEnabled":false,"vibrationEnabled":true}'
    );
    const audioContext = vi.fn();
    Object.defineProperty(window, 'AudioContext', {
      configurable: true,
      value: audioContext
    });
    const user = userEvent.setup();
    render(<PomodoroTimerPage />);

    await user.click(screen.getByRole('button', { name: '開始倒數' }));
    openSettings();
    await user.click(screen.getByRole('switch', { name: '提示音' }));
    await user.click(screen.getByRole('button', { name: '關閉設定' }));

    expect(audioContext).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: '暫停倒數' })).toBeVisible();
  });

  it('follows system theme changes through the legacy MediaQueryList API', async () => {
    let prefersDark = false;
    let listener: ((event: MediaQueryListEvent) => void) | undefined;
    const removeListener = vi.fn();
    vi.stubGlobal('matchMedia', () => ({
      get matches() {
        return prefersDark;
      },
      media: '(prefers-color-scheme: dark)',
      onchange: null,
      addListener: (nextListener: (event: MediaQueryListEvent) => void) => {
        listener = nextListener;
      },
      removeListener,
      dispatchEvent: () => true
    }));
    const user = userEvent.setup();
    const view = render(<PomodoroTimerPage />);

    openSettings();
    await user.click(screen.getByRole('button', { name: '自動' }));
    prefersDark = true;
    act(() => listener?.({ matches: true } as MediaQueryListEvent));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');

    view.unmount();
    expect(removeListener).toHaveBeenCalledTimes(1);
  });

  it('persists sound and vibration switches and suppresses disabled enhancements', async () => {
    const vibrate = vi.fn();
    vi.stubGlobal('navigator', { ...window.navigator, vibrate });
    const audioContext = vi.fn();
    Object.defineProperty(window, 'AudioContext', {
      configurable: true,
      value: audioContext
    });
    const user = userEvent.setup();
    render(<PomodoroTimerPage />);

    openSettings();
    await user.click(screen.getByRole('switch', { name: '提示音' }));
    await user.click(screen.getByRole('switch', { name: '震動回饋' }));
    expect(screen.getByRole('switch', { name: '提示音' })).toHaveAttribute(
      'aria-checked',
      'false'
    );
    expect(screen.getByRole('switch', { name: '震動回饋' })).toHaveAttribute(
      'aria-checked',
      'false'
    );

    await user.click(screen.getByRole('button', { name: '關閉設定' }));
    const dial = screen.getByRole('slider', { name: '設定倒數分鐘' });
    setDialBounds(dial);
    fireEvent.pointerDown(dial, { pointerId: 9, clientX: 320, clientY: 160 });
    await user.click(screen.getByRole('button', { name: '開始倒數' }));

    expect(vibrate).not.toHaveBeenCalled();
    expect(audioContext).not.toHaveBeenCalled();
    expect(storedPreferences()).toMatchObject({ soundEnabled: false, vibrationEnabled: false });
  });

  it('finishes and rings while animation frames are frozen in a background tab', () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 0));
    window.localStorage.setItem('lastDurationMinutes', '1');
    const playAlert = vi.spyOn(audio, 'playCompletionChime').mockReturnValue(() => undefined);
    render(<PomodoroTimerPage />);

    fireEvent.click(screen.getByRole('button', { name: '開始倒數' }));
    act(() => vi.advanceTimersByTime(30_000));
    expect(document.title).toBe('00:30 專注');
    act(() => vi.advanceTimersByTime(30_000));

    expect(playAlert).toHaveBeenCalledTimes(1);
    expect(document.title).toBe('專注結束');
  });

  it('keeps a running countdown across a reload', () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    const view = render(<PomodoroTimerPage />);
    fireEvent.click(screen.getByRole('button', { name: '開始倒數' }));
    view.unmount();

    vi.setSystemTime(10 * 60_000);
    render(<PomodoroTimerPage />);

    expect(screen.getByRole('button', { name: '暫停倒數' })).toBeVisible();
    act(() => vi.advanceTimersByTime(1_000));
    expect(screen.getByText('14:59')).toBeVisible();
  });

  it('starts the break straight from the finished screen and fills a round dot', () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    window.localStorage.setItem('lastDurationMinutes', '1');
    vi.spyOn(audio, 'playCompletionChime').mockReturnValue(() => undefined);
    render(<PomodoroTimerPage />);

    fireEvent.click(screen.getByRole('button', { name: '開始倒數' }));
    act(() => vi.advanceTimersByTime(60_000));
    expect(screen.getByRole('img', { name: '本輪已完成 1 / 4 次專注' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: '開始短休息 5 分鐘' }));

    expect(screen.getByRole('button', { name: '暫停倒數' })).toBeVisible();
    expect(screen.getByText('05:00')).toBeVisible();
  });

  it('stops at the ends of the scale instead of jumping across twelve o’clock', () => {
    render(<PomodoroTimerPage />);
    const dial = screen.getByRole('slider', { name: '設定倒數分鐘' });
    setDialBounds(dial);

    fireEvent.pointerDown(dial, { pointerId: 1, clientX: 20, clientY: 100 });
    fireEvent.pointerMove(dial, { pointerId: 1, clientX: 100, clientY: 20 });
    fireEvent.pointerMove(dial, { pointerId: 1, clientX: 220, clientY: 20 });
    expect(dial).toHaveAttribute('aria-valuenow', '60');
    fireEvent.pointerMove(dial, { pointerId: 1, clientX: 100, clientY: 20 });
    expect(Number(dial.getAttribute('aria-valuenow'))).toBe(56);
    fireEvent.pointerUp(dial, { pointerId: 1 });
  });

  it('winds up from zero when a drag starts at twelve o’clock', () => {
    render(<PomodoroTimerPage />);
    const dial = screen.getByRole('slider', { name: '設定倒數分鐘' });
    setDialBounds(dial);

    fireEvent.pointerDown(dial, { pointerId: 1, clientX: 160, clientY: 10 });
    fireEvent.pointerMove(dial, { pointerId: 1, clientX: 310, clientY: 160 });
    expect(dial).toHaveAttribute('aria-valuenow', '15');
  });

  it('starts and pauses with the space bar and resets with R', async () => {
    const user = userEvent.setup();
    render(<PomodoroTimerPage />);

    await user.keyboard(' ');
    expect(screen.getByRole('button', { name: '暫停倒數' })).toBeVisible();
    await user.keyboard('r');
    expect(screen.getByRole('button', { name: '暫停倒數' })).toBeVisible();
    await user.keyboard(' ');
    await user.keyboard('r');
    expect(screen.getByRole('button', { name: '開始倒數' })).toBeVisible();
  });

  it('leaves the notification switch off and explains why when permission is denied', async () => {
    vi.stubGlobal(
      'Notification',
      Object.assign(vi.fn(), { permission: 'default', requestPermission: async () => 'denied' })
    );
    const user = userEvent.setup();
    render(<PomodoroTimerPage />);
    openSettings();

    await user.click(screen.getByRole('switch', { name: '完成通知' }));

    expect(screen.getByRole('switch', { name: '完成通知' })).toHaveAttribute(
      'aria-checked',
      'false'
    );
    expect(screen.getByText('通知已被封鎖，請到瀏覽器的網站設定開啟')).toBeVisible();
  });

  it('previews a chosen sound once and rings with it at the chosen volume', () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    window.localStorage.setItem('lastDurationMinutes', '1');
    const preview = vi.spyOn(audio, 'previewSound').mockImplementation(() => undefined);
    const playAlert = vi.spyOn(audio, 'playCompletionChime').mockReturnValue(() => undefined);
    render(<PomodoroTimerPage />);

    openSettings();
    fireEvent.click(screen.getByRole('button', { name: '機械鈴' }));
    expect(preview).toHaveBeenLastCalledWith(expect.objectContaining({ sound: 'bell' }));
    const volume = screen.getByRole('slider', { name: '音量' });
    fireEvent.change(volume, { target: { value: '100' } });
    fireEvent.pointerUp(volume);
    expect(preview).toHaveBeenLastCalledWith(
      expect.objectContaining({ sound: 'bell', volume: 100 })
    );
    fireEvent.click(screen.getByRole('button', { name: '關閉設定' }));

    fireEvent.click(screen.getByRole('button', { name: '開始倒數' }));
    act(() => vi.advanceTimersByTime(60_000));
    expect(playAlert).toHaveBeenCalledWith({
      sound: 'bell',
      volume: 100,
      ignoreSilentMode: false
    });
  });

  it('switches a ringing alarm to the new sound without a separate preview', () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    window.localStorage.setItem('lastDurationMinutes', '1');
    const preview = vi.spyOn(audio, 'previewSound').mockImplementation(() => undefined);
    const stop = vi.fn();
    const playAlert = vi.spyOn(audio, 'playCompletionChime').mockReturnValue(stop);
    render(<PomodoroTimerPage />);
    fireEvent.click(screen.getByRole('button', { name: '開始倒數' }));
    act(() => vi.advanceTimersByTime(60_000));

    openSettings();
    fireEvent.click(screen.getByRole('button', { name: '頌缽' }));

    expect(preview).not.toHaveBeenCalled();
    expect(stop).toHaveBeenCalledTimes(1);
    expect(playAlert).toHaveBeenLastCalledWith(expect.objectContaining({ sound: 'bowl' }));
  });

  it('applies and stores a colorway', async () => {
    const user = userEvent.setup();
    render(<PomodoroTimerPage />);
    openSettings();

    await user.click(screen.getByRole('button', { name: '深海藍' }));

    expect(document.documentElement).toHaveAttribute('data-colorway', 'ocean');
    expect(storedPreferences()).toMatchObject({ colorway: 'ocean' });
  });

  it('adds a finished focus round to the summary, but not a break', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 15, 12));
    window.localStorage.setItem('lastDurationMinutes', '1');
    vi.spyOn(audio, 'playCompletionChime').mockReturnValue(() => undefined);
    render(<PomodoroTimerPage />);
    const summary = screen.getByRole('region', { name: '專注紀錄' });
    expect(within(summary).getByText('完成一輪就會記錄')).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: '開始倒數' }));
    act(() => vi.advanceTimersByTime(60_000));
    expect(within(summary).getByText('今天 1 分鐘')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '開始短休息 5 分鐘' }));
    act(() => vi.advanceTimersByTime(5 * 60_000));
    expect(within(summary).getByText('今天 1 分鐘')).toBeInTheDocument();
    expect(within(summary).getByText('1 輪')).toBeVisible();
  });

  describe('keeping the screen on', () => {
    afterEach(() => {
      Reflect.deleteProperty(navigator, 'wakeLock');
    });

    it('keeps the same lock into the alarm and lets go after five minutes', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(0);
      window.localStorage.setItem('lastDurationMinutes', '1');
      vi.spyOn(audio, 'playCompletionChime').mockReturnValue(() => undefined);
      const release = vi.fn(async () => undefined);
      const request = vi.fn(async () => ({ released: false, release, addEventListener: vi.fn() }));
      Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } });
      render(<PomodoroTimerPage />);
      expect(request).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole('button', { name: '開始倒數' }));
      await act(async () => undefined);
      expect(screen.getByText('螢幕保持開啟', { selector: '.awake-status' })).toBeVisible();

      act(() => vi.advanceTimersByTime(60_000));
      expect(screen.getByText('這一輪專注完成了')).toBeVisible();
      act(() => vi.advanceTimersByTime(4 * 60_000));
      expect(release).not.toHaveBeenCalled();

      act(() => vi.advanceTimersByTime(61_000));
      expect(release).toHaveBeenCalledTimes(1);
      expect(request).toHaveBeenCalledTimes(1);
    });

    it('warns when the screen cannot be kept on', async () => {
      const user = userEvent.setup();
      render(<PomodoroTimerPage />);
      await user.click(screen.getByRole('button', { name: '開始倒數' }));
      expect(screen.getByText('無法保持螢幕開啟，可能會自動鎖定')).toBeVisible();
    });

    it('says nothing about the screen when the user turned the setting off', async () => {
      window.localStorage.setItem(
        'pomodoroDial.preferences.v1',
        JSON.stringify({
          themeMode: 'light',
          soundEnabled: true,
          vibrationEnabled: true,
          keepAwakeEnabled: false
        })
      );
      const user = userEvent.setup();
      render(<PomodoroTimerPage />);
      await user.click(screen.getByRole('button', { name: '開始倒數' }));
      expect(screen.queryByText(/保持螢幕開啟/, { selector: '.awake-status' })).toBeNull();
    });
  });
});
