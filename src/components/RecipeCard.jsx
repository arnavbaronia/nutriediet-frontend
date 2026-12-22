import React from 'react';
import { FaHeart, FaRegHeart } from 'react-icons/fa';
import { getFullImageUrl } from '../utils/constants';
import '../styles/RecipeCard.css';

/**
 * Rustic split recipe card for list and detail views.
 * The favourite button only renders when onToggleFavorite is provided.
 * @param {{
 *   recipe: import('../types/recipe').Recipe,
 *   isFavorite?: boolean,
 *   onToggleFavorite?: () => void,
 *   favoriteDisabled?: boolean,
 * }} props
 */
export default function RecipeCard({ recipe, isFavorite = false, onToggleFavorite, favoriteDisabled = false }) {
  const {
    title,
    subtitle,
    imageUrl,
    tags = [],
    prepTimeMinutes,
    cookTimeMinutes,
    servings,
    ingredients = [],
    steps = [],
    nutrition = {},
  } = recipe;

  const fullImageUrl = getFullImageUrl(imageUrl);

  return (
    <article className="recipe-card">
      <div className="recipe-card__hero">
        {fullImageUrl ? (
          <img src={fullImageUrl} alt={title} />
        ) : (
          <div className="recipe-card__hero-placeholder">{title}</div>
        )}
        {onToggleFavorite && (
          <button
            type="button"
            className={`recipe-card__favorite ${isFavorite ? 'recipe-card__favorite--active' : ''}`}
            onClick={onToggleFavorite}
            disabled={favoriteDisabled}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? `Remove ${title} from favourites` : `Add ${title} to favourites`}
            title={isFavorite ? 'Remove from favourites' : 'Add to favourites'}
          >
            {isFavorite ? <FaHeart /> : <FaRegHeart />}
          </button>
        )}
      </div>

      <div className="recipe-card__body">
        <h2 className="recipe-card__title">{title}</h2>
        {subtitle && <p className="recipe-card__subtitle">{subtitle}</p>}

        <div className="recipe-card__tags">
          {tags.map((tag) => (
            <span key={tag} className="recipe-card__tag">
              {tag}
            </span>
          ))}
          <span className="recipe-card__tag">Prep {prepTimeMinutes} min</span>
          <span className="recipe-card__tag">Cook {cookTimeMinutes} min</span>
          <span className="recipe-card__tag">Serves {servings}</span>
        </div>

        <section className="recipe-card__section">
          <h3>Ingredients</h3>
          <ul className="recipe-card__list">
            {ingredients.map((ingredient, index) => (
              <li key={index}>{ingredient}</li>
            ))}
          </ul>
        </section>

        <section className="recipe-card__section">
          <h3>Prep steps</h3>
          <ol className="recipe-card__list recipe-card__steps">
            {steps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </section>

        <div className="recipe-card__nutrition">
          <span>{nutrition.calories ?? 0} kcal</span>
          <span>{nutrition.proteinG ?? 0}g protein</span>
          <span>{nutrition.fatG ?? 0}g fat</span>
          <span>{nutrition.carbsG ?? 0}g carbs</span>
        </div>
      </div>
    </article>
  );
}
