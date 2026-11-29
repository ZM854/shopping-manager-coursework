import type { RecipeMedia } from '../../models/recipe';
import type { RecipeImages } from './useRecipeImages';
import Button from '../UI/button/Button/Button';
import cls from './RecipeMedia.module.css';

type Props = {
  media: RecipeMedia | null;
  images: RecipeImages;
  variant: 'cover' | 'image' | 'poster';
  alt: string;
};

export default function RecipeMediaImage({
  media,
  images,
  variant,
  alt,
}: Props) {
  const link = media ? images.images[media.id] : undefined;
  const dimensions = media?.variants.find(({ name }) => name === variant);
  const ratio =
    variant === 'cover' || !dimensions
      ? '16 / 9'
      : `${dimensions.width} / ${dimensions.height}`;

  return (
    <div
      className={cls.frame}
      data-media-image={media?.id}
      style={{ aspectRatio: ratio }}
    >
      {link ? (
        <img
          key={link.url}
          src={link.url}
          alt={alt}
          crossOrigin="anonymous"
          onError={() => images.failed(link)}
        />
      ) : media === null ? (
        <span>Без обложки</span>
      ) : link === null ? (
        <div className={cls.fallback}>
          <span>
            {variant === 'cover'
              ? 'Обложка недоступна'
              : variant === 'poster'
                ? 'Постер недоступен'
                : 'Фото недоступно'}
          </span>
          <Button
            type="button"
            variant="outlined"
            onClick={() => images.retry(media.id)}
          >
            Повторить
          </Button>
        </div>
      ) : null}
    </div>
  );
}
