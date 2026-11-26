import { useState } from "react";
import { Empty, Feedback, Pagination, ResourceState } from "../components/UI";
import { useResource } from "../hooks/useResource";
import { roles } from "../lib/format";
import { request } from "../services/api";

export function Admin() {
  const [tab, setTab] = useState("users");
  const [page, setPage] = useState(0);
  const resource = useResource(`/admin/${tab}?offset=${page * 100}`);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");
  async function toggle(item) {
    setBusy(item.id);
    setError("");
    try {
      await request(`/admin/${tab}/${item.id}`, {
        method: "PATCH",
        body: { is_active: !item.is_active },
      });
      resource.reload();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(null);
    }
  }
  return (
    <div className="container page">
      <span className="eyebrow">ADMINISTRAÇÃO</span>
      <h1>Cuidando da nossa feira</h1>
      <p className="muted">Gerencie contas e a disponibilidade dos anúncios.</p>
      <div className="tabs">
        {[
          ["users", "Contas"],
          ["products", "Anúncios"],
        ].map(([value, label]) => (
          <button
            type="button"
            className={tab === value ? "active" : ""}
            key={value}
            onClick={() => {
              setTab(value);
              setPage(0);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <Feedback error={error} />
      <ResourceState resource={resource}>
        {resource.data?.length ? (
          <div className="management-list">
            {resource.data.map((item) => (
              <article key={item.id} className="management-row">
                <div className="management-info">
                  <h3>{item.name}</h3>
                  <p>
                    {tab === "users"
                      ? `${roles[item.role]} · ${item.email}`
                      : `${item.producer_name} · ${item.city}, ${item.state}`}
                  </p>
                  <span
                    className={`status ${item.is_active ? "completed" : "canceled"}`}
                  >
                    {item.is_active ? "Ativo" : "Suspenso"}
                  </span>
                </div>
                {item.role !== "admin" && (
                  <button
                    className="button secondary"
                    type="button"
                    disabled={busy === item.id}
                    onClick={() => toggle(item)}
                  >
                    {item.is_active ? "Suspender" : "Reativar"}
                  </button>
                )}
              </article>
            ))}
          </div>
        ) : (
          <Empty title="Nenhum registro encontrado">
            Novos registros aparecerão aqui.
          </Empty>
        )}
      </ResourceState>
      <Pagination
        page={page}
        size={100}
        count={resource.data?.length || 0}
        onChange={setPage}
      />
    </div>
  );
}
