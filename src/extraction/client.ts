import type { Detail } from '../model';
import { evaluateExtraction, extractSymptoms, type EvaluationSet, type ExtractionMode } from './index.ts';
import type { WorkerRequest, WorkerResponse } from './worker.ts';

type PendingRequest = (response: WorkerResponse | null) => void;
const pending = new Map<number, PendingRequest>();
let nextId = 0;
let worker: Worker | undefined;
let workerUnavailable = false;

function disableWorker() {
  workerUnavailable = true;
  worker?.terminate();
  worker = undefined;
  const requests = [...pending.values()];
  pending.clear();
  for (const settle of requests) settle(null);
}

function getWorker() {
  if (workerUnavailable || typeof Worker === 'undefined') return undefined;
  if (worker) return worker;
  try {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
      const settle = pending.get(data.id);
      pending.delete(data.id);
      settle?.(data);
    };
    worker.onerror = disableWorker;
    worker.onmessageerror = disableWorker;
    return worker;
  } catch {
    disableWorker();
    return undefined;
  }
}

function request<Result>(payload: WorkerRequest, read: (response: WorkerResponse | null) => Result | undefined, fallback: () => Result) {
  const activeWorker = getWorker();
  if (!activeWorker) return Promise.resolve().then(fallback);

  return new Promise<Result>((resolve, reject) => {
    pending.set(payload.id, response => {
      const result = read(response);
      if (result !== undefined) resolve(result);
      else Promise.resolve().then(fallback).then(resolve, reject);
    });
    try {
      activeWorker.postMessage(payload);
    } catch {
      disableWorker();
    }
  });
}

export function requestExtraction(note: string, confirmed: readonly Detail[] = [], mode: ExtractionMode = 'hybrid') {
  return request(
    { id: ++nextId, type: 'extract', note, confirmed, mode },
    response => response?.type === 'extract' ? response.result : undefined,
    () => extractSymptoms(note, confirmed, mode),
  );
}

export function requestEvaluation(set: EvaluationSet = 'development') {
  return request(
    { id: ++nextId, type: 'evaluate', set },
    response => response?.type === 'evaluate' ? response.result : undefined,
    () => evaluateExtraction(set),
  );
}
