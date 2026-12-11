import { jsPDF } from 'jspdf';
import { chartGeometry } from './PainChart';
import type { ChartPoint } from './patternRules';

type Section = { heading: string; lines: string[] };

export function createBriefPdf(sections: Section[], footer: string, chart: ChartPoint[] = []) {
  const document = new jsPDF({ format: 'letter', unit: 'pt', compress: true });
  const margin = 44;
  const width = document.internal.pageSize.getWidth() - margin * 2;

  const fitted = (fontSize: number) => {
    document.setFontSize(fontSize);
    return sections.map(section => ({ ...section, wrapped: section.lines.flatMap(line => {
      const text = document.splitTextToSize(line.replace(/\s+/g, ' '), width) as string[];
      return text.length ? text : [''];
    }), trimmed: false }));
  };

  // Body runs from y=132 to the footer at 728 (section rule 15 + heading 15 + gap 3 = 33 each).
  const budget = 728 - 132 - 8;
  const measure = (rows: ReturnType<typeof fitted>, size: number, chartSpace: number) =>
    rows.reduce((height, row) => height + 33 + row.wrapped.length * (size + 3), 0) + chartSpace;
  let chartHeight = chart.length > 1 ? 118 : 0;
  let fontSize = 11;
  let rows = fitted(fontSize);
  while (fontSize > 8 && measure(rows, fontSize, chartHeight) > budget) {
    fontSize--;
    rows = fitted(fontSize);
  }
  // Still too long at the smallest size: drop the chart, then trim the longest sections.
  if (chartHeight && measure(rows, fontSize, chartHeight) > budget) {
    const room = budget - measure(rows, fontSize, 0);
    chartHeight = room >= 72 ? Math.floor(room) : 0;
  }
  while (measure(rows, fontSize, chartHeight) > budget) {
    const longest = rows.reduce((best, row) => row.wrapped.length > best.wrapped.length ? row : best);
    if (longest.wrapped.length <= 2) break;
    longest.wrapped = [...longest.wrapped.slice(0, longest.wrapped.length - (longest.trimmed ? 2 : 1)), '… more in the app'];
    longest.trimmed = true;
  }

  document.setProperties({ title: 'Patient-prepared visit brief', creator: 'Dismissed' });
  document.setTextColor('#6F666C').setFontSize(9).setFont('courier', 'normal').text('Dismissed · prepared by the patient', margin, 52);
  document.setTextColor('#231E28').setFontSize(29).setFont('times', 'bold').text('Patient-prepared visit brief', margin, 90);
  document.setFont('helvetica', 'normal').setFontSize(10).text('For discussion at your appointment', margin, 111);

  let y = 132;
  for (const section of rows) {
    document.setDrawColor('#D9CDD5').line(margin, y, margin + width, y);
    y += 15;
    document.setTextColor('#7A2E4F').setFont('helvetica', 'bold').setFontSize(10).text(section.heading, margin, y);
    y += 15;
    document.setTextColor('#231E28').setFont('helvetica', 'normal').setFontSize(fontSize);
    for (const line of section.wrapped) {
      document.text(line, margin, y);
      y += fontSize + 3;
    }
    if (section.heading === 'Diary coverage' && chartHeight) {
      drawChart(document, chart, margin, y + 2, Math.min(width, 360), chartHeight - 14);
      y += chartHeight;
    }
    y += 3;
  }
  document.setFontSize(8).setTextColor('#524651');
  document.text(document.splitTextToSize(footer, width), margin, Math.max(y + 5, 728));
  return document.output('blob');
}

function drawChart(document: jsPDF, points: ChartPoint[], left: number, top: number, width: number, height: number) {
  const { maxDay, x, y, means, pad } = chartGeometry(points, width, height);
  document.setFontSize(7).setTextColor('#524651').setDrawColor('#D9CDD5').setLineWidth(0.5);
  for (const value of [0, 5, 10]) {
    document.line(left + pad.left, top + y(value), left + width - pad.right, top + y(value));
    document.text(String(value), left + pad.left - 6, top + y(value) + 2.5, { align: 'right' });
  }
  for (const day of [1, Math.round((1 + maxDay) / 2), maxDay]) document.text('Day ' + day, left + x(day), top + height - 4, { align: 'center' });
  document.setFillColor('#B88AA3');
  for (const point of points) document.circle(left + x(point.cycleDay), top + y(point.pain), 1.8, 'F');
  document.setDrawColor('#7A2E4F').setLineWidth(1.4);
  for (let index = 1; index < means.length; index++) {
    document.line(left + x(means[index - 1].day), top + y(means[index - 1].mean), left + x(means[index].day), top + y(means[index].mean));
  }
  document.setFontSize(7).text('Pain (0–10) by cycle day · dots are ratings, line is the average', left + pad.left, top + height + 8);
}
