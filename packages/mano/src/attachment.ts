/*
 * Getting a visitor's document ready to send, in the browser. Framework-free:
 * the React component and the custom element both use it.
 */

import type { ManoAttachment } from './types';

/** The largest document accepted, before encoding. Serverless hosts cap a whole request at about 6 MB. */
export const MAX_DOCUMENT_BYTES = 4_000_000;
export const DOCUMENT_ACCEPT = 'application/pdf,image/jpeg,image/png,image/webp';
/** Sent as the question when a visitor attaches a document and types nothing. */
export const ATTACH_QUESTION = 'Fill in the form from the document I attached.';
export const ATTACH_NOTICE =
  "A document goes to Anthropic's AI to fill in the form. This site does not keep it. Please do not attach IDs or bank statements.";

const MAX_IMAGE_SIDE = 2000;

/** An error whose message can be shown to the visitor. */
export class AttachmentError extends Error {}

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(new AttachmentError('That file could not be read.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Redraw a photo at a readable size. This keeps the upload small and drops
 * what cameras store inside the file, such as where it was taken.
 */
async function shrink(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new AttachmentError('That photo could not be read. Try a JPG or a PDF.');
  }
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new AttachmentError('That photo could not be read.');
  // Transparent images would otherwise turn black.
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  if (!blob) throw new AttachmentError('That photo could not be read.');
  return blob;
}

/** Check a chosen file and turn it into what the endpoint accepts. */
export async function prepareAttachment(file: File): Promise<ManoAttachment> {
  if (file.type === 'application/pdf') {
    if (file.size > MAX_DOCUMENT_BYTES) throw new AttachmentError('That document is too large. The limit is 4 MB.');
    return { name: file.name, type: 'application/pdf', data: await toBase64(file) };
  }
  if (/^image\/(jpeg|png|webp)$/.test(file.type)) {
    const blob = await shrink(file);
    if (blob.size > MAX_DOCUMENT_BYTES) throw new AttachmentError('That photo is too large.');
    return { name: file.name, type: 'image/jpeg', data: await toBase64(blob) };
  }
  throw new AttachmentError('Attach a PDF or a photo.');
}

/**
 * Earlier turns as the endpoint takes them. Documents are never sent a second
 * time. `said` stands in when the visitor typed nothing.
 */
export function toHistory(turns: { question: string; answer: string; said?: string }[]): { q: string; a: string }[] {
  return turns.slice(-4).map((t) => ({ q: t.question || t.said || ATTACH_QUESTION, a: t.answer }));
}
