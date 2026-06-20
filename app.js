// 1. Application State
const state = {
    recipes: [],
    selectedRecipe: null,
    hasSearched: false,
    loading: false
};

// 2. Reactive State Proxy (Triggers UI updates on data changes)
const appState = new Proxy(state, {
    set(target, property, value) {
        target[property] = value;
        render(); // Automatically re-render UI whenever state updates
        return true;
    }
});

// 3. API Fetching Functions
async function fetchRecipesByIngredient(ingredient) {
    appState.loading = true;
    appState.hasSearched = true;
    try {
        const response = await fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?i=${ingredient}`);
        const data = await response.json();
        appState.recipes = data.meals || []; // If no meals found, API returns null
    } catch (error) {
        console.error("Error fetching recipes:", error);
        appState.recipes = [];
    } finally {
        appState.loading = false;
    }
}

async function fetchRecipeDetails(id) {
    try {
        const response = await fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`);
        const data = await response.json();
        appState.selectedRecipe = data.meals ? data.meals[0] : null;
    } catch (error) {
        console.error("Error fetching details:", error);
    }
}

// 4. UI Rendering Engine (Conditional Rendering Logic)
function render() {
    const container = document.getElementById('recipes-container');
    const modalContainer = document.getElementById('modal-container');
    
    // Clear previous views
    container.innerHTML = '';
    modalContainer.innerHTML = '';

    // Case A: Loading state
    if (appState.loading) {
        container.innerHTML = '<p class="no-results">Searching the pantry...</p>';
        return;
    }

    // Case B: Conditional Rendering - No results found
    if (appState.hasSearched && appState.recipes.length === 0) {
        container.innerHTML = '<p class="no-results">No recipes found. Try another ingredient!</p>';
        return;
    }

    // Case C: Render Grid List
    appState.recipes.forEach(recipe => {
        const card = document.createElement('div');
        card.className = 'recipe-card';
        card.innerHTML = `
            <img src="${recipe.strMealThumb}" alt="${recipe.strMeal}">
            <h3>${recipe.strMeal}</h3>
        `;
        card.addEventListener('click', () => fetchRecipeDetails(recipe.idMeal));
        container.appendChild(card);
    });

    // Case D: Render Detail Modal (if a recipe is selected)
    if (appState.selectedRecipe) {
        const recipe = appState.selectedRecipe;
        
        // Extract ingredients dynamically from the API response payload
        let ingredientsList = '';
        for (let i = 1; i <= 20; i++) {
            const ingredient = recipe[`strIngredient${i}`];
            const measure = recipe[`strMeasure${i}`];
            if (ingredient && ingredient.trim() !== "") {
                ingredientsList += `<li>${measure} ${ingredient}</li>`;
            }
        }

        modalContainer.innerHTML = `
            <div class="modal active" id="recipe-modal">
                <div class="modal-content">
                    <span class="close-btn" id="close-modal">&times;</span>
                    <h2>${recipe.strMeal}</h2>
                    <img src="${recipe.strMealThumb}" alt="${recipe.strMeal}" style="width:100%; height:200px; object-fit:cover; border-radius:4px;">
                    <h3>Ingredients:</h3>
                    <ul>${ingredientsList}</ul>
                    <h3>Instructions:</h3>
                    <p style="white-space: pre-line;">${recipe.strInstructions}</p>
                </div>
            </div>
        `;

        // Event listener to close modal and reset state
        document.getElementById('close-modal').addEventListener('click', () => {
            appState.selectedRecipe = null;
        });
    }
}

// 5. Event Listeners
document.getElementById('search-btn').addEventListener('click', () => {
    const query = document.getElementById('ingredient-input').value.trim();
    if (query) fetchRecipesByIngredient(query);
});

document.getElementById('ingredient-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const query = e.target.value.trim();
        if (query) fetchRecipesByIngredient(query);
    }
});