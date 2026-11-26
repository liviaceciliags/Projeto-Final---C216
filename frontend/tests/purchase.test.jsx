import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { AuthProvider } from "../src/context/AuthContext";
import { Purchase } from "../src/pages/ProductDetail";

const product = {
  id: 7,
  name: "Cenoura",
  category: "vegetables",
  price: "4.50",
  unit: "kg",
  stock: 5,
  producer_name: "Sítio",
  city: "Santa Rita",
  state: "MG",
  pickup_address: "Sítio, km 2",
  delivery_available: true,
  harvested_on: "2020-01-01",
  expires_on: "2099-01-01",
};

it("compra envia quantidade e idempotência, nunca preço do navegador", async () => {
  const fetch = vi.fn().mockImplementation(async (url) => ({
    ok: true,
    status: 200,
    json: async () =>
      url.endsWith("/auth/me") ? { id: 2, role: "customer" } : { id: 10 },
  }));
  vi.stubGlobal("fetch", fetch);
  render(
    <MemoryRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Purchase product={product} />} />
          <Route path="/orders" element={<h1>Compra concluída</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  const confirm = await screen.findByRole("button", {
    name: "Confirmar pedido",
  });
  await user.clear(screen.getByLabelText("Quantidade"));
  await user.type(screen.getByLabelText("Quantidade"), "2");
  await user.click(confirm);
  expect(await screen.findByText("Compra concluída")).toBeVisible();
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
  const body = JSON.parse(fetch.mock.calls[1][1].body);
  expect(body).toMatchObject({
    product_id: 7,
    quantity: 2,
    fulfillment: "pickup",
  });
  expect(body.request_key).toMatch(/^[0-9a-f-]{36}$/);
  expect(body).not.toHaveProperty("price");
});
