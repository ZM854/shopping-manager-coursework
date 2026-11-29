import { useEffect, useRef, useState, type RefObject } from 'react';
import type {
  RecipeMediaAccessItem,
  RecipeMediaLink,
} from '../../models/recipe';
import { recipeMediaService } from '../../services/recipeMediaService';

type Images = Record<string, RecipeMediaLink | null | undefined>;
const empty: Images = {};
const batchSize = 50;

export function useRecipeImages(
  root: RefObject<HTMLElement | null>,
  items: RecipeMediaAccessItem[],
) {
  const [result, setResult] = useState<{
    items: RecipeMediaAccessItem[];
    images: Images;
  }>();
  const actions = useRef<{
    retry: (id: string) => void;
    failed: (link: RecipeMediaLink) => void;
  }>(null);

  useEffect(() => {
    if (!root.current || !items.length) return;
    const controller = new AbortController();
    const { signal } = controller;
    const byId = new Map(items.map((item) => [item.mediaId, item]));
    const pending = new Set<string>();
    const renewed = new Set<string>();

    function update(entries: Images) {
      if (!signal.aborted)
        setResult((previous) => ({
          items,
          images: {
            ...(previous?.items === items ? previous.images : empty),
            ...entries,
          },
        }));
    }

    function load(ids: string[]) {
      const requested: RecipeMediaAccessItem[] = [];
      for (const id of ids) {
        const item = byId.get(id);
        if (!item || pending.has(id)) continue;
        pending.add(id);
        requested.push(item);
      }
      if (!requested.length) return;
      update(
        Object.fromEntries(
          requested.map(({ mediaId }) => [mediaId, undefined]),
        ),
      );
      for (let offset = 0; offset < requested.length; offset += batchSize) {
        const batch = requested.slice(offset, offset + batchSize);
        void recipeMediaService
          .access(batch, signal)
          .then(
            ({ items: links }) => {
              const byId = new Map(links.map((link) => [link.mediaId, link]));
              update(
                Object.fromEntries(
                  batch.map(({ mediaId }) => [
                    mediaId,
                    byId.get(mediaId) ?? null,
                  ]),
                ),
              );
            },
            () =>
              update(
                Object.fromEntries(batch.map(({ mediaId }) => [mediaId, null])),
              ),
          )
          .finally(() => {
            for (const { mediaId } of batch) pending.delete(mediaId);
          });
      }
    }

    actions.current = {
      retry: (id) => {
        renewed.delete(id);
        load([id]);
      },
      failed: ({ mediaId, expiresAt }) => {
        if (!renewed.has(mediaId) && Date.parse(expiresAt) <= Date.now()) {
          renewed.add(mediaId);
          load([mediaId]);
        } else {
          update({ [mediaId]: null });
        }
      },
    };

    // Одна подписка на видимые элементы страницы и один запрос на группу.
    const slots =
      root.current.querySelectorAll<HTMLElement>('[data-media-image]');
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver((entries) => {
            const visible: string[] = [];
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              observer?.unobserve(entry.target);
              const id = entry.target.getAttribute('data-media-image');
              if (id) visible.push(id);
            }
            load(visible);
          });
    if (observer) slots.forEach((slot) => observer.observe(slot));
    else load(items.map(({ mediaId }) => mediaId));

    return () => {
      controller.abort();
      observer?.disconnect();
      actions.current = null;
    };
  }, [root, items]);

  return {
    images: result?.items === items ? result.images : empty,
    retry: (id: string) => actions.current?.retry(id),
    failed: (link: RecipeMediaLink) => actions.current?.failed(link),
  };
}

export type RecipeImages = ReturnType<typeof useRecipeImages>;
