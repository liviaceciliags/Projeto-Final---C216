import { Leaf, Sprout } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Produce } from "../components/Produce";
import { Feedback, Field, StateField } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { request } from "../services/api";

export function Auth({ register = false }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      if (register)
        await request("/auth/register", { method: "POST", body: values });
      await login({ email: values.email, password: values.password });
      navigate("/");
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="container auth-layout">
      <aside className="auth-story">
        <Sprout size={38} />
        <h1>
          Mais perto da terra.
          <br />
          Mais perto de você.
        </h1>
        <p>
          Faça parte de uma feira que conecta pessoas, valoriza produtores e
          leva frescor para a sua rotina.
        </p>
        <Produce category="greens" />
        <span>
          <Leaf size={18} />
          Boas escolhas florescem por aqui.
        </span>
      </aside>
      <section className="auth-form">
        <span className="eyebrow">BEM-VINDO À FEIRA</span>
        <h2>
          {register ? "Vamos criar sua conta?" : "Que bom ter você de volta."}
        </h2>
        <p>
          {register
            ? "Escolha seu perfil para começar."
            : "Entre para acompanhar seus pedidos e sua feira."}
        </p>
        <form onSubmit={submit}>
          <Feedback error={error} />
          {register && (
            <>
              <Field
                label="Nome completo"
                name="name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={100}
              />
              <Field
                label="Quero participar como"
                name="role"
                defaultValue={
                  params.get("role") === "producer" ? "producer" : "customer"
                }
              >
                <option value="customer">Cliente — quero comprar</option>
                <option value="producer">Produtor — quero vender</option>
                <option value="courier">Entregador — quero entregar</option>
              </Field>
              <div className="form-row">
                <Field
                  label="Cidade"
                  name="city"
                  autoComplete="address-level2"
                  required
                  minLength={2}
                  maxLength={100}
                />
                <StateField defaultValue="MG" />
              </div>
            </>
          )}
          <Field
            label="E-mail"
            type="email"
            name="email"
            required
            autoComplete="email"
            maxLength={254}
          />
          <Field
            label="Senha"
            name="password"
            type="password"
            required
            minLength={register ? 12 : 1}
            maxLength={128}
            autoComplete={register ? "new-password" : "current-password"}
          />
          {register && (
            <small>
              Use pelo menos 12 caracteres. Sua senha não será exibida.
            </small>
          )}
          <button type="submit" className="button full" disabled={busy}>
            {busy
              ? "Aguarde…"
              : register
                ? "Criar minha conta"
                : "Entrar na feira"}
          </button>
        </form>
        <p className="auth-switch">
          {register ? "Já tem uma conta?" : "Ainda não tem conta?"}{" "}
          <Link to={register ? "/login" : "/register"}>
            {register ? "Entrar" : "Criar conta"}
          </Link>
        </p>
      </section>
    </div>
  );
}
