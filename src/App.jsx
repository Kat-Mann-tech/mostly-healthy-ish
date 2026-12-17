import { Routes, Route, Navigate } from "react-router-dom";

import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";

import Dashboard from "./pages/Dashboard";
import Diary from "./pages/Diary";
import Recipes from "./pages/Recipes";
import Statistics from "./pages/Statistics";
import Profile from "./pages/Profile";
import RecipeForm from "./pages/RecipeForm";
import RecipeDetails from "./pages/RecipeDetails";
import MealPlanner from "./pages/MealPlanner";
import ShoppingList from "./pages/ShoppingList";

import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

function App() {
  return (
    <Routes>
      {/* Public authentication routes */}
      <Route path="/login" element={<Login />} />

      <Route path="/register" element={<Register />} />

      <Route path="/forgot-password" element={<ForgotPassword />} />

      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Protected app routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />

          <Route path="diary" element={<Diary />} />

          <Route path="recipes" element={<Recipes />} />

          <Route path="/recipes/new" element={<RecipeForm />} />

          <Route path="/recipes/:recipeId/edit" element={<RecipeForm />} />

          <Route path="/recipes/:recipeId" element={<RecipeDetails />} />

          <Route path="/recipes/meal-planner" element={<MealPlanner />} />

          <Route path="/recipes/shopping-list" element={<ShoppingList />} />

          <Route path="statistics" element={<Statistics />} />

          <Route path="profile" element={<Profile />} />
        </Route>
      </Route>

      {/* Fallback route */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
