import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ProductPhoto } from "../components/ProductPhoto";
import { Empty, Feedback, Pagination, ResourceState } from "../components/UI";
import { useMarketDay } from "../hooks/useMarketDay";
import { useResource } from "../hooks/useResource";
import { displayDate, productAvailability } from "../lib/dates";
import { money } from "../lib/format";
import { request } from "../services/api";

export function Producer() {
  const today = useMarketDay();
  const [page, setPage] = useState(0);
  const resource = useResource(`/products/mine?offset=${page * 24}`);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function remove(id) {
    setBusy(true);
    setError("");
    try {
      await request(`/products/${id}`, { method: "DELETE" });
      setDeleting(null);
      resource.reload();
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
          <span className="eyebrow">ÁREA DO PRODUTOR</span>
          <h1>Minha colheita</h1>
          <p>Cuide dos seus anúncios, preços e disponibilidade.</p>
        </div>
        <Link to="/products/new" className="button">
          <Plus size={18} />
          Novo produto
        </Link>
      </div>
      <Feedback error={error} />
      <ResourceState resource={resource}>
        {resource.data?.length ? (
          <div className="management-list">
            {resource.data.map((product) => (
              <article className="management-row" key={product.id}>
                <div className={`management-picture ${product.category}`}>
                  <ProductPhoto product={product} />
                </div>
                <div className="management-info">
                  <h3>
                    <Link
                      to={`/products/${product.id}${["expired", "pending_dates"].includes(productAvailability(product, today)) ? "/edit" : ""}`}
                    >
                      {product.name}
                    </Link>
                  </h3>
                  <p>
                    {money(product.price)} / {product.unit} · Estoque:{" "}
                    {product.stock}
                  </p>
                  <small>
                    {product.city}, {product.state} ·{" "}
                    {product.delivery_available
                      ? "Entrega e retirada"
                      : "Retirada"}
                  </small>
                  <p className="muted small-copy">
                    Colheita/coleta: {displayDate(product.harvested_on)} ·
                    Validade: {displayDate(product.expires_on)}
                  </p>
                  {productAvailability(product, today) === "expired" && (
                    <p className="notice error">
                      Vencido — fora da feira. Cadastre um novo anúncio para uma
                      nova colheita.
                    </p>
                  )}
                  {productAvailability(product, today) === "pending_dates" && (
                    <p className="notice">
                      Fora da feira: informe as datas de colheita/coleta e
                      validade.
                    </p>
                  )}
                </div>
                {deleting === product.id ? (
                  <div className="confirm-delete">
                    <p>
                      Excluir este anúncio? O histórico de pedidos será
                      preservado.
                    </p>
                    <button
                      type="button"
                      className="button danger"
                      disabled={busy}
                      onClick={() => remove(product.id)}
                    >
                      Confirmar exclusão
                    </button>
                    <button
                      type="button"
                      className="button secondary"
                      onClick={() => setDeleting(null)}
                    >
                      Voltar
                    </button>
                  </div>
                ) : (
                  <div className="row-actions">
                    <Link
                      className="button secondary"
                      to={`/products/${product.id}/edit`}
                    >
                      <Pencil size={16} />
                      Editar
                    </Link>
                    <button
                      type="button"
                      className="icon-button danger-text"
                      aria-label={`Excluir ${product.name}`}
                      onClick={() => setDeleting(product.id)}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <Empty title="Sua primeira colheita começa aqui">
            Cadastre seu primeiro produto para aparecer na feira.
          </Empty>
        )}
      </ResourceState>
      <Pagination
        page={page}
        count={resource.data?.length || 0}
        onChange={setPage}
      />
    </div>
  );
}
