import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { FaHeart } from "react-icons/fa";
import "../../styles/ClientRecipesPage.css";
import logger from "../../utils/logger";
import RecipeCard from "../../components/RecipeCard";
import api from "../../api/axiosInstance";
import { API_ENDPOINTS } from "../../utils/constants";

const FavoriteRecipesPage = () => {
  const [recipes, setRecipes] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pendingFavoriteIds, setPendingFavoriteIds] = useState([]);

  const clientID = localStorage.getItem("client_id") || "";

  useEffect(() => {
    const fetchFavorites = async () => {
      setLoading(true);
      try {
        if (!clientID) {
          setError("Authentication error. Please log in.");
          return;
        }

        const response = await api.get(API_ENDPOINTS.CLIENT_FAVORITE_RECIPES(clientID));

        if (!response.data.isActive) {
          setError("Your account is inactive. Please contact support.");
          return;
        }

        setRecipes(response.data.recipes || []);
      } catch (err) {
        logger.error("Error fetching favourite recipes", err);
        setError(
          err.response?.data?.error ||
            "Failed to fetch favourite recipes. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchFavorites();
  }, [clientID]);

  const filteredRecipes = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return recipes;
    return recipes.filter((recipe) =>
      recipe?.title?.toLowerCase().includes(query)
    );
  }, [recipes, searchTerm]);

  const removeFavorite = async (recipe) => {
    const recipeId = recipe.id;
    if (pendingFavoriteIds.includes(recipeId)) return;

    const previousRecipes = recipes;
    setRecipes((prev) => prev.filter((r) => r.id !== recipeId));
    setPendingFavoriteIds((prev) => [...prev, recipeId]);
    setError(null);

    try {
      await api.post(API_ENDPOINTS.CLIENT_TOGGLE_FAVORITE_RECIPE(clientID), {
        recipe_id: recipeId,
        is_favorite: false,
      });
    } catch (err) {
      logger.error("Error removing favourite recipe", err);
      setRecipes(previousRecipes);
      setError(
        err.response?.data?.error ||
          "Could not remove from favourites. Please try again."
      );
    } finally {
      setPendingFavoriteIds((prev) => prev.filter((id) => id !== recipeId));
    }
  };

  return (
    <div className="recipe-page">
      <div className="recipe-content">
        <h1 className="recipe-title">
          <FaHeart className="favorite-title-icon" /> Favourite Recipes
        </h1>
        {error && <p className="error-message">{error}</p>}

        {loading ? (
          <p>Loading favourite recipes...</p>
        ) : recipes.length === 0 ? (
          !error && (
            <div className="favorites-empty">
              <p>You haven't added any favourite recipes yet.</p>
              <p>
                Tap the heart on any recipe in{" "}
                <Link to={`/clients/${clientID}/recipes`}>Recipes</Link> to save
                it here.
              </p>
            </div>
          )
        ) : (
          <>
            <input
              type="text"
              className="recipe-search"
              placeholder="Search your favourites..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />

            <div className="recipe-card-grid">
              {filteredRecipes.length > 0 ? (
                filteredRecipes.map((recipe) => (
                  <RecipeCard
                    key={recipe.id || recipe.slug}
                    recipe={recipe}
                    isFavorite
                    onToggleFavorite={() => removeFavorite(recipe)}
                    favoriteDisabled={pendingFavoriteIds.includes(recipe.id)}
                  />
                ))
              ) : (
                <p className="no-recipes">No matching favourite recipes found</p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default FavoriteRecipesPage;
