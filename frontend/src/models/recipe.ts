export type RecipeCategory = { code: string; name: string };

type RecipeMediaVariant = {
  name: 'cover' | 'image' | 'video' | 'poster';
  contentType: 'image/jpeg' | 'video/mp4';
  byteSize: number;
  width: number;
  height: number;
  durationMilliseconds: number | null;
};

export type RecipeMedia = {
  id: string;
  purpose: 'cover' | 'step-image' | 'step-video';
  variants: RecipeMediaVariant[];
};

export type RecipeMediaAccessItem = {
  mediaId: string;
  variant: RecipeMediaVariant['name'];
};

export type RecipeMediaLink = RecipeMediaAccessItem & {
  url: string;
  expiresAt: string;
};

export type RecipeSummary = {
  id: string;
  title: string;
  cookingTimeMinutes: number;
  categoryCode: string;
  createdAt: string;
  updatedAt: string;
  cover: RecipeMedia | null;
};

export type RecipeIngredient = {
  position: number;
  name: string;
  quantity: string | null;
  unit: string;
};

export type RecipeStep = {
  id: string;
  position: number;
  text: string;
  media: RecipeMedia[];
};

export type Recipe = RecipeSummary & {
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
};

export type SaveRecipeRequest = {
  title: string;
  cookingTimeMinutes: number;
  categoryCode: string;
  ingredients: Omit<RecipeIngredient, 'position'>[];
  coverMediaId: string | null;
  steps: { id?: string; text: string; mediaIds: string[] }[];
};

export type RecipeDraft = Omit<
  SaveRecipeRequest,
  'cookingTimeMinutes' | 'ingredients' | 'steps'
> & {
  cookingTimeMinutes: string;
  ingredients: { name: string; quantity: string; unit: string }[];
  steps: { stepId?: string; text: string; mediaIds: string[] }[];
};
