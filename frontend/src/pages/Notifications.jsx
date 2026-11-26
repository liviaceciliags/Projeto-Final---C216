import { Bell, CheckCheck } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Empty, Feedback, Pagination, ResourceState } from "../components/UI";
import {
  refreshNotifications,
  useNotifications,
} from "../hooks/useNotifications";
import { request } from "../services/api";

export function Notifications() {
  const [page, setPage] = useState(0);
  const resource = useNotifications(page * 20);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function markRead(id) {
    setBusy(true);
    setError("");
    try {
      await request(
        id ? `/notifications/${id}/read` : "/notifications/read-all",
        { method: id ? "PATCH" : "POST" },
      );
      refreshNotifications();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="container page">
      <div className="section-heading">
        <div>
          <span className="eyebrow">ACOMPANHE SUA FEIRA</span>
          <h1>Notificações</h1>
          <p className="muted">
            Pedidos, entregas e disponibilidade dos produtos em um só lugar.
          </p>
        </div>
        <button
          type="button"
          className="button secondary"
          disabled={busy || !resource.data?.unread_count}
          onClick={() => markRead()}
        >
          <CheckCheck size={18} />
          Marcar todas como lidas
        </button>
      </div>
      <Feedback error={error} />
      {resource.data && (
        <p className="muted" role="status">
          {resource.data.unread_count} não lidas
        </p>
      )}
      <ResourceState resource={resource}>
        {resource.data?.items.length ? (
          <div className="notification-list">
            {resource.data.items.map((item) => (
              <article
                key={item.id}
                className={`notification-card ${item.is_read ? "" : "unread"}`}
              >
                <Bell size={22} aria-hidden="true" />
                <div className="notification-content">
                  <h2>
                    {item.title}
                    {!item.is_read && <span className="badge">Não lida</span>}
                  </h2>
                  <p>{item.message}</p>
                  <time dateTime={item.created_at} className="muted small-copy">
                    {new Date(item.created_at).toLocaleString("pt-BR")}
                  </time>
                  <div className="row-actions">
                    <Link to={item.href} className="button secondary">
                      Ver detalhes
                    </Link>
                    {!item.is_read && (
                      <button
                        type="button"
                        className="text-button"
                        disabled={busy}
                        onClick={() => markRead(item.id)}
                      >
                        Marcar como lida
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <Empty title="Tudo em dia">Suas atualizações aparecerão aqui.</Empty>
        )}
      </ResourceState>
      <Pagination
        page={page}
        count={resource.data?.items.length || 0}
        size={20}
        onChange={setPage}
      />
    </div>
  );
}
