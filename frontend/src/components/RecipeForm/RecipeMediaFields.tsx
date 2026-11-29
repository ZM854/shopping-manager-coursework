import { useEffect, useRef } from 'react';
import type { MediaPurpose } from '../../services/recipeMediaService';
import type { RecipeMedia } from '../../models/recipe';
import RecipeMediaImage from '../RecipeMedia/RecipeMediaImage';
import RecipeVideo from '../RecipeMedia/RecipeVideo';
import type { RecipeImages } from '../RecipeMedia/useRecipeImages';
import Button from '../UI/button/Button/Button';
import cls from './RecipeForm.module.css';

const photos = '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp';
const videos = '.mp4,.mov,.webm,video/mp4,video/quicktime,video/webm';

function filePurpose(file: File, cover: boolean): MediaPurpose | null {
  const types = [
    file.type.toLowerCase(),
    file.name.match(/\.[^.]+$/)?.[0].toLowerCase(),
  ];
  if (types.some((type) => type && photos.split(',').includes(type)))
    return cover ? 'cover' : 'step-image';
  if (!cover && types.some((type) => type && videos.split(',').includes(type)))
    return 'step-video';
  return null;
}

function LocalPreview({
  file,
  purpose,
}: {
  file: File;
  purpose: MediaPurpose;
}) {
  const preview = useRef<HTMLImageElement | HTMLVideoElement>(null);
  useEffect(() => {
    const element = preview.current;
    if (!element || !URL.createObjectURL) return;
    const url = URL.createObjectURL(file);
    element.src = url;
    return () => {
      element.removeAttribute('src');
      URL.revokeObjectURL(url);
    };
  }, [file, purpose]);

  return purpose === 'step-video' ? (
    <video
      ref={(element) => {
        preview.current = element;
      }}
      controls
      preload="metadata"
      className={cls.preview}
    />
  ) : (
    <img
      ref={(element) => {
        preview.current = element;
      }}
      alt=""
      className={cls.preview}
    />
  );
}

type Item = { media: RecipeMedia; file?: File };

type Props = {
  inputId: string;
  step?: number;
  items: Item[];
  images: RecipeImages;
  disabled: boolean;
  pending?: {
    file: File;
    purpose: MediaPurpose;
    stage: string;
    failure?: { message: string; retryable: boolean };
  };
  error?: string;
  onSelect: (file: File, purpose: MediaPurpose | null) => void;
  onRemove: (id: string) => void;
  onMove?: (from: number, to: number) => void;
  onRetry: () => void;
  onRemoveSelection: () => void;
};

export default function RecipeMediaFields({
  inputId,
  step,
  items,
  images,
  disabled,
  pending,
  error,
  onSelect,
  onRemove,
  onMove,
  onRetry,
  onRemoveSelection,
}: Props) {
  const cover = step === undefined;
  const label = cover ? 'Обложка рецепта' : `Фото или видео шага ${step}`;
  return (
    <div className={cls.media}>
      <label htmlFor={inputId}>{label}</label>
      <input
        id={inputId}
        type="file"
        accept={cover ? photos : `${photos},${videos}`}
        disabled={disabled}
        aria-describedby={`${inputId}-hint`}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) onSelect(file, filePurpose(file, cover));
        }}
      />
      <small className={cls.hint} id={`${inputId}-hint`}>
        {cover
          ? 'JPEG, PNG или WebP до 15 МиБ. Новый файл заменит обложку.'
          : 'До 4 вложений на шаг, из них одно видео. JPEG, PNG или WebP до 15 МиБ. MP4, MOV или WebM до 50 МиБ и 60 секунд.'}
      </small>
      {error && <p role="alert">{error}</p>}
      {items.length > 0 && (
        <ol
          className={cls.attachments}
          aria-label={cover ? 'Текущая обложка' : `Вложения шага ${step}`}
        >
          {items.map(({ media, file }, index) => {
            const { id, purpose } = media;
            const name = cover
              ? 'обложку'
              : `вложение ${index + 1} шага ${step}`;
            return (
              <li key={id} className={cls.attachment}>
                <span>
                  {file?.name ??
                    (cover
                      ? 'Сохранённая обложка'
                      : purpose === 'step-video'
                        ? 'Видео'
                        : 'Фото')}
                </span>
                {file ? (
                  <LocalPreview file={file} purpose={purpose} />
                ) : (
                  <div className={cls.savedPreview}>
                    {purpose === 'step-video' ? (
                      <RecipeVideo
                        media={media}
                        images={images}
                        label={`Видео к шагу ${step}`}
                      />
                    ) : (
                      <RecipeMediaImage
                        media={media}
                        images={images}
                        variant={cover ? 'cover' : 'image'}
                        alt={
                          cover
                            ? 'Сохранённая обложка рецепта'
                            : `Фото ${index + 1} к шагу ${step}`
                        }
                      />
                    )}
                  </div>
                )}
                <div className={cls.actions}>
                  {onMove && (
                    <>
                      <Button
                        type="button"
                        variant="outlined"
                        disabled={disabled || index === 0}
                        aria-label={`Вложение ${index + 1} шага ${step}: выше`}
                        onClick={() => onMove(index, index - 1)}
                      >
                        Выше
                      </Button>
                      <Button
                        type="button"
                        variant="outlined"
                        disabled={disabled || index === items.length - 1}
                        aria-label={`Вложение ${index + 1} шага ${step}: ниже`}
                        onClick={() => onMove(index, index + 1)}
                      >
                        Ниже
                      </Button>
                    </>
                  )}
                  <Button
                    type="button"
                    variant="outlined"
                    tone="danger"
                    disabled={disabled}
                    aria-label={`Убрать ${name}`}
                    onClick={() => onRemove(id)}
                  >
                    Убрать
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {pending && (
        <div className={cls.attachment}>
          <LocalPreview file={pending.file} purpose={pending.purpose} />
          <span>{pending.file.name}</span>
          {pending.stage && <span role="status">{pending.stage}</span>}
          {pending.failure && <p role="alert">{pending.failure.message}</p>}
          <div className={cls.actions}>
            {pending.failure?.retryable && (
              <Button type="button" variant="outlined" onClick={onRetry}>
                Повторить загрузку
              </Button>
            )}
            <Button
              type="button"
              variant="outlined"
              tone="danger"
              onClick={onRemoveSelection}
            >
              Убрать выбранный файл
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
