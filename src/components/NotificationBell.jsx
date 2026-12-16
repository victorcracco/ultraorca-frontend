import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CircleCheck, CircleX } from "lucide-react";
import { supabase } from "../services/supabase";
import { getNotifications, markAsRead, markAllAsRead } from "../services/notificationService";
import { cx } from "../utils/cx";

// tone: "dark" quando o sino fica na barra escura do app.
// align: de que lado o painel abre ("left" no trilho, "right" no topo do celular).
export default function NotificationBell({ dropUp = false, tone = "light", align = "left" }) {
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  const unread = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    let channel;
    let cancelled = false;

    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || cancelled) return;

      const data = await getNotifications();
      if (cancelled) return;
      setNotifications(data);

      // Realtime — escuta INSERT na tabela notifications
      channel = supabase
        // Nome único por instância: o sino aparece no menu lateral e no topo do celular
        .channel(`notifications_${user.id}_${Math.random().toString(36).slice(2, 8)}`)
        .on("postgres_changes", {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        }, (payload) => {
          setNotifications((prev) => [payload.new, ...prev]);
        })
        .subscribe();
    }

    init();

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const handleKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("click", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("click", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const handleClick = async (notif) => {
    if (!notif.read) {
      await markAsRead(notif.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
      );
    }
    setOpen(false);
    if (notif.budget_id) navigate("/app/budgets");
  };

  const handleMarkAll = async () => {
    await markAllAsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const getIcon = (type) => {
    if (type === "budget_accepted") return <CircleCheck size={22} strokeWidth={2.25} className="text-accent" aria-hidden="true" />;
    if (type === "budget_rejected") return <CircleX size={22} strokeWidth={2.25} className="text-danger" aria-hidden="true" />;
    return <Bell size={22} strokeWidth={2} className="text-ink-soft" aria-hidden="true" />;
  };

  const formatTime = (date) => {
    const diff = Math.floor((Date.now() - new Date(date)) / 1000);
    if (diff < 60) return "agora";
    if (diff < 3600) return `${Math.floor(diff / 60)} min`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} h`;
    return new Date(date).toLocaleDateString("pt-BR");
  };

  const rotulo = unread > 0 ? `Notificações, ${unread} não lida${unread > 1 ? "s" : ""}` : "Notificações";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={rotulo}
        aria-expanded={open}
        title="Notificações"
        className={cx(
          "relative grid min-h-touch min-w-touch place-items-center rounded-field transition-colors duration-fast",
          tone === "dark" ? "text-surface hover:bg-surface/10" : "text-ink hover:bg-ink/5"
        )}
      >
        <Bell size={22} strokeWidth={2} aria-hidden="true" />
        {unread > 0 && (
          <span
            className={cx(
              "num absolute right-0 top-0 grid h-[1.375rem] min-w-[1.375rem] place-items-center rounded-full bg-danger px-1 text-caption font-bold leading-none text-surface",
              tone === "dark" ? "ring-2 ring-ink" : "ring-2 ring-surface"
            )}
            aria-hidden="true"
          >
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          className={cx(
            "absolute z-drawer w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-sheet border border-line bg-surface text-ink shadow-raise animate-scale-in",
            // cresce a partir do sino: canto de cima ou de baixo, do lado em que está alinhado
            dropUp ? "bottom-full mb-2" : "top-full mt-2",
            align === "right" ? "right-0" : "left-0",
            dropUp
              ? align === "right" ? "origin-bottom-right" : "origin-bottom-left"
              : align === "right" ? "origin-top-right" : "origin-top-left"
          )}
        >
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <p className="text-title">Notificações</p>
            {unread > 0 && (
              <button type="button" onClick={handleMarkAll} className="min-h-touch rounded-field px-2 text-label text-ink underline underline-offset-4 hover:decoration-2">
                Marcar todas como lidas
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <p className="text-body font-semibold">Nada novo por aqui</p>
                <p className="mt-1 text-caption text-ink-soft">Quando um cliente aceitar ou recusar um orçamento, o aviso aparece aqui.</p>
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  type="button"
                  key={n.id}
                  onClick={() => handleClick(n)}
                  className={cx(
                    "flex w-full items-start gap-3 border-b border-dashed border-line px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-canvas",
                    !n.read && "bg-accent-soft/50"
                  )}
                >
                  <span className="mt-0.5 shrink-0">{getIcon(n.type)}</span>
                  <span className="min-w-0 flex-1">
                    <span className={cx("block text-body leading-snug", !n.read ? "font-bold" : "text-ink-soft")}>{n.message}</span>
                    <span className="num mt-0.5 block text-caption text-ink-soft">{formatTime(n.created_at)}</span>
                  </span>
                  {!n.read && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-accent" aria-label="Não lida" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
