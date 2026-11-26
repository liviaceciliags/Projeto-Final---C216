import { LoaderCircle, Sprout } from "lucide-react";
import { useId } from "react";
import { states } from "../lib/format";

export function Field({ label, children, ...props }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children ? (
        <select id={id} {...props}>
          {children}
        </select>
      ) : (
        <input id={id} {...props} />
      )}
    </div>
  );
}
export function StateField(props) {
  return (
    <Field label="UF" name="state" required {...props}>
      {states.map((state) => (
        <option key={state}>{state}</option>
      ))}
    </Field>
  );
}
export function Feedback({ error, success }) {
  return (
    <>
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="notice success" role="status">
          {success}
        </p>
      )}
    </>
  );
}
export function Loading() {
  return (
    <div className="loading" role="status">
      <LoaderCircle className="spin" size={22} /> Carregando…
    </div>
  );
}
export function Empty({ title, children }) {
  return (
    <div className="empty">
      <Sprout size={38} />
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
export function ResourceState({ resource, children }) {
  if (resource.loading) return <Loading />;
  if (resource.error)
    return (
      <div className="empty">
        <Feedback error={resource.error} />
        <button
          type="button"
          className="button secondary"
          onClick={resource.reload}
        >
          Tentar novamente
        </button>
      </div>
    );
  return children;
}
export function Pagination({ page, count, size = 24, onChange }) {
  return (
    <div className="pagination">
      <button
        type="button"
        className="button secondary"
        disabled={page === 0}
        onClick={() => onChange(page - 1)}
      >
        Anterior
      </button>
      <span>Página {page + 1}</span>
      <button
        type="button"
        className="button secondary"
        disabled={count < size}
        onClick={() => onChange(page + 1)}
      >
        Próxima
      </button>
    </div>
  );
}
