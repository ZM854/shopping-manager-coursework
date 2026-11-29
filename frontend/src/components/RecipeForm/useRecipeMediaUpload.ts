import { useEffect, useRef, useState } from 'react';
import type { RecipeMedia } from '../../models/recipe';
import { useSessionActionGuard } from '../../hooks/useSessionActionGuard';
import { ApiError } from '../../services/api';
import {
  recipeMediaService,
  type MediaPurpose,
} from '../../services/recipeMediaService';

export type MediaTarget = 'cover' | number; // Step order is locked while a selection is unresolved.

type Selection = {
  target: MediaTarget;
  file: File;
  purpose: MediaPurpose;
};

type UploadAttempt = Selection & {
  key: string;
  sha256?: string;
  id?: string;
};

type UploadedMedia = { media: RecipeMedia; file: File };

function uploadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'unsupported_media_type':
        return 'Этот формат файла не поддерживается.';
      case 'invalid_media':
        return 'Не удалось прочитать файл. Выберите другой.';
      case 'media_constraints_exceeded':
        return 'Файл превышает ограничения на размеры, качество или длительность.';
      case 'media_output_too_large':
        return 'Не удалось сжать файл до нужного размера. Выберите файл поменьше.';
      case 'body_too_large':
        return 'Файл слишком большой.';
      case 'media_busy':
      case 'upload_in_progress':
        return 'Файл ещё обрабатывается или сервер занят. Повторите чуть позже.';
      case 'upload_expired':
      case 'not_found':
      case 'resource_deleted':
      case 'media_unavailable':
        return 'Загрузка больше недоступна. Уберите файл и выберите его заново.';
      case 'media_quota_exceeded':
      case 'upload_quota_exceeded':
        return 'Достигнут лимит хранилища. Попробуйте позже.';
      default:
        return error.status >= 500
          ? 'Сервер не смог обработать файл. Попробуйте повторить загрузку.'
          : error.message;
    }
  }
  if (error instanceof TypeError)
    return 'Нет связи с сервером. Попробуйте повторить загрузку.';
  return error instanceof Error ? error.message : 'Не удалось загрузить файл.';
}

function canRetry(error: unknown) {
  return (
    !(error instanceof ApiError) ||
    error.status >= 500 ||
    error.status === 401 ||
    error.status === 429 ||
    error.code === 'origin_forbidden' ||
    error.code === 'upload_in_progress' ||
    error.code === 'media_quota_exceeded' ||
    error.code === 'upload_quota_exceeded'
  );
}

// One in-flight file. Keep the File, key and reserved ID until success or
// explicit removal, so an interrupted action does not create a new reserve.
export function useRecipeMediaUpload(
  onReady: (target: MediaTarget, media: RecipeMedia) => string | null,
) {
  const guard = useSessionActionGuard();
  const job = useRef<UploadAttempt | null>(null);
  const active = useRef<AbortController | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [stage, setStage] = useState('');
  const [failure, setFailure] = useState<{
    message: string;
    retryable: boolean;
  }>();
  const [uploaded, setUploaded] = useState<Record<string, UploadedMedia>>({});

  useEffect(() => () => active.current?.abort(), []);

  function cancelRemote(id: string) {
    try {
      guard();
      // Cancellation is best effort. Processing may have already started.
      void recipeMediaService.cancel(id).catch(() => {});
    } catch {
      // A different account must never send cleanup requests for this draft.
    }
  }

  function discard(id: string) {
    if (!uploaded[id]) return; // Existing attachments are changed only by recipe Save.
    setUploaded((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    cancelRemote(id);
  }

  function removeSelection() {
    const id = job.current?.id;
    job.current = null;
    active.current?.abort();
    active.current = null;
    setSelection(null);
    setStage('');
    setFailure(undefined);
    if (id) cancelRemote(id);
  }

  function cancelAll() {
    removeSelection();
    for (const id of Object.keys(uploaded)) cancelRemote(id);
  }

  async function run(current: UploadAttempt) {
    if (active.current || job.current !== current) return;
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    setStage('Подготовка файла…');
    setFailure(undefined);
    try {
      const checkSession = guard();
      const check = () => {
        signal.throwIfAborted();
        checkSession();
      };

      let media: RecipeMedia | null = null;
      if (current.id) {
        // A lost PUT response can already have finished on the server.
        const status = await recipeMediaService.status(current.id, signal);
        check();
        if (status.state === 'processing')
          throw new ApiError(409, '', 'upload_in_progress');
        if (status.state === 'delete_pending' || status.state === 'attached')
          throw new ApiError(409, '', 'media_unavailable');
        if (status.state === 'ready') {
          if (!status.media) throw new Error('Сервер не вернул готовый файл.');
          media = status.media;
        }
      } else {
        if (!current.sha256) {
          const bytes = await current.file.arrayBuffer();
          check();
          const digest = await crypto.subtle.digest('SHA-256', bytes);
          check();
          current.sha256 = Array.from(new Uint8Array(digest), (n) =>
            n.toString(16).padStart(2, '0'),
          ).join('');
        }
        const reservation = await recipeMediaService.reserve(
          current.purpose,
          current.file.size,
          current.sha256,
          current.key,
          signal,
        );
        check();
        current.id = reservation.id;
      }

      if (!media) {
        setStage('Загрузка и обработка…');
        media = await recipeMediaService.upload(
          current.id,
          current.file,
          signal,
        );
        check();
      }
      const replaced = onReady(current.target, media);
      if (replaced) discard(replaced);
      const entry = { file: current.file, media };
      const id = media.id;
      setUploaded((entries) => ({ ...entries, [id]: entry }));
      job.current = null;
      setSelection(null);
    } catch (cause) {
      if (!signal.aborted)
        setFailure({
          message: uploadErrorMessage(cause),
          retryable: canRetry(cause),
        });
    } finally {
      if (!signal.aborted && active.current === controller) {
        active.current = null;
        setStage('');
      }
    }
  }

  function select(target: MediaTarget, file: File, purpose: MediaPurpose) {
    if (job.current) return;
    const selected = { target, file, purpose };
    const attempt = { ...selected, key: crypto.randomUUID() };
    job.current = attempt;
    setSelection(selected);
    void run(attempt);
  }

  return {
    selection,
    hasSelection: () => job.current !== null,
    stage,
    failure,
    uploaded,
    select,
    retry: () => {
      if (job.current) void run(job.current);
    },
    removeSelection,
    discard,
    cancelAll,
  };
}
