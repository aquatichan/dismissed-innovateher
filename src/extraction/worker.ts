import type { Detail } from '../model';
import { evaluateExtraction, extractSymptoms, type EvaluationSet, type ExtractionMode, type ExtractionResult } from './index.ts';

export type WorkerRequest =
  | { id: number; type: 'extract'; note: string; confirmed: readonly Detail[]; mode: ExtractionMode }
  | { id: number; type: 'evaluate'; set: EvaluationSet };

export type WorkerResponse =
  | { id: number; type: 'extract'; result: ExtractionResult }
  | { id: number; type: 'evaluate'; result: ReturnType<typeof evaluateExtraction> }
  | { id: number; type: 'error'; message: string };

const worker = globalThis as unknown as {
  onmessage: (event: MessageEvent<WorkerRequest>) => void;
  postMessage: (response: WorkerResponse) => void;
};

worker.onmessage = ({ data }) => {
  try {
    if (data.type === 'extract') {
      const result = extractSymptoms(data.note, data.confirmed, data.mode);
      worker.postMessage({ id: data.id, type: 'extract', result });
    } else {
      worker.postMessage({ id: data.id, type: 'evaluate', result: evaluateExtraction(data.set) });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Extraction worker failed.';
    worker.postMessage({ id: data.id, type: 'error', message });
  }
};
