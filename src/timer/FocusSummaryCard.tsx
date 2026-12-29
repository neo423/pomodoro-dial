import { memo, useMemo } from 'react';
import { localDay, summarizeFocus } from './history';
import type { FocusHistory } from './history';

/** The scale never drops below this, so one short round does not fill the whole chart. */
const MINIMUM_SCALE_MINUTES = 60;

interface FocusSummaryCardProps {
  history: FocusHistory;
}

export const FocusSummaryCard = memo(function FocusSummaryCard({ history }: FocusSummaryCardProps) {
  const day = localDay(Date.now());
  const { week, today, streak } = useMemo(() => summarizeFocus(history), [history, day]);
  const scale = Math.max(MINIMUM_SCALE_MINUTES, ...week.map(({ minutes }) => minutes));

  return (
    <section className="summary-card" aria-label="專注紀錄">
      <div className="summary-card__today">
        <h2 className="summary-card__label">今日專注</h2>
        <p className="summary-card__value">
          {today.minutes}
          <span>分鐘</span>
        </p>
        <p className="summary-card__detail">
          {today.rounds > 0 || streak > 0
            ? `${today.rounds} 輪${streak > 1 ? `・連續 ${streak} 天` : ''}`
            : '完成一輪就會記錄'}
        </p>
      </div>
      <ol className="week-chart" aria-label="最近七天的專注分鐘數">
        {week.map(({ day: key, weekday, minutes, isToday }) => (
          <li
            className="week-chart__day"
            key={key}
            data-today={isToday}
            data-tooltip={`${minutes} 分鐘`}
          >
            <span className="week-chart__plot" aria-hidden="true">
              <span
                className="week-chart__bar"
                data-empty={minutes === 0}
                style={{ height: `${(minutes / scale) * 100}%` }}
              />
            </span>
            <span aria-hidden="true">{weekday}</span>
            <span className="sr-only">
              {isToday ? '今天' : `週${weekday}`} {minutes} 分鐘
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
});
