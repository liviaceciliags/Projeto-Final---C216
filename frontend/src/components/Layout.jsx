import {
  Leaf,
  LogOut,
  MapPin,
  Package,
  ShoppingBasket,
  Sprout,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { NotificationBell } from "./NotificationBell";
import { Avatar } from "./ProductPhoto";
import { Feedback } from "./UI";

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  async function signOut() {
    try {
      await logout();
      navigate("/");
    } catch (failure) {
      setError(failure.message);
    }
  }
  return (
    <>
      <a className="skip-link" href="#main">
        Pular para o conteúdo
      </a>
      <div className="topline">
        Pertinho de quem planta. Melhor para quem compra.
        <span>
          <Leaf size={14} /> Valorize a agricultura local
        </span>
      </div>
      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">
              <Sprout size={28} />
            </span>
            <span>
              feira<span className="brand-light">da</span>terra
              <small>DO CAMPO PARA VOCÊ</small>
            </span>
          </Link>
          <nav className="desktop-nav" aria-label="Principal">
            <NavLink to="/" end>
              A feira
            </NavLink>
            {user && (
              <NavLink to="/orders">
                {user.role === "courier" ? "Entregas" : "Pedidos"}
              </NavLink>
            )}
            {user?.role === "producer" && (
              <NavLink to="/producer">Meus produtos</NavLink>
            )}
            {user?.role === "admin" && (
              <NavLink to="/admin">Administração</NavLink>
            )}
          </nav>
          <div className="header-actions">
            {user ? (
              <>
                <span className="location">
                  <MapPin size={17} />
                  {user.city}, {user.state}
                </span>
                <NotificationBell key={user.id} />
                <Link to="/profile" aria-label="Meu perfil">
                  <Avatar photoUrl={user.photo_url} name={user.name} />
                </Link>
                <button
                  type="button"
                  className="icon-button"
                  onClick={signOut}
                  aria-label="Sair"
                >
                  <LogOut size={19} />
                </button>
              </>
            ) : (
              <>
                <Link className="login-link" to="/login">
                  Entrar
                </Link>
                <Link className="button" to="/register">
                  Criar conta
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main id="main">
        <Feedback error={error} />
        <Outlet />
      </main>
      <footer className="footer">
        <div>
          <Sprout size={22} />
          <strong>feira da terra</strong>
          <span>Uma conexão mais próxima com o alimento.</span>
        </div>
        <span>Feito para quem cultiva e para quem escolhe fresco.</span>
      </footer>
      <nav className="mobile-nav" aria-label="Navegação móvel">
        <NavLink to="/" end>
          <ShoppingBasket size={22} />
          Feira
        </NavLink>
        <NavLink to="/orders">
          <Package size={22} />
          {user?.role === "courier" ? "Entregas" : "Pedidos"}
        </NavLink>
        {user?.role === "producer" && (
          <NavLink to="/producer">
            <Sprout size={22} />
            Produtos
          </NavLink>
        )}
        <NavLink to={user ? "/profile" : "/login"}>
          <UserRound size={22} />
          Minha conta
        </NavLink>
      </nav>
    </>
  );
}
