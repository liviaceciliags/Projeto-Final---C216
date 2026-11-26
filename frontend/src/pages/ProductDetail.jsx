import { MapPin, Truck } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PaymentMethods } from "../components/PaymentMethods";
import { Avatar, ProductPhoto } from "../components/ProductPhoto";
import { ProductReviews, RatingSummary } from "../components/Reviews";
import { Feedback, Field, ResourceState } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { useMarketDay } from "../hooks/useMarketDay";
import { useResource } from "../hooks/useResource";
import { displayDate, productAvailability } from "../lib/dates";
import { categories, money } from "../lib/format";
import { request } from "../services/api";

export function ProductDetail() {
  const { id } = useParams();
  const resource = useResource(`/products/${id}`);
  return (
    <div className="container page">
      <Link className="breadcrumb" to="/">
        Feira / Produto
      </Link>
      <ResourceState resource={resource}>
        {resource.data && (
          <>
            <Purchase key={resource.data.id} product={resource.data} />
            <ProductReviews
              key={resource.data.id}
              productId={resource.data.id}
            />
          </>
        )}
      </ResourceState>
    </div>
  );
}

export function Purchase({ product }) {
  const today = useMarketDay();
  const unavailable = ["expired", "pending_dates"].includes(
    productAvailability(product, today),
  );
  const { user } = useAuth();
  const navigate = useNavigate();
  const [quantity, setQuantity] = useState(1);
  const [fulfillment, setFulfillment] = useState("pickup");
  const [requestKey] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function buy(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const address = new FormData(event.currentTarget).get("address") || "";
    try {
      await request("/orders", {
        method: "POST",
        body: {
          product_id: product.id,
          quantity: Number(quantity),
          fulfillment,
          address,
          request_key: requestKey,
        },
      });
      navigate("/orders", {
        state: {
          message: "Pedido realizado! Acompanhe a confirmação do produtor.",
        },
      });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="detail-layout">
      <div className={`detail-picture ${product.category}`}>
        <ProductPhoto product={product} />
        {!product.photo_url && <span>Ilustração da categoria</span>}
      </div>
      <div className="detail-copy">
        <span className="eyebrow">
          {categories[product.category]} · DIRETO DO CAMPO
        </span>
        <h1>{product.name}</h1>
        <RatingSummary
          average={product.average_rating}
          count={product.review_count}
        />
        <p className="detail-description">{product.description}</p>
        <p className="muted small-copy">
          Colheita/coleta: {displayDate(product.harvested_on)} · Validade:{" "}
          {displayDate(product.expires_on)}
        </p>
        {unavailable && (
          <p className="notice error">
            Este anúncio não está mais disponível para compra.
          </p>
        )}
        <div className="producer-line">
          <Avatar
            photoUrl={product.producer_photo_url}
            name={product.producer_name}
          />
          <div>
            <strong>{product.producer_name}</strong>
            <span>
              <MapPin size={14} />
              {product.city}, {product.state}
            </span>
          </div>
        </div>
        <p className="detail-price">
          {user?.role === "customer" && product.purchased_from_producer && (
            <span className="purchase-history">
              Você já comprou deste produtor
            </span>
          )}
          {money(product.price)}
          <span> / {product.unit}</span>
        </p>
        <p className="muted">
          {product.stock} {product.unit} disponíveis
        </p>
        <form onSubmit={buy}>
          <Feedback error={error} />
          <Field
            label="Quantidade"
            type="number"
            min="1"
            max={Math.min(product.stock, 10000)}
            step="1"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            required
          />
          <fieldset className="fulfillment">
            <legend>Como você prefere receber?</legend>
            <label className={fulfillment === "pickup" ? "chosen" : ""}>
              <input
                type="radio"
                name="fulfillment"
                value="pickup"
                checked={fulfillment === "pickup"}
                onChange={() => setFulfillment("pickup")}
              />
              <MapPin />
              <span>
                <strong>Retirar no produtor</strong>
                <small>{product.pickup_address}</small>
              </span>
            </label>
            {product.delivery_available && (
              <label className={fulfillment === "delivery" ? "chosen" : ""}>
                <input
                  type="radio"
                  name="fulfillment"
                  value="delivery"
                  checked={fulfillment === "delivery"}
                  onChange={() => setFulfillment("delivery")}
                />
                <Truck />
                <span>
                  <strong>Receber em casa</strong>
                  <small>
                    Em {product.city}, {product.state}
                  </small>
                </span>
              </label>
            )}
          </fieldset>
          {fulfillment === "delivery" && (
            <Field
              label="Endereço de entrega"
              name="address"
              placeholder="Rua, número, bairro e complemento"
              minLength={5}
              maxLength={250}
              required
            />
          )}
          <div className="total">
            <span>Total dos produtos</span>
            <strong>
              {money(Number(product.price) * Number(quantity || 0))}
            </strong>
          </div>
          <p className="muted small-copy">
            Pagamento combinado com o produtor.
          </p>
          <PaymentMethods methods={product.payment_methods} />
          {!user ? (
            <Link className="button full" to="/login">
              Entrar para comprar
            </Link>
          ) : user.role !== "customer" ? (
            <p className="notice">
              As compras estão disponíveis para perfis de cliente.
            </p>
          ) : (
            <button
              className="button full"
              type="submit"
              disabled={busy || !product.stock || unavailable}
            >
              {unavailable
                ? "Produto indisponível"
                : busy
                  ? "Confirmando…"
                  : !product.stock
                    ? "Produto esgotado"
                    : "Confirmar pedido"}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
