import { useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useResource } from '../../hooks/useResource';
import { useScaffold } from '../../hooks/useScaffold';
import { recipeService } from '../../services/recipeService';
import Button from '../../components/UI/button/Button/Button';
import ActionLink from '../../components/UI/button/Button/ActionLink';
import RecipeMediaImage from '../../components/RecipeMedia/RecipeMediaImage';
import { useRecipeImages } from '../../components/RecipeMedia/useRecipeImages';
import type { RecipeMediaAccessItem } from '../../models/recipe';
import cls from './RecipesPage.module.css';

const noCovers: RecipeMediaAccessItem[] = [];

export default function RecipesPage() {
  const load = useCallback(async (signal: AbortSignal) => {
    const [recipes, categories] = await Promise.all([
      recipeService.getRecipes(signal),
      recipeService.getCategories(signal),
    ]);
    const covers = recipes.flatMap(({ cover }): RecipeMediaAccessItem[] =>
      cover ? [{ mediaId: cover.id, variant: 'cover' }] : [],
    );
    return { recipes, categories, covers };
  }, []);
  const resource = useResource(load);
  const section = useRef<HTMLElement>(null);
  const images = useRecipeImages(section, resource.data?.covers ?? noCovers);
  useScaffold({ topBar: { title: 'Мои рецепты' }, fab: null });
  return (
    <section className={cls.page} ref={section}>
      <ActionLink to="/recipes/new">Создать рецепт</ActionLink>
      {resource.loading && <p role="status">Загрузка рецептов…</p>}
      {resource.error && <p role="alert">{resource.error}</p>}
      {!resource.loading && resource.data === null && (
        <Button onClick={() => void resource.reload()}>
          Повторить загрузку
        </Button>
      )}
      {resource.data && (
        <>
          {resource.data.recipes.length === 0 && (
            <p>У вас пока нет рецептов.</p>
          )}
          <ul className={cls.list}>
            {resource.data.recipes.map((recipe) => (
              <li key={recipe.id}>
                <RecipeMediaImage
                  media={recipe.cover}
                  images={images}
                  variant="cover"
                  alt={`Обложка рецепта «${recipe.title}»`}
                />
                <Link to={`/recipes/${recipe.id}`}>{recipe.title}</Link>
                <p>
                  {recipe.cookingTimeMinutes} мин ·{' '}
                  {
                    resource.data?.categories.find(
                      ({ code }) => code === recipe.categoryCode,
                    )?.name
                  }
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
