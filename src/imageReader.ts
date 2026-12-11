import { createWorker } from 'tesseract.js';

export async function readNoteImage(file: File, onProgress: (value: string) => void) {
  const root = new URL('./ocr/', window.location.href);
  const worker = await createWorker('eng', 1, {
    workerPath: new URL('worker.js', root).href,
    corePath: new URL('core.js', root).href,
    langPath: root.href,
    workerBlobURL: false,
    cacheMethod: 'none',
    logger: ({ status, progress }) => {
      onProgress(status === 'recognizing text' ? 'Reading image · ' + Math.round(progress * 100) + '%' : 'Loading local text reader…');
    },
  });
  try {
    const result = await worker.recognize(file);
    return result.data.text.trim();
  } finally {
    await worker.terminate();
  }
}
