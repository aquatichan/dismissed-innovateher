import type { ChartPoint } from './patternRules';

// Pain by cycle day: every logged rating as a dot, plus the mean per cycle day as a line.
// Shared by the brief preview and the Patterns screen; the PDF draws the same geometry.
export function chartGeometry(points: ChartPoint[], width: number, height: number, pad = { left: 26, right: 18, top: 8, bottom: 20 }) {
  const maxDay = Math.max(7, ...points.map(point => point.cycleDay));
  const x = (day: number) => pad.left + ((day - 1) / Math.max(1, maxDay - 1)) * (width - pad.left - pad.right);
  const y = (pain: number) => pad.top + (1 - pain / 10) * (height - pad.top - pad.bottom);
  const byDay = new Map<number, number[]>();
  for (const point of points) byDay.set(point.cycleDay, [...(byDay.get(point.cycleDay) ?? []), point.pain]);
  const means = [...byDay].sort((a, b) => a[0] - b[0]).map(([day, values]) => ({ day, mean: values.reduce((sum, value) => sum + value, 0) / values.length }));
  return { maxDay, x, y, means, pad };
}

export function describeChart(points: ChartPoint[]) {
  const { means } = chartGeometry(points, 1, 1);
  const peak = means.reduce((best, item) => item.mean > best.mean ? item : best, means[0]);
  return points.length + ' pain ratings by cycle day. Highest average ' + peak.mean.toFixed(1) + '/10 on cycle day ' + peak.day + '.';
}

export function PainChart({ points, compact = false }: { points: ChartPoint[]; compact?: boolean }) {
  const width = 320;
  const height = compact ? 120 : 180;
  const { maxDay, x, y, means, pad } = chartGeometry(points, width, height);
  const ticks = [1, Math.round((1 + maxDay) / 2), maxDay];
  return <figure className={'pain-chart' + (compact ? ' compact' : '')}>
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={describeChart(points)}>
      {[0, 5, 10].map(value => <g key={value}>
        <line x1={pad.left} x2={width - pad.right} y1={y(value)} y2={y(value)} className="pain-chart-grid" />
        <text x={pad.left - 6} y={y(value) + 3} textAnchor="end" className="pain-chart-label">{value}</text>
      </g>)}
      {ticks.map(day => <text key={day} x={x(day)} y={height - 5} textAnchor="middle" className="pain-chart-label">Day {day}</text>)}
      {points.map(point => <circle key={point.date} cx={x(point.cycleDay)} cy={y(point.pain)} r={compact ? 2.4 : 3.2} className="pain-chart-dot" />)}
      {means.length > 1 && <polyline points={means.map(item => x(item.day) + ',' + y(item.mean)).join(' ')} className="pain-chart-mean" />}
    </svg>
    <figcaption>Pain (0–10) by cycle day · dots are ratings, line is the average</figcaption>
  </figure>;
}
