export const noteLimit = 700;
export const detailLimit = 120;
export const questionLimit = 120;

// Single source of truth for symptom categories. Categories follow the symptom groups in
// NICE NG73 rec 1.3.1 (period pain affecting daily life, deep pain during or after sex,
// period-related bowel symptoms, period-related urinary symptoms) and the 2023 International
// PCOS (now PMOS) Guideline features (cycle irregularity, clinical hyperandrogenism).
// Bowel and bladder are kept separate: in Nnoaham et al. 2012, pain on opening bowels during
// periods was the strongest consistent predictor, while urinary pain in general was not.
const med = String.raw`(?:pain ?killers?|pain ?relief|pain (?:meds?|pills?|medicine)|ibuprofen|advil|motrin|nurofen|naproxen|aleve|paracetamol|acetaminophen|tylenol|midol|medicine|meds|pills?|tablets?|heat(?:ing)? pads?|hot water bottles?|(?:the |birth control )pill)`;
const fails = String.raw`(?:do(?:es)?n['’]?t (?:help|work|do (?:anything|much|a thing)|touch (?:it|the pain))|did(?:n['’]?t| not) (?:help|work|do anything)|do(?:es)? nothing|did nothing|(?:is|are|was|were)n['’]?t (?:helping|working|enough)|not (?:helping|working|enough)|barely (?:help|helps|helped|works?|touch(?:es)? it)|hardly (?:help|helps|works?)|stopped working|never (?:helps?|works?)|no longer (?:helps?|works?)|(?:won['’]?t|wouldn['’]?t) (?:help|work|touch it)|(?:has|have|had) no effect|(?:only )?takes? the edge off|wear(?:s)? off (?:after|in) )`;
const cantDo = String.raw`(?:can['’]?t|couldn['’]?t|cannot|could not) (?:do|play|go to|attend|take part in|participate in) (?:\w+ ){0,2}`;
const skipNote = String.raw`(?:school|class(?:es)?|lessons?|work|shifts?|practice|training|sports?|games?|plans|activities|exams?|tests?|gym|pe|p\.e\.|college|uni|lectures?)`;

