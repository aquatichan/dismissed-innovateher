import type { ChartPoint } from './patternRules';
import { chartGeometry } from './PainChart';

// The home moment: one ring per cycle, one segment per day, coloured by the average pain
// logged on that day. Built only from the user's own diary, so it never shows invented data.
const low = [246, 219, 230];
const high = [176, 48, 106];
function shade(pain: number) {
  const t = Math.max(0, Math.min(1, pain / 10));
  return 'rgb(' + low.map((value, index) => Math.round(value + (high[index] - value) * t)).join(',') + ')';
}

export function CycleRing({ points, size = 168 }: { points: ChartPoint[]; size?: number }) {
  const { maxDay, means } = chartGeometry(points, 1, 1);
  const days = Math.max(28, Math.min(45, maxDay));
  const byDay = new Map(means.map(item => [item.day, item.mean]));
  const peak = means.reduce<{ day: number; mean: number } | null>((best, item) => !best || item.mean > best.mean ? item : best, null);
  const center = size / 2;
  const radius = size / 2 - 14;
  const gap = 0.035;
  const arc = (index: number) => {
    const start = (index / days) * Math.PI * 2 - Math.PI / 2 + gap;
    const end = ((index + 1) / days) * Math.PI * 2 - Math.PI / 2 - gap;
    const point = (angle: number) => (center + radius * Math.cos(angle)).toFixed(2) + ' ' + (center + radius * Math.sin(angle)).toFixed(2);
    return 'M ' + point(start) + ' A ' + radius + ' ' + radius + ' 0 0 1 ' + point(end);
  };
  const label = peak
    ? 'Cycle ring: ' + points.length + ' pain ratings. Highest average ' + peak.mean.toFixed(1) + ' out of 10 on cycle day ' + peak.day + '.'
    : 'Cycle ring: no pain ratings with a cycle day yet.';
  return <figure className="cycle-ring">
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={label}>
      {Array.from({ length: days }, (_, index) => {
        const mean = byDay.get(index + 1);
        return <path key={index} d={arc(index)} className={mean === undefined ? 'ring-track' : 'ring-day'} style={mean === undefined ? undefined : { stroke: shade(mean) }} />;
      })}
    </svg>
    <figcaption className="ring-center" aria-hidden="true">
      {peak ? <><span>Hardest day</span><strong>Day {peak.day}</strong><span>{peak.mean.toFixed(1)}/10 average</span></>
        : <><span>No ratings yet</span><strong>Log a day</strong></>}
    </figcaption>
  </figure>;
}
