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

describe('PomodoroTimerPage', () => {
  beforeEach(() => {
    vi.spyOn(Date, 'now').mockReturnValue(0);
  });

  afterEach(() => {
    vi.useRealTimers();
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
    expect(screen.getByText('分鐘')).toBeVisible();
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

  it('repeats the finished alarm until Close and then restores the selected duration', () => {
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
    expect(within(screen.getByRole('button', { name: '開始倒數' })).getByText('1')).toBeVisible();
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

    fireEvent.click(screen.getByRole('switch', { name: '提示音' }));
    expect(stopAudio).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: '關閉完成提醒' })).toBeVisible();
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

  it('places the helper before three vertically ordered control sections', () => {
    vi.stubGlobal('navigator', { ...window.navigator, vibrate: vi.fn() });
    const { container } = render(<PomodoroTimerPage />);

    const helper = screen.getByText('點擊刻度或拖曳外圈設定時間');
    const primaryArea = screen.getByRole('group', { name: '計時器主要區域' });
    const controlSurface = screen.getByRole('region', { name: '快速設定與偏好' });
    const presetsHeading = screen.getByRole('heading', { name: '快速預設' });
    const themeHeading = screen.getByRole('heading', { name: '主題模式' });
    const settingsHeading = screen.getByRole('heading', { name: '設定' });

    expect(helper).toBeVisible();
    expect(primaryArea).toContainElement(helper);
    expect(primaryArea).toContainElement(screen.getByRole('slider', { name: '設定倒數分鐘' }));
    expect(primaryArea).not.toContainElement(controlSurface);
    expect(controlSurface).not.toContainElement(helper);
    expect(
      Boolean(helper.compareDocumentPosition(controlSurface) & Node.DOCUMENT_POSITION_FOLLOWING)
    ).toBe(true);
    expect(
      Boolean(presetsHeading.compareDocumentPosition(themeHeading) & Node.DOCUMENT_POSITION_FOLLOWING)
    ).toBe(true);
    expect(
      Boolean(themeHeading.compareDocumentPosition(settingsHeading) & Node.DOCUMENT_POSITION_FOLLOWING)
    ).toBe(true);
    expect(container.querySelector('.timer-controls')).not.toBeInTheDocument();

    for (const minutes of [15, 25, 30, 45, 60]) {
      expect(screen.getByRole('button', { name: `設定 ${minutes} 分鐘` })).toBeVisible();
    }
    expect(screen.getByRole('group', { name: '主題模式' })).toBeVisible();
    expect(screen.getByRole('switch', { name: '提示音' })).toHaveAttribute(
      'aria-checked',
      'true'
    );
    expect(screen.getByRole('switch', { name: '震動回饋' })).toHaveAttribute(
      'aria-checked',
      'true'
    );
  });

  it('removes every vibration setting trace when the Vibration API is unavailable', () => {
    vi.stubGlobal('navigator', { ...window.navigator, vibrate: undefined });
    const { container } = render(<PomodoroTimerPage />);

    expect(screen.queryByRole('switch', { name: '震動回饋' })).not.toBeInTheDocument();
    expect(screen.queryByText('震動回饋')).not.toBeInTheDocument();
    expect(container.querySelectorAll('.setting-list .setting-row')).toHaveLength(1);
    expect(container.querySelector('.setting-row + .setting-row')).not.toBeInTheDocument();
  });

  it('renders the vibration setting when the Vibration API is available', () => {
    vi.stubGlobal('navigator', { ...window.navigator, vibrate: vi.fn() });
    render(<PomodoroTimerPage />);

    expect(screen.getByRole('switch', { name: '震動回饋' })).toBeVisible();
  });

  it('applies a quick preset when editable and locks presets while running', async () => {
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
    expect(screen.getByRole('button', { name: '設定 15 分鐘' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '設定 60 分鐘' })).toBeDisabled();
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

    await user.click(screen.getByRole('button', { name: 'Dark' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(themeColor).toHaveAttribute('content', '#1e1d1a');
    expect(window.localStorage.getItem('pomodoroDial.preferences.v1')).toBe(
      '{"themeMode":"dark","soundEnabled":true,"vibrationEnabled":true}'
    );

    await user.click(screen.getByRole('button', { name: 'Auto' }));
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
    await user.click(screen.getByRole('switch', { name: '提示音' }));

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

    await user.click(screen.getByRole('button', { name: 'Auto' }));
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

    const dial = screen.getByRole('slider', { name: '設定倒數分鐘' });
    setDialBounds(dial);
    fireEvent.pointerDown(dial, { pointerId: 9, clientX: 320, clientY: 160 });
    await user.click(screen.getByRole('button', { name: '開始倒數' }));

    expect(vibrate).not.toHaveBeenCalled();
    expect(audioContext).not.toHaveBeenCalled();
    expect(window.localStorage.getItem('pomodoroDial.preferences.v1')).toBe(
      '{"themeMode":"light","soundEnabled":false,"vibrationEnabled":false}'
    );
  });
});
