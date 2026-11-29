import type {
  RecipeMedia,
  RecipeMediaAccessItem,
  RecipeMediaLink,
} from '../models/recipe';
import { apiFetch } from './api';

export type MediaPurpose = RecipeMedia['purpose'];

type Reservation = { id: string };
type UploadStatus = {
  state:
    | 'awaiting_upload'
    | 'processing'
    | 'ready'
    | 'attached'
    | 'failed'
    | 'delete_pending';
  media: RecipeMedia | null;
};

const base = '/recipe-media';
const mediaPath = (id: string) => `${base}/${encodeURIComponent(id)}`;

export const recipeMediaService = {
  reserve: (
    purpose: MediaPurpose,
    byteSize: number,
    sha256: string,
    key: string,
    signal: AbortSignal,
  ) =>
    apiFetch<Reservation>(base, {
      method: 'POST',
      body: JSON.stringify({ purpose, byteSize, sha256 }),
      headers: { 'Idempotency-Key': key },
      signal,
    }),
  upload: (id: string, file: File, signal: AbortSignal) =>
    apiFetch<RecipeMedia>(`${mediaPath(id)}/content`, {
      method: 'PUT',
      body: file,
      headers: { 'Content-Type': 'application/octet-stream' },
      signal,
    }),
  status: (id: string, signal: AbortSignal) =>
    apiFetch<UploadStatus>(mediaPath(id), { signal }),
  cancel: (id: string) => apiFetch<void>(mediaPath(id), { method: 'DELETE' }),
  access: (items: RecipeMediaAccessItem[], signal: AbortSignal) =>
    apiFetch<{ items: RecipeMediaLink[] }>(`${base}/access`, {
      method: 'POST',
      body: JSON.stringify({ items }),
      signal,
    }),
};
