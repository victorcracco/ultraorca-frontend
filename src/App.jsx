import React, { Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// Componentes Globais
import Layout from "./components/Layout";
import SupportButton from "./components/SupportButton";
import MobileNav from "./components/MobileNav";
import AdminRoute from "./components/AdminRoute";
import PrivateRoute from "./components/PrivateRoute";

// Páginas Públicas
import LandingPage from "./pages/LandingPage";
import LandingPageAds from "./pages/LandingPageAds";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import UpdatePassword from "./pages/UpdatePassword";

// --- LAZY LOADING: cada página baixa só quando é aberta ---
const Terms = React.lazy(() => import("./pages/legal/Terms"));
const Privacy = React.lazy(() => import("./pages/legal/Privacy"));
const PublicBudget = React.lazy(() => import("./pages/PublicBudget"));
const NotFound = React.lazy(() => import("./pages/NotFound"));
const Dashboard = React.lazy(() => import("./pages/Dashboard"));
const Budgets = React.lazy(() => import("./pages/Budgets"));
const NewBudget = React.lazy(() => import("./pages/NewBudget"));
const Products = React.lazy(() => import("./pages/Products"));
const MyData = React.lazy(() => import("./pages/MyData"));
const Tutorials = React.lazy(() => import("./pages/Tutorials"));
const Subscription = React.lazy(() => import("./pages/Subscription"));
const Clients = React.lazy(() => import("./pages/Clients"));
const Finance = React.lazy(() => import("./pages/Finance"));

const AdminDashboard = React.lazy(() => import("./pages/admin/AdminDashboard"));

export default function App() {
  return (
    <BrowserRouter>
      {/* Botão de Suporte flutuante */}
      <SupportButton />

      <Suspense
        fallback={
          <div className="flex h-[60vh] items-center justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
          </div>
        }
      >
      <Routes>
        {/* --- ROTAS PÚBLICAS --- */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/comecar" element={<LandingPageAds />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/update-password" element={<UpdatePassword />} />
        <Route path="/cadastro" element={<Navigate to="/register" replace />} />

        {/* Páginas Legais */}
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />

        {/* Orçamento público (sem auth) */}
        <Route path="/orcamento/:id" element={<PublicBudget />} />

        {/* --- ROTAS PROTEGIDAS DA APLICAÇÃO (SaaS) --- */}
        <Route element={<PrivateRoute />}>
          <Route path="/app" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="budgets" element={<Budgets />} />
            <Route path="new-budget" element={<NewBudget />} />
            <Route path="products" element={<Products />} />
            <Route path="my-data" element={<MyData />} />
            <Route path="tutorials" element={<Tutorials />} />
            <Route path="subscription" element={<Subscription />} />
            <Route path="clients" element={<Clients />} />
            <Route path="finance" element={<Finance />} />

            {/* --- ADMIN --- */}
            <Route element={<AdminRoute />}>
              <Route
                path="admin"
                element={
                  <Suspense
                    fallback={
                      <div className="flex h-[80vh] items-center justify-center text-gray-400">
                        <div className="animate-pulse">Carregando módulo seguro...</div>
                      </div>
                    }
                  >
                    <AdminDashboard />
                  </Suspense>
                }
              />
            </Route>
          </Route>
        </Route>
        {/* --- 404 CATCH-ALL --- */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>

      {/* --- BARRA DE NAVEGAÇÃO MOBILE (Fixa no Rodapé) --- */}
      <MobileNav />
    </BrowserRouter>
  );
}