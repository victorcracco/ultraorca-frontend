import React, { useEffect, useState, useCallback } from "react";
import { Helmet } from "react-helmet-async";
import { RefreshCw } from "lucide-react";
import { supabase } from "../../services/supabase";
import Header from "../../components/Header";
import Button from "../../components/Button";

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

  const numeros = [
    { rotulo: "Contas", valor: stats.accounts, dica: `${stats.newAccounts} nos últimos 30 dias` },
    { rotulo: "Orçamentos", valor: stats.totalBudgets, dica: `${stats.budgetsLast30} nos últimos 30 dias` },
    { rotulo: "Orçamentos aceitos", valor: stats.acceptedBudgets, dica: "Pelo link público" },
  ];

  return (
    <div className="space-y-6">
      <Helmet>
        <title>Admin | UltraOrça</title>
      </Helmet>

      <Header
        title="Painel administrativo"
        description="Números de todas as contas."
        actions={
          <Button variant="secondary" icon={RefreshCw} loading={loading} onClick={fetchAdminData}>
            Atualizar
          </Button>
        }
      />

      {loading ? (
        <div className="skeleton h-28 rounded-sheet" role="status" aria-label="Carregando números" />
      ) : (
        <dl className="panel grid grid-cols-1 gap-px overflow-hidden bg-line md:grid-cols-3">
          {numeros.map((n) => (
            <div key={n.rotulo} className="bg-surface px-5 py-4">
              <dt className="text-label text-ink-soft">{n.rotulo}</dt>
              <dd className="num mt-1 text-amount font-bold text-ink">{n.valor.toLocaleString("pt-BR")}</dd>
              <dd className="text-caption text-ink-soft">{n.dica}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
