import { MapPin, Package, Truck } from "lucide-react";
import { useState } from "react";
import { useLocation } from "react-router-dom";
import { ReviewForm } from "../components/Reviews";
import { Empty, Feedback, Pagination, ResourceState } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { useResource } from "../hooks/useResource";
import { money, orderActions, statuses } from "../lib/format";
import { request } from "../services/api";

export function Orders() {
  const { user } = useAuth();
  const location = useLocation();
  const [tab, setTab] = useState(() =>
    new URLSearchParams(location.search).get("tab") === "available"
      ? "available"
      : "mine",
  );
  const [page, setPage] = useState(0);
  const available = user.role === "courier" && tab === "available";
  const resource = useResource(
    `/orders${available ? "/available" : ""}?offset=${page * 100}`,
  );
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(null);
  async function act(id, action) {
    setBusy(id);
    setError("");
    try {
      await request(`/orders/${id}`, { method: "PATCH", body: { action } });
      setConfirmCancel(null);
      resource.reload();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(null);
    }
  }
  return (
    <div className="container page">
      <span className="eyebrow">CADA PEDIDO, UMA CONEXÃO</span>
      <h1>{user.role === "courier" ? "Minhas entregas" : "Meus pedidos"}</h1>
      <p className="muted">
        {user.role === "producer"
          ? "Acompanhe os pedidos da sua produção, do preparo à entrega."
          : user.role === "courier"
            ? `Entregas disponíveis em ${user.city}, ${user.state}.`
            : "Acompanhe o caminho dos seus alimentos até você."}
      </p>
      <Feedback error={error} success={location.state?.message} />
      {user.role === "courier" && (
        <div className="tabs">
          {[
            ["mine", "Minhas entregas"],
            ["available", "Disponíveis na região"],
          ].map(([value, label]) => (
            <button
              className={tab === value ? "active" : ""}
              type="button"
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
      )}
      <ResourceState resource={resource}>
        {resource.data?.length ? (
          <div className="order-list">
            {resource.data.map((order) => (
              <article className="order-card" key={order.id}>
                <div className="order-header">
                  <span>
                    <Package size={19} />
                    Pedido #{order.id}
                  </span>
                  <span className={`status ${order.status || "ready"}`}>
                    {available
                      ? "Disponível para entrega"
                      : statuses[order.status]}
                  </span>
                </div>
                <div className="order-main">
                  <div>
                    <h3>{order.product_name}</h3>
                    <p>
                      {order.quantity} {order.unit} · {order.city},{" "}
                      {order.state}
                    </p>
                    {!available && (
                      <>
                        <p className="delivery-note">
                          {order.fulfillment === "delivery" ? (
                            <Truck size={17} />
                          ) : (
                            <MapPin size={17} />
                          )}{" "}
                          {order.fulfillment === "delivery"
                            ? "Entrega em domicílio"
                            : "Retirada no produtor"}
                        </p>
                        <p className="muted small-copy">
                          Retirada: {order.pickup_address}
                        </p>
                        {order.fulfillment === "delivery" && (
                          <p className="muted small-copy">
                            Destino: {order.address}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                  {!available && (
                    <div className="order-total">
                      <strong>{money(order.total)}</strong>
                      <small>
                        {new Date(order.created_at).toLocaleDateString("pt-BR")}
                      </small>
                    </div>
                  )}
                </div>
                <div className="form-actions">
                  {available ? (
                    <button
                      type="button"
                      className="button"
                      disabled={busy === order.id}
                      onClick={() => act(order.id, "claim")}
                    >
                      Assumir entrega
                    </button>
                  ) : (
                    orderActions(order, user).map(([action, label]) =>
                      action === "cancel" ? (
                        <button
                          type="button"
                          className="button secondary"
                          key={action}
                          disabled={busy === order.id}
                          onClick={() => setConfirmCancel(order.id)}
                        >
                          {label}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="button"
                          key={action}
                          disabled={busy === order.id}
                          onClick={() => act(order.id, action)}
                        >
                          {label}
                        </button>
                      ),
                    )
                  )}
                </div>
                {user.role === "customer" && order.status === "completed" && (
                  <ReviewForm order={order} onSaved={resource.reload} />
                )}
                {confirmCancel === order.id && (
                  <div className="cancel-prompt">
                    <p>
                      Confirmar o cancelamento? Os itens voltarão ao estoque.
                    </p>
                    <button
                      className="button danger"
                      type="button"
                      disabled={busy === order.id}
                      onClick={() => act(order.id, "cancel")}
                    >
                      Confirmar cancelamento
                    </button>
                    <button
                      type="button"
                      className="button secondary"
                      onClick={() => setConfirmCancel(null)}
                    >
                      Manter pedido
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <Empty
            title={
              available
                ? "Nenhuma entrega disponível agora"
                : "Ainda não há pedidos por aqui"
            }
          >
            {available
              ? "Volte em breve para conferir os pedidos prontos da sua região."
              : "Os novos pedidos aparecerão aqui."}
          </Empty>
        )}
      </ResourceState>
      <Pagination
        page={page}
        size={100}
        count={resource.data?.length || 0}
        onChange={setPage}
      />
      <button className="text-button" type="button" onClick={resource.reload}>
        Atualizar lista
      </button>
    </div>
  );
}
