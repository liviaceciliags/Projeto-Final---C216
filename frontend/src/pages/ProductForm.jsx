import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PhotoPicker } from "../components/PhotoPicker";
import { Feedback, Field, ResourceState, StateField } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { useResource } from "../hooks/useResource";
import { marketToday } from "../lib/dates";
import { categories } from "../lib/format";
import { request } from "../services/api";

export function EditProduct() {
  const { id } = useParams();
  const resource = useResource(`/products/${id}/manage`);
  return (
    <ResourceState resource={resource}>
      {resource.data && <ProductForm product={resource.data} />}
    </ResourceState>
  );
}

export function ProductForm({ product }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState(undefined);
  const [savedId, setSavedId] = useState(product?.id);
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const values = {
      ...Object.fromEntries(form),
      stock: Number(form.get("stock")),
      delivery_available: form.get("delivery_available") === "on",
    };
    try {
      const saved = await request(
        savedId ? `/products/${savedId}` : "/products",
        {
          method: savedId ? "PATCH" : "POST",
          body: values,
        },
      );
      setSavedId(saved.id);
      if (photo !== undefined) {
        try {
          await request(
            `/products/${saved.id}/photo`,
            photo === null ? { method: "DELETE" } : { method: "POST", photo },
          );
        } catch (failure) {
          setError(
            `Os dados do produto foram salvos, mas a foto não. ${failure.message} Clique em salvar para tentar novamente.`,
          );
          return;
        }
      }
      navigate("/producer");
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="container narrow page">
      <Link className="breadcrumb" to="/producer">
        Meus produtos / {product ? "Editar" : "Novo anúncio"}
      </Link>
      <h1>{product ? "Editar produto" : "Compartilhe sua colheita"}</h1>
      <p className="muted">
        Informações claras ajudam seus clientes a escolher.
      </p>
      <form className="panel" onSubmit={save}>
        <Feedback error={error} />
        <PhotoPicker
          label="Foto do produto"
          currentUrl={product?.photo_url}
          value={photo}
          onChange={setPhoto}
          disabled={busy}
        />
        <Field
          label="Nome do produto"
          name="name"
          defaultValue={product?.name}
          required
          minLength={2}
          maxLength={100}
        />
        <label className="field">
          <span>Descrição</span>
          <textarea
            name="description"
            rows={4}
            minLength={10}
            maxLength={1000}
            defaultValue={product?.description}
            required
          />
        </label>
        <div className="form-row">
          <Field
            label="Categoria"
            name="category"
            defaultValue={product?.category || "vegetables"}
          >
            {Object.entries(categories).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Field>
          <Field
            label="Unidade"
            name="unit"
            defaultValue={product?.unit || "kg"}
          >
            {["kg", "unidade", "maço", "litro", "dúzia", "pote"].map((unit) => (
              <option key={unit}>{unit}</option>
            ))}
          </Field>
        </div>
        <div className="form-row">
          <Field
            label="Data de colheita/coleta"
            name="harvested_on"
            type="date"
            max={marketToday()}
            defaultValue={product?.harvested_on || ""}
            required
          />
          <Field
            label="Data de validade"
            name="expires_on"
            type="date"
            defaultValue={product?.expires_on || ""}
            required
          />
        </div>
        <p className="muted small-copy">
          A validade deve ser igual ou posterior à colheita/coleta. O produto
          sai da feira após essa data, no horário de Brasília.
        </p>
        <div className="form-row">
          <Field
            label="Preço por unidade (R$)"
            name="price"
            type="number"
            min="0.01"
            max="99999999"
            step="0.01"
            defaultValue={product?.price}
            required
          />
          <Field
            label="Estoque disponível"
            name="stock"
            type="number"
            min="0"
            max="1000000"
            step="1"
            defaultValue={product?.stock}
            required
          />
        </div>
        <div className="form-row">
          <Field
            label="Cidade do produto"
            name="city"
            defaultValue={product?.city || user.city}
            required
            minLength={2}
            maxLength={100}
          />
          <StateField defaultValue={product?.state || user.state} />
        </div>
        <Field
          label="Local de retirada"
          name="pickup_address"
          defaultValue={product?.pickup_address}
          minLength={5}
          maxLength={250}
          placeholder="Endereço ou ponto de retirada"
          required
        />
        <p className="muted small-copy">
          O local de retirada ficará visível no anúncio. Informe um ponto
          adequado para receber clientes.
        </p>
        <label className="check-field">
          <input
            type="checkbox"
            name="delivery_available"
            defaultChecked={product?.delivery_available || false}
          />
          <span>Disponibilizar entrega nesta cidade</span>
        </label>
        <div className="form-actions">
          <button type="submit" className="button" disabled={busy}>
            {busy
              ? "Salvando…"
              : savedId
                ? "Salvar alterações"
                : "Publicar produto"}
          </button>
          <Link className="button secondary" to="/producer">
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  );
}