export const symptomRules = [
  ['pain', 'Period or pelvic pain', /\b((?<!(?:leg|legs|calf|calves|foot|feet|muscle|hand|toe|neck) )cramp(?:s|ing)?(?! after (?:soccer|running|practice|exercise|sport|swimming|training))|pelvic pain|period pain|(?:lower )?(?:belly|abdominal|tummy|stomach|back|pelvic|uterus|womb|ovary|ovaries) (?:pain|aches?|cramps?)(?! (?:from|after) (?:the |some |eating |my )?(?:food|lunch|dinner|breakfast|cafeteria|eating))|(?:my )?(?:lower (?:belly|back|stomach|tummy)|uterus|womb|ovar(?:y|ies)|pelvis) (?:hurts?|aches?|kills?|throbs?)|painful periods?|(?:stabbing|sharp|shooting|throbbing|twisting) pains?(?! (?:during|after|with|when|while|from|on) )|\d{1,2} ?(?:\/|out of) ?10 pain|pain (?:is|was|at|of) (?:a )?(?:[7-9]|10)(?: ?\/ ?10| out of 10)?|pain on (?:one|the left|the right|my left|my right) side|periods? (?:are|is|were|was) (?:so |really |very |super |extremely )?(?:painful|agony|excruciating)|dysmenorrh(?:o)?ea)\b/i],
  ['timing', 'Timing', /\b(on (?:my|their|the) period|during (?:my|their|the) periods?|before (?:my|their|the) periods?|after (?:my|their|the) periods?|between (?:my|their) periods?|(?:first|1st|second|2nd|first (?:two|2|few)) days? (?:of|on) (?:my|their|the) period|(?:the )?(?:day|days|week) before (?:my|their|it|the) (?:period|comes?|starts?)|when (?:my|their) period (?:starts?|comes?|is due)|when i(?:['’]m| am) (?:on|due)|mid[- ]?cycle|middle of (?:my|the) cycle|(?:around|during|at) ovulation|every (?:single )?(?:month|cycle|period)|each (?:month|cycle|period)|(?:around|near) (?:my|their|the) period|period week|time of the month|aunt flo)\b/i],
  ['bleeding', 'Heavy or unusual bleeding', /\b((?:periods?|bleeding|flow)(?: (?:is|are|was|were))? (?:so |really |very |super |way |too )?heavy|heavy (?:bleeding|flow|periods?|days?)|spotting|spot(?:s)? (?:between|mid|randomly)|bleed(?:ing)? (?:through|between)|bled through|leak(?:s|ed|ing)? through|flood(?:s|ed|ing)?|(?:blood )?clots?|(?:change|soak|fill|go through|went through|bleed through)(?:s|ed|ing)? (?:through )?(?:my |a |an? )?(?:super |overnight |ultra |night )?(?:pads?|tampons?|cups?)(?: or \w+)? (?:every|each|in an?|within) (?:\d+ ?(?:-|to) ?)?(?:hour|1 hour|2 hours|two hours|hour or two|half hour|30 min(?:utes)?)|double up (?:on )?(?:pads|protection)|periods? (?:lasts?|lasted|go(?:es)? on for|is|are) (?:like |about |around )?(?:8|9|1\d|eight|nine|ten|eleven|twelve|two weeks)(?: ?(?:-|to) ?\d+)?(?: days| weeks)?)\b/i],
  ['bowel', 'Pain with bowel movements', /\b(?:(?:hurts?|hurting|pain(?:ful)?|agony|stabs?|stabbing)(?: \w+){0,3} (?:when|to|while|if) (?:i )?(?:poo[p]?|go to the (?:toilet|bathroom|loo)|have a bowel movement|go number (?:two|2)|do a number (?:two|2)|try to go)|pain(?:ful)? (?:with|during|on) (?:bowel movements?|pooping|opening my bowels)|painful (?:bowel movements?|poops?|pooping)|pooping (?:hurts|is painful|is agony)|dyschezia)\b/i],
  ['bladder', 'Pain passing urine', /\b(?:(?:hurts?|hurting|pain(?:ful)?|burn(?:s|ing)?|stings?|stinging)(?: \w+){0,3} (?:when|to|while|if) (?:i )?(?:pee|urinate|wee)|pain(?:ful)? (?:with|during) (?:urination|peeing)|painful (?:urination|peeing)|peeing (?:hurts|burns|stings|is painful)|blood in my (?:pee|urine))\b/i],
  ['sex', 'Pain during or after sex', /\b(?:(?:pain(?:ful)?|hurts?|hurting|aches?|aching|sore(?:ness)?|burn(?:s|ing)?) (?:during|after|with|from) (?:sex|intercourse|penetration)|(?:sex|intercourse|penetration) (?:hurts|is painful|is sore|really hurts|is agony|kills)|painful (?:sex|intercourse|penetration)|dyspareunia)\b/i],
  ['relief', 'Pain relief not helping', new RegExp(String.raw`\b(?:${med}\b[^.!?]*?\b${fails}|nothing (?:helps|works|touches (?:it|the pain))|none of (?:it|them|that|these) (?:helps?|works?|does anything|do anything)|even (?:with )?(?:after )?${med}\b[^.!?]*?\b(?:still|hurts?)|(?:still|even) (?:in pain|hurts?|cramping)[^.!?]*?\bafter (?:taking )?${med})`, 'i')],
  ['impact', 'Daily impact', new RegExp(String.raw`\b(?:${cantDo}${skipNote}\b|(?:miss(?:ed|es|ing)?|skip(?:ped|s|ping)?|stay(?:ed|s|ing)? home from|off|leave|left|leaving|walk(?:ed)? out of) (?:\w+ )?(?:days? of |days? off )?${skipNote}(?! early to| to )|(?:sent|go|went|had to go|got sent|have to go|called (?:my )?\w+ to (?:take|pick) me) home|(?:to take me|to pick me up|picked me up) (?:home|early|from (?:school|work))|nurse['’]?s office|sick bay|called in sick|call(?:ed)? off work|(?:can['’]?t|couldn['’]?t|cannot|could not|unable to) (?:get out of bed|get up|go to ${skipNote}|function|move|walk|stand up|concentrate|focus|do anything|sleep)|in bed (?:all (?:day|weekend|morning|afternoon)|for (?:hours|days|the (?:day|weekend)))|keeps? me (?:home|in bed|off)|cancel(?:led|ed|s|ling|ing)? (?:my |our )?(?:plans|everything|on))\b`, 'i')],
  ['cycle', 'Cycle regularity', /\b(?:irregular(?: (?:cycles?|periods?))?|missed (?:\w+ )?periods?|skip(?:ped|s|ping)? (?:a |my |\w+ )?(?:periods?|months?)|late periods?|(?:\d+|a few|two|three|four|several) (?:weeks?|months?) late|(?:have(?:n['’]?t| not)|has(?:n['’]?t| not)) (?:had|gotten|got|come|came) (?:a|my|in)?\s?(?:period)?(?:s)? ?(?:in|for|since)?|no periods? (?:for|since|in)|(?:went|gone|going) (?:\w+ )?(?:months?|weeks?) without (?:a|my) period|(?:cycle|periods?) (?:is|are) (?:all over the place|unpredictable|random|everywhere)|(?:only )?(?:get|had|have) (?:like )?(?:\d|one|two|three|four|five|six) periods? (?:a|per|in a|this|last) year|every (?:\d+|two|three|few) (?:-|to) ?(?:\d+ )?months|(?:never|don['’]?t) know when (?:it['’]?s|my period(?:['’]s| is)?) (?:coming|due|gonna come)|(?:cycles?|periods?) (?:of|are|is|come every) (?:\d{2}|\d{2} ?(?:-|to) ?\d{2,3}) days|stopped getting (?:my )?periods?|(?:periods?|it) (?:come|comes|came) (?:like )?every (?:\d+|one|two|three|four|six|few)(?: ?(?:-|to) ?\d+)? (?:weeks?|months?)|(?:\d+|two|three|four|five|six)(?: ?(?:-|to) ?\d+)? (?:months?|weeks?) apart|amenorrh(?:o)?ea|period (?:hasn['’]?t|has not|didn['’]?t|did not|still hasn['’]?t) (?:come|came|started|shown up))\b/i],
  ['androgen', 'Skin and hair changes', /\b(?:facial hair|chin hair|(?:hairs?|hair growth) (?:on|around) (?:my )?(?:chin|face|jaw|upper lip|lip|chest|belly|stomach|nipples|back)|moustache|mustache|persistent acne|severe acne|cystic acne|hormonal acne|acne (?:on|along) (?:my )?(?:jaw|chin|back|chest)|hair thinning|thinning hair|hair (?:is )?(?:thinning|falling out)|hair loss|(?:see|seeing) (?:my )?scalp|hirsutism|pluck(?:ing)? (?:every|my chin|hairs)|acne\b[^.!?]*?\b(?:never (?:goes away|clears?(?: up)?)|won['’]?t (?:go away|clear(?: up)?)|(?:has|have) lasted)|shav(?:e|ing) my (?:face|chin))\b/i],
] as const;

// Statements that read as negated grammatically but describe a symptom. They lift only the
// negation blocker; attributed, quoted, hypothetical and uncertain wording still abstain.
export const assertedNegations: readonly (readonly [SymptomKind, RegExp])[] = [
  ['relief', symptomRules.find(([kind]) => kind === 'relief')![2]],
  ['cycle', /\b(?:(?:have(?:n['’]?t| not)|has(?:n['’]?t| not)) (?:had|gotten|got) (?:a|my) period|no periods? (?:for|since|in)|period (?:hasn['’]?t|has not|didn['’]?t|did not|still hasn['’]?t) (?:come|came|started|shown up)|(?:have(?:n['’]?t| not)|has(?:n['’]?t| not)) (?:come|came) (?:in|for|since)|(?:never|don['’]?t) know when (?:it['’]?s|my period(?:['’]s| is)?) (?:coming|due|gonna come))\b/i],
  ['androgen', /\bacne\b[^.!?]*?\b(?:never (?:goes away|clears?(?: up)?)|won['’]?t (?:go away|clear(?: up)?))/i],
  ['impact', new RegExp(String.raw`\b(?:(?:can['’]?t|couldn['’]?t|cannot|could not) (?:get out of bed|get up|go to (?:school|class|work|practice|uni|college)|function|move|walk|stand up|concentrate|focus|do anything)|${cantDo}${skipNote})\b`, 'i')],
];

// Wording that warrants urgent care guidance rather than an appointment brief (NHS pelvic pain guidance).
export const urgentPattern = /\b(?:faint(?:ed|ing|s)?|passed out|pass out|blacked out|black out|worst pain (?:of my life|ever)|can['’]?t stand up)\b/i;

// Pelvic pain with a fever or a possible pregnancy: NHS pelvic pain guidance sends these to NHS 111 the same day.
export const urgentCombo = /^(?=.*\b(?:pain|cramps?|hurts?|aching)\b)(?=.*\b(?:fever|high temperature|pregnant)\b)/is;

// Wording about harming oneself. The second pattern is already a negation, so negation does not lift it.
export const crisisDirect = /\b(?:hurt(?:ing)? myself|harm(?:ing)? myself|kill(?:ing)? myself|end (?:my life|it all)|want(?:s)? to die|wanna die|suicid\w*|self[- ]?harm\w*)\b/i;
export const crisisIndirect = /\b(?:don['’]?t|do not) want to (?:be here|live|exist)\b/i;

export type SymptomKind = typeof symptomRules[number][0];
export type Detail = { kind: SymptomKind; value: string };
export type Suggestion = Detail & { source: string };
export const symptomKinds = symptomRules.map(([id, label]) => ({ id, label }));

const ambiguous = /\b(?:no|not|never|without|den(?:y|ied|ies)|maybe|might|unsure|wonder(?:ing)?|what if|used to|family history|(?:my|a) (?:sister|brother|friend|mom|mother|parent|aunt|cousin)|(?:she|he|they) (?:has|had|get[s]?|miss(?:ed)?|said))\b|\b\w+n['’]t\b/i;
const clauseBreak = /[.!?;\n]+|,\s+|\s+\b(?:but|and)\b\s+/i;

// Lightweight rules-only suggester kept for the keyword fallback tests.
export function suggestDetails(note: string, confirmed: Detail[]): Suggestion[] {
  const clauses = note.match(/[^.!?;\n]+[?]?/g) ?? [];
  const candidates = clauses.filter(clause => !clause.includes('?') && !ambiguous.test(clause))
    .flatMap(clause => clause.split(clauseBreak))
    .map(clause => clause.trim())
    .filter(clause => clause.length > 0 && !ambiguous.test(clause));

  return symptomRules.flatMap(([kind, , pattern]) => {
    if (confirmed.some(detail => detail.kind === kind)) return [];
    const source = candidates.find(clause => pattern.test(clause));
    const phrase = source?.match(pattern)?.[0];
    return source && phrase ? [{ kind, source, value: phrase }] : [];
  });
}

export type YesNo = '' | 'Yes' | 'No';
export type DiaryEntry = {
  date: string;
  pain: number | null;
  cycleDay: number | null;
  bleeding: '' | 'None' | 'Light' | 'Moderate' | 'Heavy';
  bowel: YesNo;
  bladder?: YesNo;
  sex?: YesNo;
  impact: string;
  notes?: string;
};

export function sortedEntries(entries: DiaryEntry[]) {
  return [...entries].sort((a, b) => a.date.localeCompare(b.date));
}

export function saveEntry(entries: DiaryEntry[], entry: DiaryEntry, originalDate: string | null) {
  return sortedEntries([...entries.filter(item => item.date !== (originalDate ?? entry.date)), entry]);
}

export function shortDate(date: string) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(date + 'T00:00:00Z'));
}

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);
}

export const exampleNote = 'My period cramps get so bad that I missed school. It hurts to poop on my period.';
export const exampleConcern = 'Period pain has been making me miss school.';
export const defaultQuestions = [
  'What could be causing these symptoms?',
  'What should I track before my next visit?',
  'When should I follow up?',
];

// Fixed synthetic dates keep the trend and print demo reproducible.
export const exampleDiary: DiaryEntry[] = Array.from({ length: 6 }, (_, month) => {
  const monthText = String(month + 6).padStart(2, '0');
  return [
    { date: `2026-${monthText}-06`, cycleDay: 1, pain: 6 + month % 3, bleeding: 'Heavy', bowel: 'Yes', bladder: 'No', impact: 'Missed school or work' },
    { date: `2026-${monthText}-07`, cycleDay: 2, pain: 5 + month % 4, bleeding: 'Moderate', bowel: month % 2 ? 'Yes' : '', bladder: '', impact: month % 2 ? 'Left practice early' : '' },
    { date: `2026-${monthText}-09`, cycleDay: 4, pain: 2 + month % 2, bleeding: 'Light', bowel: '', bladder: '', impact: '' },
    { date: `2026-${monthText}-12`, cycleDay: 7, pain: month % 2, bleeding: 'None', bowel: 'No', bladder: 'No', impact: '' },
  ] satisfies DiaryEntry[];
}).flat();
