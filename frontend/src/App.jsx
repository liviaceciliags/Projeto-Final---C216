import { Link, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Empty, Loading } from "./components/UI";
import { useAuth } from "./context/AuthContext";
import { Admin } from "./pages/Admin";
import { Auth } from "./pages/Auth";
import { Catalog } from "./pages/Catalog";
import { Notifications } from "./pages/Notifications";
import { Orders } from "./pages/Orders";
import { Producer } from "./pages/Producer";
import { ProductDetail } from "./pages/ProductDetail";
import { EditProduct, ProductForm } from "./pages/ProductForm";
import { Profile } from "./pages/Profile";

function Protected({ children, requiredRole }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (requiredRole && user.role !== requiredRole)
    return (
      <div className="container page">
        <Empty title="Esta área pertence a outro perfil">
          Acesse as opções disponíveis na sua conta.
        </Empty>
        <Link className="button" to="/">
          Voltar à feira
        </Link>
      </div>
    );
  return children;
}

export function App() {
  const { user } = useAuth();
  const viewerKey = user?.id ?? "visitor";
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Catalog key={viewerKey} />} />
        <Route path="login" element={<Auth key="login" />} />
        <Route path="register" element={<Auth key="register" register />} />
        <Route
          path="products/:id"
          element={<ProductDetail key={viewerKey} />}
        />
        <Route
          path="products/new"
          element={
            <Protected requiredRole="producer">
              <ProductForm />
            </Protected>
          }
        />
        <Route
          path="products/:id/edit"
          element={
            <Protected requiredRole="producer">
              <EditProduct />
            </Protected>
          }
        />
        <Route
          path="producer"
          element={
            <Protected requiredRole="producer">
              <Producer />
            </Protected>
          }
        />
        <Route
          path="profile"
          element={
            <Protected>
              <Profile />
            </Protected>
          }
        />
        <Route
          path="orders"
          element={
            <Protected>
              <Orders />
            </Protected>
          }
        />
        <Route
          path="admin"
          element={
            <Protected requiredRole="admin">
              <Admin />
            </Protected>
          }
        />
        <Route
          path="notifications"
          element={
            <Protected>
              <Notifications key={viewerKey} />
            </Protected>
          }
        />
        <Route
          path="*"
          element={
            <div className="container page">
              <Empty title="Esse caminho não faz parte da feira">
                Confira o endereço ou volte ao início.
              </Empty>
              <Link to="/" className="button">
                Voltar à feira
              </Link>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
