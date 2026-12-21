import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import PageLoader from "./components/PageLoader";

// Protected application pages
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Diary = lazy(() => import("./pages/Diary"));
const Recipes = lazy(() => import("./pages/Recipes"));
const Statistics = lazy(() => import("./pages/Statistics"));
const Profile = lazy(() => import("./pages/Profile"));
const RecipeForm = lazy(() => import("./pages/RecipeForm"));
const RecipeDetails = lazy(() => import("./pages/RecipeDetails"));
const MealPlanner = lazy(() => import("./pages/MealPlanner"));
const ShoppingList = lazy(() => import("./pages/ShoppingList"));

// Public authentication pages
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));

function App() {
  return (
    <Suspense fallback={<PageLoader />}>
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
    </Suspense>
  );
}

export default App;