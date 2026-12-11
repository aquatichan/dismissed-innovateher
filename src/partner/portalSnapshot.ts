import type { summarizeBrief } from '../Brief';

export type PortalSnapshot = {
  schema: 'dismissed-visit-brief-1';
  fictional: true;
  prepared: number;
  sections: { heading: string; lines: string[] }[];
  footer: string;
};
export function snapshotFromBrief(brief: ReturnType<typeof summarizeBrief>): PortalSnapshot {
  return { schema: 'dismissed-visit-brief-1', fictional: true, prepared: Date.now(), sections: brief.sections, footer: brief.footer };
}

export function isPortalSnapshot(value: unknown): value is PortalSnapshot {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as PortalSnapshot;
  return candidate.schema === 'dismissed-visit-brief-1' && candidate.fictional === true &&
    Number.isSafeInteger(candidate.prepared) && candidate.prepared > 0 && candidate.prepared < 8.64e15 &&
    typeof candidate.footer === 'string' && candidate.footer.length <= 300 &&
    Array.isArray(candidate.sections) && candidate.sections.length <= 6 &&
    candidate.sections.every(section => section && typeof section.heading === 'string' && section.heading.length <= 100 &&
      Array.isArray(section.lines) && section.lines.length <= 12 &&
      section.lines.every(line => typeof line === 'string' && line.length <= 350));
}
