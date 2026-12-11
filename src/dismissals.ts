import { sources, type Source } from './patternRules.ts';
import type { SymptomKind } from './model.ts';

// How a clinician is likely to read each kind of detail. These are the guideline phrases a
// symptom maps to, not a diagnosis. Every line names the document it comes from.
export const clinicalReading: Record<SymptomKind, { reads: string; source: Source }> = {
  pain: { reads: 'Period-related pelvic pain (dysmenorrhoea)', source: sources.nice },
  timing: { reads: 'Cyclical symptoms that follow the menstrual cycle', source: sources.nice },
  impact: { reads: 'Pain affecting daily activities and quality of life', source: sources.nice },
  bowel: { reads: 'Painful bowel movements during periods (dyschezia)', source: sources.nice },
  bladder: { reads: 'Period-related urinary symptoms, pain passing urine', source: sources.nice },
  sex: { reads: 'Deep pain during or after sex (dyspareunia)', source: sources.nice },
  relief: { reads: 'Pain not controlled by initial treatment', source: sources.nice },
  bleeding: { reads: 'Heavy menstrual bleeding that affects quality of life', source: sources.niceHmb },
  cycle: { reads: 'Irregular cycles, judged against time since the first period', source: sources.pmos },
  androgen: { reads: 'Possible clinical signs of raised androgens (hair, acne)', source: sources.pmos },
};

export const translationExamples: { said: string; kind: SymptomKind }[] = [
  { said: 'cramps so bad I had to leave school', kind: 'impact' },
  { said: 'it really hurts when I poop on my period', kind: 'bowel' },
  { said: 'ibuprofen barely touches it', kind: 'relief' },
];

export type Dismissal = {
  id: string;
  said: string;
  answer: string;
  ask: string;
  kinds: SymptomKind[];
  sources: Source[];
};

// Common ways symptoms get brushed off, each with what the guidance actually says and a
// question to bring. Written to open a conversation, not to argue with a clinician.
export const dismissals: Dismissal[] = [
  {
    id: 'normal',
    said: '“It’s just a bad period”',
    answer: 'Some period pain is common. But NICE lists period pain that affects daily activities and quality of life among the symptoms that should make a clinician consider endometriosis. What matters is how much it stops you doing, not whether periods hurt at all.',
    ask: 'My pain stops me from doing normal things. Could something other than ordinary period pain be causing it?',
    kinds: ['pain', 'impact'],
    sources: [sources.nice],
  },
  {
    id: 'young',
    said: '“You’re too young for that”',
    answer: 'NICE’s endometriosis guidance explicitly includes young women aged 17 and under. The 2023 PCOS (now PMOS) guideline has its own adolescent criteria, and notes that teens often report their symptoms being normalised or not taken seriously.',
    ask: 'The guidance covers people my age. What would make you look into it, and what is the plan if this does not get better?',
    kinds: [],
    sources: [sources.nice, sources.pmos],
  },
  {
    id: 'ibuprofen',
    said: '“Just take ibuprofen”',
    answer: 'Painkillers like ibuprofen or paracetamol are a reasonable first step, and NICE suggests trying them. NICE also says to consider referral if first treatment does not work, is not tolerated or is not suitable. So try it, and write down what you took, when, and what changed.',
    ask: 'I have tried painkillers and they do not control the pain. What is the next step?',
    kinds: ['relief'],
    sources: [sources.nice],
  },
  {
    id: 'pill',
    said: '“Let’s put you on the pill and see”',
    answer: 'Hormonal treatment such as the combined pill is a recognised first option for suspected endometriosis, and it may help. Feeling better on it does not confirm or rule out a cause, and NICE says to consider referral if first treatment does not work.',
    ask: 'If this does not help, when should we review it, and what happens next?',
    kinds: ['relief'],
    sources: [sources.nice],
  },
  {
    id: 'scan',
    said: '“Your scan was normal, so it’s not endometriosis”',
    answer: 'NICE says a normal ultrasound or examination does not rule out endometriosis, and that referral may still be needed if symptoms continue.',
    ask: 'My scan was normal but my symptoms have not changed. What are the options from here?',
    kinds: [],
    sources: [sources.nice],
  },
  {
    id: 'stress',
    said: '“It’s probably stress”',
    answer: 'Stress and mood can make pain feel worse, and both deserve care. They do not explain away symptoms such as painful bowel movements during periods, pain during or after sex, or bleeding through protection, which NICE lists as reasons to look further.',
    ask: 'Can we look at the physical symptoms on my brief as well as stress?',
    kinds: ['bowel', 'sex', 'bladder'],
    sources: [sources.nice, sources.niceHmb],
  },
  {
    id: 'heavy',
    said: '“Heavy periods are normal”',
    answer: 'NICE defines heavy menstrual bleeding by how it affects your life, not by a measured amount. It recommends a full blood count for everyone with heavy bleeding, and considering tests for a bleeding disorder such as von Willebrand disease if periods have been heavy since they started and there is a personal or family history.',
    ask: 'Should I have a blood count, and should we think about a bleeding disorder?',
    kinds: ['bleeding'],
    sources: [sources.niceHmb],
  },
  {
    id: 'irregular',
    said: '“Irregular periods are normal at your age”',
    answer: 'In the first year after your first period, irregular cycles are expected. After that the 2023 PCOS (now PMOS) guideline gives limits: between 1 and 3 years, cycles shorter than 21 or longer than 45 days; after 3 years, shorter than 21 or longer than 35 days. Any single cycle over 90 days counts from the first year on.',
    ask: 'It has been this many years since my first period and my cycles are this long. Does that fit the guideline limits?',
    kinds: ['cycle'],
    sources: [sources.pmos],
  },
];
