import React, { useEffect, useState, useCallback } from "react";
import { Helmet } from "react-helmet-async";
import { supabase } from "../../services/supabase";

// Conta linhas sem baixar os registros (head: true)
async function countRows(table, filter) {
  let query = supabase.from(table).select("*", { count: "exact", head: true });
  if (filter) query = filter(query);
  const { count, error } = await query;
  if (error) throw error;
  return count || 0;
}

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    accounts: 0,
    newAccounts: 0,
    totalBudgets: 0,
    budgetsLast30: 0,
    acceptedBudgets: 0,
  });

  // P1 FIX: fetchAdminData extraída do useEffect para poder ser chamada pelo botão Atualizar
  const fetchAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const [accounts, newAccounts, totalBudgets, budgetsLast30, acceptedBudgets] = await Promise.all([
        countRows("profiles"),
        countRows("profiles", (q) => q.gte("created_at", since)),
        countRows("budgets"),
        countRows("budgets", (q) => q.gte("created_at", since)),
        countRows("budgets", (q) => q.eq("status", "accepted")),
      ]);
      setStats({ accounts, newAccounts, totalBudgets, budgetsLast30, acceptedBudgets });
    } catch (error) {
      console.error("Erro ao carregar dashboard:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[calc(100vh-100px)] text-gray-500">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <Helmet>
        <title>Admin | UltraOrça</title>
      </Helmet>

      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Painel Administrativo</h1>
        <button
          onClick={fetchAdminData}
          className="text-blue-600 text-sm hover:underline font-medium"
        >
          ↻ Atualizar
        </button>
      </div>

      {/* Cards de Métricas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <StatCard title="Contas" value={stats.accounts} color="bg-blue-600" icon="👥" obs={`${stats.newAccounts} nos últimos 30 dias`} />
        <StatCard title="Orçamentos" value={stats.totalBudgets} color="bg-purple-600" icon="📄" obs={`${stats.budgetsLast30} nos últimos 30 dias`} />
        <StatCard title="Orçamentos aceitos" value={stats.acceptedBudgets} color="bg-green-600" icon="✅" obs="Pelo link público" />
      </div>
    </div>
  );
}

function StatCard({ title, value, color, icon, obs }) {
  return (
    <div
      className={`${color} text-white p-6 rounded-xl shadow-lg relative overflow-hidden group transition-transform hover:scale-[1.02]`}
    >
      <div className="absolute -right-4 -top-4 text-6xl opacity-10 group-hover:opacity-20 transition select-none">
        {icon}
      </div>
      <p className="text-white/80 text-sm font-medium mb-1">{title}</p>
      <p className="text-3xl font-bold">{value}</p>
      {obs && <p className="text-xs text-white/50 mt-1">{obs}</p>}
    </div>
  );
}
