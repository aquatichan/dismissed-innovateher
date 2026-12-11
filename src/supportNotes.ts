// Short, original notes of support. Written for teens dealing with pain that people around
// them may not take seriously. None of these are clinical advice.
export const supportNotes: readonly string[] = [
  'Your pain is real, even on the days nobody else can see it.',
  'You are not being dramatic. You are paying attention to your body, and that takes courage.',
  'Rest is not falling behind. It is how you get through hard days.',
  'Writing it down was a brave thing to do today.',
  'You deserve a doctor who listens. Keep asking until you find one.',
  'Some days the win is simply getting through. That counts.',
  'You know your body better than anyone. Trust what you notice.',
  'It is okay to cancel plans. Your friends who matter will understand.',
  'Being tired of being in pain is not weakness. It is being human.',
  'You can be strong and still need help. Both are true at once.',
  'Every note you log makes the next appointment a little easier.',
  'Be as kind to yourself today as you would be to your best friend.',
  'If you were told it’s normal and it doesn’t feel normal, you are allowed to say so.',
  'A heating pad, a blanket and a show you love is a perfectly good plan.',
  'Your feelings about this are valid, including the angry ones.',
  'You are more than the days you miss.',
  'Asking a question at an appointment is not being difficult. It is being clear.',
  'It is okay to cry about it. It is okay not to.',
  'You don’t have to explain your pain to everyone. Only to the people who can help.',
  'Small steps still move you forward.',
  'You are allowed to take up space in a doctor’s office.',
  'Today might be heavy. It won’t be every day.',
  'There are people who get it. You are not the only one going through this.',
  'Drink some water, breathe out slowly, and unclench your shoulders.',
  'You have survived every hard day so far. That is not nothing.',
  'Bringing someone you trust to an appointment is a smart move, not a weak one.',
  'Your worth is not measured in attendance records.',
  'Pain can make everything feel bigger. Go gently with yourself tonight.',
  'You can be hopeful and frustrated at the same time.',
  'Saying “this isn’t okay for me” is a complete sentence.',
  'The people who love you would want you to look after yourself first.',
  'You don’t need to have the right words. Your own words are enough.',
  'Being dismissed once doesn’t mean you will always be dismissed.',
  'A quieter day is still a day well spent.',
  'You are doing better than you think you are.',
  'If today was rough, tomorrow is a fresh page.',
  'You deserve answers, not just reassurance.',
  'It is okay to ask a teacher or school nurse for help. That is what they are there for.',
  'Being kind to your body includes believing it.',
  'You matter, on good days and on bad ones.',
];

// A shuffled bag, so a note never repeats until every note has been shown.
export function createNoteBag(random: () => number = Math.random) {
  let bag: number[] = [];
  let last = -1;
  return () => {
    if (!bag.length) {
      bag = supportNotes.map((_, index) => index);
      for (let index = bag.length - 1; index > 0; index--) {
        const swap = Math.floor(random() * (index + 1));
        [bag[index], bag[swap]] = [bag[swap], bag[index]];
      }
      if (bag[bag.length - 1] === last && bag.length > 1) [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
    }
    last = bag.pop()!;
    return supportNotes[last];
  };
}
