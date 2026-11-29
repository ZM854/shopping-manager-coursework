import { useCallback, useEffect, useRef, useState } from 'react';
import type { RecipeMedia } from '../../models/recipe';
import type { RecipeImages } from './useRecipeImages';
import { recipeMediaService } from '../../services/recipeMediaService';
import { useResource } from '../../hooks/useResource';
import Button from '../UI/button/Button/Button';
import Modal from '../UI/modal/Modal/Modal';
import RecipeMediaImage from './RecipeMediaImage';
import cls from './RecipeMedia.module.css';

function Player({ media, label }: { media: RecipeMedia; label: string }) {
  const { id } = media;
  const dimensions = media.variants.find(({ name }) => name === 'video');
  const load = useCallback(
    async (signal: AbortSignal) => {
      const { items } = await recipeMediaService.access(
        [{ mediaId: id, variant: 'video' }],
        signal,
      );
      return items[0];
    },
    [id],
  );
  const resource = useResource(load);
  const [broken, setBroken] = useState(false);
  const renewed = useRef(false);
  const video = useRef<HTMLVideoElement>(null);
  const link = resource.data;

  useEffect(() => {
    const player = video.current;
    if (!link || !player) return;
    // Если браузеру нужно новое нажатие, доступны штатные кнопки плеера.
    void player.play().catch(() => {});
    return () => player.pause();
  }, [link]);

  if (resource.loading) return <p role="status">Загрузка видео…</p>;
  if (resource.error || broken)
    return (
      <div className={cls.fallback}>
        <p role="alert">Видео недоступно.</p>
        <Button
          type="button"
          variant="outlined"
          onClick={() => {
            renewed.current = false;
            setBroken(false);
            void resource.reload();
          }}
        >
          Повторить
        </Button>
      </div>
    );
  return (
    link && (
      <video
        ref={video}
        className={cls.player}
        width={dimensions?.width}
        height={dimensions?.height}
        src={link.url}
        aria-label={label}
        controls
        playsInline
        preload="none"
        crossOrigin="anonymous"
        onError={() => {
          if (!renewed.current && Date.parse(link.expiresAt) <= Date.now()) {
            renewed.current = true;
            void resource.reload();
          } else setBroken(true);
        }}
      />
    )
  );
}

export default function RecipeVideo({
  media,
  images,
  label,
}: {
  media: RecipeMedia;
  images: RecipeImages;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  const close = useCallback(() => {
    setOpen(false);
    setStarted(false);
  }, []);

  return (
    <div className={cls.video}>
      <RecipeMediaImage media={media} images={images} variant="poster" alt="" />
      <Button
        type="button"
        variant="outlined"
        aria-label={label}
        onClick={() => setOpen(true)}
      >
        Открыть видео
      </Button>
      <Modal isOpen={open} onClose={close} ariaLabel={label} wide>
        <div className={cls.dialog}>
          {started ? (
            <Player media={media} label={label} />
          ) : (
            <Button type="button" onClick={() => setStarted(true)}>
              Воспроизвести
            </Button>
          )}
          <Button type="button" variant="outlined" onClick={close}>
            Закрыть
          </Button>
        </div>
      </Modal>
    </div>
  );
}
