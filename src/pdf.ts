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
    }) }));
  };

  const chartHeight = chart.length > 1 ? 118 : 0;
  // Compact long, bounded input while keeping a readable one-page handoff.
  let fontSize = 11;
  let rows = fitted(fontSize);
  while (fontSize > 8 && rows.reduce((height, row) => height + 25 + row.wrapped.length * (fontSize + 3), 0) + chartHeight > 560) {
    fontSize--;
    rows = fitted(fontSize);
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
