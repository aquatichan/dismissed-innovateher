export type Choice = { id: string; label: string };
export type Answer = string | string[];
export type Answers = Record<string, Answer>;
type Condition = { item: string; option: string };
export type Item = {
  id: string; prompt: string; instruction?: string; kind: 'text' | 'number' | 'single' | 'multiple';
  choices?: Choice[]; min?: number; max?: number; when?: Condition;
};
export type Instrument = {
  schema: 'dismissed-instrument-1'; instrument: string; version: string; language: string; rightsReference: string;
  sourceUrl: string; title: string; introduction?: string; sections: { title: string; items: Item[] }[];
};

const id = (input: unknown): input is string => typeof input === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,49}$/.test(input);
const text = (input: unknown, limit = 4000): input is string => typeof input === 'string' && Boolean(input.trim()) && input.length <= limit;
const record = (input: unknown): input is Record<string, unknown> => typeof input === 'object' && input !== null && !Array.isArray(input);
const qualifiedUrl = (input: unknown) => {
  if (typeof input !== 'string') return false;
  try { return new URL(input).protocol === 'https:'; } catch { return false; }
};

export function readInstrument(input: unknown): Instrument {
  if (!record(input) || input.schema !== 'dismissed-instrument-1' || !id(input.instrument) ||
      !text(input.version, 60) || !text(input.language, 50) || !text(input.rightsReference, 250) ||
      !qualifiedUrl(input.sourceUrl) || !text(input.title, 300) ||
      (input.introduction !== undefined && !text(input.introduction)) ||
      !Array.isArray(input.sections) || input.sections.length < 1 || input.sections.length > 30) {
    throw new Error('The file is missing required instrument or rights metadata.');
  }

  const earlier = new Map<string, Set<string>>();
  for (const section of input.sections) {
    if (!record(section) || !text(section.title, 300) || !Array.isArray(section.items) || !section.items.length) throw new Error('Each section needs a title and at least one item.');
    for (const item of section.items) {
      if (!record(item) || !id(item.id) || !text(item.prompt) || earlier.has(item.id) ||
          !['text', 'number', 'single', 'multiple'].includes(String(item.kind)) || earlier.size >= 200 ||
          (item.instruction !== undefined && !text(item.instruction))) throw new Error('Items must have unique IDs, valid kinds, and prompt text.');
      const choices = new Set<string>();
      const isChoice = item.kind === 'single' || item.kind === 'multiple';
      if (isChoice) {
        if (!Array.isArray(item.choices) || item.choices.length < 2 || item.choices.length > 60) throw new Error('Choice items need 2–60 options.');
        for (const choice of item.choices) {
          if (!record(choice) || !id(choice.id) || !text(choice.label, 1000) || choices.has(choice.id)) throw new Error('Option IDs must be unique in each item.');
          choices.add(choice.id);
        }
      } else if (item.choices !== undefined) throw new Error('Only choice items can have response options.');
      const { min, max, when } = item;
      if (min !== undefined || max !== undefined) {
        if (item.kind !== 'number' || [min, max].some(value => value !== undefined && (typeof value !== 'number' || !Number.isFinite(value))) ||
            (typeof min === 'number' && typeof max === 'number' && min > max)) throw new Error('Invalid numeric bounds.');
      }
      if (when !== undefined && (!record(when) || !id(when.item) || !id(when.option) || !earlier.get(when.item)?.has(when.option))) {
        throw new Error('A skip rule must reference an earlier choice item and one of its options.');
      }
      earlier.set(item.id, choices);
    }
  }
  return input as Instrument;
}

export function visibleItems(instrument: Instrument, answers: Answers) {
  const visible = new Set<string>();
  for (const item of instrument.sections.flatMap(section => section.items)) {
    const condition = item.when;
    if (!condition || (visible.has(condition.item) && [answers[condition.item]].flat().includes(condition.option))) visible.add(item.id);
  }
  return visible;
}

export function retainVisible(instrument: Instrument, answers: Answers) {
  const visible = visibleItems(instrument, answers);
  return Object.fromEntries(Object.entries(answers).filter(([item, answer]) => visible.has(item) &&
    (Array.isArray(answer) ? Boolean(answer.length) : typeof answer === 'string' && Boolean(answer.trim()))));
}
