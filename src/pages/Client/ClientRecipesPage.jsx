import React, { useState, useEffect, useMemo } from "react";
import "../../styles/ClientRecipesPage.css";
import logger from "../../utils/logger";
import RecipeCard from "../../components/RecipeCard";
import { FaMortarPestle } from "react-icons/fa";
import api from "../../api/axiosInstance";
import { API_ENDPOINTS } from "../../utils/constants";

const ClientRecipeListPage = () => {
  const [recipes, setRecipes] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pendingFavoriteIds, setPendingFavoriteIds] = useState([]);

  const clientID = localStorage.getItem("client_id") || "";

  useEffect(() => {
    const fetchRecipes = async () => {
      setLoading(true);
      try {
        if (!clientID) {
          setError("Authentication error. Please log in.");
          setLoading(false);
          return;
        }

        const response = await api.get(API_ENDPOINTS.CLIENT_RECIPES(clientID));

        if (!response.data.isActive) {
          setError("Your account is inactive. Please contact support.");
          setLoading(false);
          return;
        }

        setRecipes(response.data.recipes || []);
      } catch (err) {
        logger.error("Error fetching recipes", err);
        setError(
          err.response?.data?.error || "Failed to fetch recipes. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchRecipes();
  }, [clientID]);

  const filteredRecipes = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return recipes;
    return recipes.filter((recipe) =>
      recipe?.title?.toLowerCase().includes(query)
    );
  }, [recipes, searchTerm]);

  const setFavoriteFlag = (recipeId, isFavorite) => {
    setRecipes((prev) =>
      prev.map((recipe) =>
        recipe.id === recipeId ? { ...recipe, isFavorite } : recipe
      )
    );
  };

  const toggleFavorite = async (recipe) => {
    const recipeId = recipe.id;
    if (pendingFavoriteIds.includes(recipeId)) return;

    const nextIsFavorite = !recipe.isFavorite;
    setFavoriteFlag(recipeId, nextIsFavorite);
    setPendingFavoriteIds((prev) => [...prev, recipeId]);
    setError(null);

    try {
      await api.post(API_ENDPOINTS.CLIENT_TOGGLE_FAVORITE_RECIPE(clientID), {
        recipe_id: recipeId,
        is_favorite: nextIsFavorite,
      });
    } catch (err) {
      logger.error("Error updating favourite recipe", err);
      setFavoriteFlag(recipeId, !nextIsFavorite);
      setError(
        err.response?.data?.error ||
          "Could not update favourites. Please try again."
      );
    } finally {
      setPendingFavoriteIds((prev) => prev.filter((id) => id !== recipeId));
    }
  };

  if (loading) {
    return (
      <div className="recipe-page">
        <div className="recipe-content">
          <h1 className="recipe-title">
            <FaMortarPestle /> Recipes
          </h1>
          <p>Loading recipes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="recipe-page">
      <div className="recipe-content">
        <h1 className="recipe-title">
          <FaMortarPestle /> Recipes
        </h1>
        {error && <p className="error-message">{error}</p>}
        <input
          type="text"
          className="recipe-search"
          placeholder="Search for a recipe..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />

        <div className="recipe-card-grid">
          {filteredRecipes.length > 0 ? (
            filteredRecipes.map((recipe) => (
              <RecipeCard
                key={recipe.id || recipe.slug}
                recipe={recipe}
                isFavorite={Boolean(recipe.isFavorite)}
                onToggleFavorite={() => toggleFavorite(recipe)}
                favoriteDisabled={pendingFavoriteIds.includes(recipe.id)}
              />
            ))
          ) : (
            <p className="no-recipes">
              {searchTerm ? "No matching recipes found" : "No recipes available"}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ClientRecipeListPage;
