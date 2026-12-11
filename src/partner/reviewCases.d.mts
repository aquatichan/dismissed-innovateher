export type Vignette = { id: string; age: string; narrative: string; brief: string[] };
export type ReviewFormat = 'structured' | 'narrative';
export const protocol: string;
export const reviewCases: Vignette[];
export function schedule(code: string): { fixture: Vignette; format: ReviewFormat }[];
