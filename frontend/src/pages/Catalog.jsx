import {
  Apple,
  Carrot,
  Leaf,
  MapPin,
  Milk,
  Search,
  ShoppingBasket,
  Sprout,
  Truck,
  Wheat,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { Produce } from "../components/Produce";
import { ProductPhoto } from "../components/ProductPhoto";
import { RatingSummary } from "../components/Reviews";
import { Empty, Field, Pagination, ResourceState } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { useMarketDay } from "../hooks/useMarketDay";
import { useResource } from "../hooks/useResource";
import { displayDate, productAvailability } from "../lib/dates";
import { categories, money } from "../lib/format";

const icons = {
  vegetables: Carrot,
  fruits: Apple,
  greens: Leaf,
  dairy: Milk,
  pantry: Wheat,
};

export function ProductCard({ product, showPurchaseHistory = false }) {
  return (
    <article className="product-card">
      <Link
        className={`product-picture ${product.category}`}
        to={`/products/${product.id}`}
        aria-label={`Ver ${product.name}`}
      >
        <ProductPhoto product={product} />
        <span className="picture-tag">
          {product.stock > 0 ? "Direto do produtor" : "Esgotado"}
        </span>
      </Link>
      <div className="product-body">
        <span className="eyebrow">{categories[product.category]}</span>
        <Link to={`/products/${product.id}`}>
          <h3>{product.name}</h3>
        </Link>
        <p className="producer-name">
          <Sprout size={14} />
          {product.producer_name}
        </p>
        <RatingSummary
          average={product.average_rating}
          count={product.review_count}
        />
        {showPurchaseHistory && product.purchased_from_producer && (
          <p className="purchase-history">Você já comprou deste produtor</p>
        )}
        <p className="product-location">
          <MapPin size={14} />
          {product.city}, {product.state}
        </p>
        <p className="muted small-copy">
          Validade: {displayDate(product.expires_on)}
        </p>
        <div className="price-row">
          <p>
            <strong>{money(product.price)}</strong>
            <span> / {product.unit}</span>
          </p>
          <Link
            className="add-button"
            to={`/products/${product.id}`}
            aria-label={`Comprar ${product.name}`}
          >
            <ShoppingBasket size={20} />
          </Link>
        </div>
        <p className="delivery-note">
          {product.delivery_available ? (
            <>
              <Truck size={14} />
              Entrega ou retirada
            </>
          ) : (
            <>
              <MapPin size={14} />
              Retirada no produtor
            </>
          )}
        </p>
      </div>
    </article>
  );
}

export function Catalog() {
  const today = useMarketDay();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const page = Math.max(0, Number(params.get("page")) || 0);
  const query = new URLSearchParams(params);
  query.delete("page");
  query.set("offset", String(page * 24));
  const resource = useResource(`/products?${query}`);
  const visibleProducts = resource.data?.filter(
    (product) =>
      !["expired", "pending_dates"].includes(
        productAvailability(product, today),
      ),
  );
  function filter(key, value) {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    next.delete("page");
    setParams(next);
  }
  function search(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const next = new URLSearchParams(params);
    for (const key of ["search", "city"])
      values.get(key) ? next.set(key, values.get(key)) : next.delete(key);
    next.delete("page");
    setParams(next);
  }
  return (
    <div className="container">
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-kicker">
            <Leaf size={16} /> FRESCOR QUE VEM DE PERTO
          </span>
          <h1>
            Da terra à sua mesa.
            <br />
            <em>Simples assim.</em>
          </h1>
          <p>
            Encontre alimentos frescos, conheça quem produz
            <br className="desktop-only" /> e leve um pedacinho do campo para
            casa.
          </p>
          <a className="button" href="#catalog">
            Explorar a feira
          </a>
          <div className="hero-note">
            <Sprout size={17} />
            Produtores locais. Escolhas com mais sabor.
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="sun" />
          <div className="art-label">cultivado com cuidado</div>
          <Produce className="hero-greens" category="greens" />
          <Produce className="hero-fruits" category="fruits" />
          <Produce className="hero-tomato" category="vegetables" />
          <div className="basket">
            <span />
            <span />
            <span />
          </div>
          <div className="fresh-seal">
            <Leaf size={25} />
            <span>
              DA NOSSA
              <br />
              TERRA
            </span>
          </div>
        </div>
      </section>
      <section className="benefits" aria-label="Como funciona">
        <div>
          <Sprout />
          <span>
            <strong>Compre de quem produz</strong>
            <small>Valorize o trabalho da sua região</small>
          </span>
        </div>
        <div>
          <ShoppingBasket />
          <span>
            <strong>Escolha no seu tempo</strong>
            <small>Alimentos para o seu dia a dia</small>
          </span>
        </div>
        <div>
          <Truck />
          <span>
            <strong>Receba ou retire</strong>
            <small>Do jeito que funciona para você</small>
          </span>
        </div>
      </section>
      <section className="catalog-section" id="catalog">
        <div className="section-heading">
          <div>
            <span className="eyebrow">SUA FEIRA, TODOS OS DIAS</span>
            <h2>O que vai à mesa hoje?</h2>
          </div>
          <p>Uma boa escolha começa na origem.</p>
        </div>
        <div className="categories">
          <button
            type="button"
            className={`category all ${!params.get("category") ? "selected" : ""}`}
            onClick={() => filter("category", "")}
          >
            <ShoppingBasket />
            <span>Toda a feira</span>
          </button>
          {Object.entries(categories).map(([key, title]) => {
            const Icon = icons[key];
            return (
              <button
                type="button"
                key={key}
                className={`category ${key} ${params.get("category") === key ? "selected" : ""}`}
                onClick={() => filter("category", key)}
              >
                <Icon />
                <span>{title}</span>
              </button>
            );
          })}
        </div>
        <form
          className="search-bar"
          onSubmit={search}
          key={`${params.get("search")}-${params.get("city")}`}
        >
          <label className="search-input">
            <Search size={20} />
            <input
              aria-label="Buscar produtos"
              name="search"
              placeholder="O que você está procurando?"
              defaultValue={params.get("search") || ""}
              maxLength={100}
            />
          </label>
          <label className="city-input">
            <MapPin size={19} />
            <input
              aria-label="Filtrar por cidade"
              name="city"
              placeholder="Sua cidade"
              defaultValue={params.get("city") || ""}
              maxLength={100}
            />
          </label>
          <button type="submit" className="button">
            Buscar
          </button>
        </form>
        <div className="results-heading">
          <h3>
            {params.get("category")
              ? categories[params.get("category")]
              : "Fresquinhos da região"}
          </h3>
          <Field
            label="Recebimento"
            aria-label="Recebimento"
            value={params.get("delivery") || ""}
            onChange={(event) => filter("delivery", event.target.value)}
          >
            <option value="">Entrega e retirada</option>
            <option value="true">Com entrega disponível</option>
            <option value="false">Somente retirada</option>
          </Field>
        </div>
        <ResourceState resource={resource}>
          {visibleProducts?.length ? (
            <div className="product-grid">
              {visibleProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  showPurchaseHistory={user?.role === "customer"}
                />
              ))}
            </div>
          ) : (
            <Empty title="A feira está esperando a próxima colheita">
              Nenhum produto encontrado. Experimente outra busca ou região.
            </Empty>
          )}
        </ResourceState>
        {!resource.loading && !resource.error && (
          <Pagination
            page={page}
            count={resource.data?.length || 0}
            onChange={(nextPage) => {
              const next = new URLSearchParams(params);
              next.set("page", String(nextPage));
              setParams(next);
            }}
          />
        )}
      </section>
      <section className="producer-banner">
        <div className="banner-icon">
          <Sprout size={42} />
        </div>
        <div>
          <span className="eyebrow">QUEM PLANTA TAMBÉM TEM SEU LUGAR</span>
          <h2>Sua colheita pode chegar mais longe.</h2>
          <p>Abra seu perfil de produtor e encontre clientes da sua região.</p>
        </div>
        <Link className="button secondary" to="/register?role=producer">
          Quero vender na feira
        </Link>
      </section>
    </div>
  );
}
