import type { SymptomKind } from '../model';
import { trainingExamples } from './corpus.ts';

const concepts = new Map<string, string>();
for (const [name, words] of Object.entries({
  anatomy: 'pelvic pelvis abdomen abdominal belly hips tummy stomach',
  painful: 'cramps cramp cramping aching aches ache pain painful hurt hurts hurting soreness sore',
  pressure: 'tight tightening contractions squeezes squeezed squeezing throbs throbbing stabbing stab sharp pressure knots',
  cycle: 'period periods cycle cycles menstrual menstruation',
  phase: 'starts start starting ends end beginning begins finishes finishing before after leading during',
  recurrence: 'monthly month second first third days day',
  leak: 'soaking soaked soak saturate saturated leaked leaks leaking leak gush',
  blood: 'bleeding bleed bled blood spots spotting spotted clots',
  product: 'pad pads tampon tampons liner liners',
  clothes: 'jeans pants underwear shorts clothing clothes',
  bowel: 'stool poo poop pooping bowel bowels bm',
  urine: 'pee peeing urine urinary bladder urinate urination',
  toilet: 'bathroom toilet restroom',
  cessation: 'skipped skip skipping missing missed stopped stay stayed sit sat cancelled cancel canceled left leave',
  obligations: 'school classes class lessons work shift gym practice training soccer rehearsals',
  rest: 'bed asleep awake rest nap sleep',
  variability: 'irregular unpredictable predict varies variable skip skipped spaced farther apart missing mia varies',
  interval: 'weeks months year fifty sixty forty seventeen twenty',
  hair: 'hair hairs facial fuzz',
  face: 'chin jaw jawline lip face scalp crown',
  growth: 'coarse wiry thick thicker growing grew thinning thinner wider widened',
  acne: 'acne breakout breakouts blemishes pimples',
  intimacy: 'sex intercourse penetration',
  analgesic: 'painkillers painkiller ibuprofen paracetamol tylenol advil midol naproxen medicine medication meds',

})) {
  for (const word of words.split(' ')) concepts.set(word, name);
}

function tokenize(text: string) {
  return text.toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+/gu) ?? [];
}

type Features = Map<string, number>;
const bias = 'bias';

function features(text: string): Features {
  const tokens = tokenize(text);
  const result = new Map([[bias, 1]]);
  for (const [index, token] of tokens.entries()) {
    result.set('word:' + token, 1);
    const concept = concepts.get(token);
    if (concept) result.set('concept:' + concept, 1.8);
    if (index > 0) result.set('phrase:' + tokens[index - 1] + ' ' + token, 0.85);

    const boundaryToken = '‹' + token + '›';
    for (let start = 0; start <= boundaryToken.length - 3; start += 1) {
      result.set('char:' + boundaryToken.slice(start, start + 3), 0.20);
    }
  }
  const semantic = [...new Set(tokens.flatMap(token => concepts.get(token) ?? []))].sort();
  for (const [index, concept] of semantic.entries()) {
    for (const next of semantic.slice(index + 1)) {
      result.set('pair:' + concept + '+' + next, 1.35);
    }
  }
  return result;
}

type Head = Map<string, number>;
type TrainedModel = Map<SymptomKind, Head>;

const epochs = 52;
const regularization = 0.007;
const sigmoid = (value: number) => 1 / (1 + Math.exp(-value));
const dot = (vector: Features, head: Head) => {
  let sum = 0;
  for (const [key, input] of vector) sum += (head.get(key) ?? 0) * input;
  return sum;
};

let trainedModel: TrainedModel | undefined;

function train(): TrainedModel {
  const examples = trainingExamples.map(([text, labels]) => ({ vector: features(text), labels }));
  const kinds = [...new Set(trainingExamples.flatMap(([, labels]) => labels))];
  const model: TrainedModel = new Map(kinds.map(kind => [kind, new Map([[bias, -1.5]])]));
  const sampleOrder = examples.map((_, index) => index);
  let seed = 42;
  for (let epoch = 0; epoch < epochs; epoch += 1) {
    const rate = 0.16 / (1 + 0.055 * epoch);
    // Seeded Fisher–Yates makes training order repeatable across browsers and runs.
    for (let index = sampleOrder.length - 1; index > 0; index -= 1) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const other = seed % (index + 1);
      [sampleOrder[index], sampleOrder[other]] = [sampleOrder[other], sampleOrder[index]];
    }
    for (const index of sampleOrder) {
      const { vector, labels } = examples[index];
      for (const [kind, head] of model) {
        const target = Number(labels.includes(kind));
        const error = (target - sigmoid(dot(vector, head))) * (target ? 1.45 : 1);
        for (const [key, input] of vector) {
          const weight = head.get(key) ?? 0;
          head.set(key, weight + rate * (error * input - regularization * weight));
        }
      }
    }
  }
  return model;
}

export function classify(text: string) {
  const model = trainedModel ??= train();
  const vector = features(text);

  return [...model].map(([kind, head]) => {
    const evidence = [...new Set(tokenize(text))]
      .map(word => ({ word, contribution: (head.get('word:' + word) ?? 0) + 1.8 * (head.get('concept:' + concepts.get(word)) ?? 0) }))
      .filter(token => token.contribution > 0.15)
      .sort((a, b) => b.contribution - a.contribution)
      .slice(0, 4)
      .map(token => token.word);
    return { kind, score: sigmoid(dot(vector, head)), evidence };
  }).sort((a, b) => b.score - a.score);
}

export const modelTraining = {
  examples: trainingExamples.length,
  algorithm: 'One-vs-rest logistic regression',
  features: 'Token and character n-grams, semantic cue pairs',
  epochs,
  regularization,
} as const;
