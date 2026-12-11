import type { ChartPoint } from './patternRules';
import { chartGeometry } from './PainChart';

// The home moment: the cycle as a clock face, day 1 at the top, one segment per day,
// darker where the average logged pain was higher. Built only from the user's diary.
const low = [246, 214, 228];
const high = [156, 34, 92];
export function painShade(pain: number) {
  const t = Math.max(0, Math.min(1, pain / 10));
  return 'rgb(' + low.map((value, index) => Math.round(value + (high[index] - value) * t)).join(',') + ')';
}

export function CycleRing({ points, size = 184 }: { points: ChartPoint[]; size?: number }) {
  const { maxDay, means } = chartGeometry(points, 1, 1);
  const days = Math.max(28, Math.min(45, maxDay));
  const byDay = new Map(means.map(item => [item.day, item.mean]));
  const peak = means.reduce<{ day: number; mean: number } | null>((best, item) => !best || item.mean > best.mean ? item : best, null);
  const center = size / 2;
  const radius = size / 2 - 22;
  const gap = 0.018;
  const angle = (day: number) => (day / days) * Math.PI * 2 - Math.PI / 2;
  const at = (theta: number, r: number) => [center + r * Math.cos(theta), center + r * Math.sin(theta)].map(value => value.toFixed(2));
  const arc = (index: number) => {
    const [x1, y1] = at(angle(index) + gap, radius);
    const [x2, y2] = at(angle(index + 1) - gap, radius);
    return `M ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2}`;
  };
  const marks = [1, 7, 14, 21].filter(day => day <= days);
  const label = peak
    ? `Cycle ring of ${days} days. ${points.length} pain ratings. Highest average ${peak.mean.toFixed(1)} out of 10 on cycle day ${peak.day}.`
    : 'Cycle ring: no pain ratings with a cycle day yet.';
  return <figure className="cycle-ring" style={{ width: size }}>
    <div className="ring-frame" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={label}>
        {Array.from({ length: days }, (_, index) => {
          const mean = byDay.get(index + 1);
          return <path key={index} d={arc(index)} className={mean === undefined ? 'ring-track' : 'ring-day'} style={mean === undefined ? undefined : { stroke: painShade(mean) }} />;
        })}
        {marks.map(day => {
          const [x, y] = at(angle(day - 0.5), radius + 15);
          return <text key={day} x={x} y={y} dy="3.5" textAnchor="middle" className="ring-mark">{day}</text>;
        })}
      </svg>
      <div className="ring-center" aria-hidden="true">
        {peak ? <><span>Worst day</span><strong>Day {peak.day}</strong><span>avg {peak.mean.toFixed(1)}/10</span></>
          : <><span>Your cycle</span><strong>Empty</strong><span>log a day to fill it</span></>}
      </div>
    </div>
    <figcaption className="ring-key">
      <span>Cycle days</span>
      <i style={{ background: `linear-gradient(90deg, ${painShade(0)}, ${painShade(10)})` }} aria-hidden="true" />
      <span>more pain</span>
    </figcaption>
  </figure>;
}
