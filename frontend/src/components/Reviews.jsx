import { Star } from "lucide-react";
import { useState } from "react";
import { useResource } from "../hooks/useResource";
import { request } from "../services/api";
import { Avatar } from "./ProductPhoto";
import { Feedback, Field, Pagination, ResourceState } from "./UI";

export function RatingSummary({ average, count = 0 }) {
  return (
    <p className="rating-summary">
      <Star size={16} aria-hidden="true" />
      {count
        ? `${Number(average).toLocaleString("pt-BR", { minimumFractionDigits: 1 })} de 5 · ${count} ${count === 1 ? "avaliação" : "avaliações"}`
        : "Ainda sem avaliações"}
    </p>
  );
}

export function ReviewForm({ order, onSaved }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await request(`/orders/${order.id}/review`, {
        method: "POST",
        body: {
          rating: Number(form.get("rating")),
          comment: form.get("comment"),
        },
      });
      onSaved();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  if (order.review)
    return (
      <div className="order-review">
        <strong>Sua avaliação: {order.review.rating} de 5 estrelas</strong>
        {order.review.comment && <p>{order.review.comment}</p>}
      </div>
    );
  if (!open)
    return (
      <button
        type="button"
        className="button secondary"
        onClick={() => setOpen(true)}
      >
        <Star size={16} /> Avaliar compra
      </button>
    );
  return (
    <form className="review-form" onSubmit={submit}>
      <h3>Avalie sua compra</h3>
      <p className="muted small-copy">
        Conte como estavam os produtos. Sua nota, comentário, primeiro nome e
        foto de perfil serão públicos. Não inclua endereço ou telefone.
      </p>
      <Field label="Nota da compra" name="rating" required defaultValue="">
        <option value="" disabled>
          Selecione uma nota
        </option>
        {[5, 4, 3, 2, 1].map((rating) => (
          <option key={rating} value={rating}>
            {rating} {rating === 1 ? "estrela" : "estrelas"}
          </option>
        ))}
      </Field>
      <label className="field">
        <span>Comentário (opcional)</span>
        <textarea name="comment" rows={3} maxLength={1000} />
      </label>
      <Feedback error={error} />
      <div className="form-actions">
        <button className="button" type="submit" disabled={busy}>
          {busy ? "Publicando…" : "Publicar avaliação"}
        </button>
        <button
          className="button secondary"
          type="button"
          disabled={busy}
          onClick={() => setOpen(false)}
        >
          Cancelar avaliação
        </button>
      </div>
    </form>
  );
}

export function ProductReviews({ productId }) {
  const [page, setPage] = useState(0);
  const resource = useResource(
    `/products/${productId}/reviews?offset=${page * 10}`,
  );
  return (
    <section className="product-reviews" aria-label="Avaliações dos clientes">
      <h2>Quem comprou, conta</h2>
      <p className="muted">
        Avaliações de clientes com compras concluídas deste produto.
      </p>
      <ResourceState resource={resource}>
        {resource.data?.length ? (
          <div className="review-list">
            {resource.data.map((review) => (
              <article className="review-card" key={review.id}>
                <div className="review-heading">
                  <Avatar
                    name={review.reviewer_name}
                    photoUrl={review.reviewer_photo_url}
                  />
                  <div>
                    <strong>{review.reviewer_name}</strong>
                    <p className="muted small-copy">
                      Compra verificada ·{" "}
                      {new Date(review.created_at).toLocaleDateString("pt-BR")}
                    </p>
                  </div>
                </div>
                <p className="rating-summary">
                  <Star size={16} aria-hidden="true" /> {review.rating} de 5
                  estrelas
                </p>
                {review.comment && (
                  <p className="review-comment">{review.comment}</p>
                )}
              </article>
            ))}
          </div>
        ) : (
          <p className="notice">Ainda não há avaliações nesta página.</p>
        )}
      </ResourceState>
      {(page > 0 || resource.data?.length === 10) && (
        <Pagination
          page={page}
          count={resource.data?.length || 0}
          size={10}
          onChange={setPage}
        />
      )}
    </section>
  );
}
