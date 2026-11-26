import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { Catalog } from "../src/pages/Catalog";

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({ user: null }),
}));

const tomato = {
  id: 1,
  name: "Tomate da horta",
  category: "vegetables",
  price: "8.50",
  unit: "kg",
  stock: 10,
  producer_name: "Sítio Esperança",
  city: "Santa Rita",
  state: "MG",
  delivery_available: true,
  harvested_on: "2020-01-01",
  expires_on: "2099-01-01",
};

it("carrega produtos da API e busca por nome", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValue({ ok: true, status: 200, json: async () => [tomato] });
  vi.stubGlobal("fetch", fetch);
  render(
    <MemoryRouter>
      <Catalog />
    </MemoryRouter>,
  );
  expect(screen.getByRole("status")).toHaveTextContent("Carregando");
  expect(
    await screen.findByRole("heading", { name: tomato.name }),
  ).toBeVisible();
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Buscar produtos"), "tomate");
  await user.click(screen.getByRole("button", { name: "Buscar", exact: true }));
  expect(fetch).toHaveBeenLastCalledWith(
    expect.stringContaining("search=tomate"),
    expect.anything(),
  );
});

it("exibe erro e permite tentar novamente", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  render(
    <MemoryRouter>
      <Catalog />
    </MemoryRouter>,
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Não foi possível conectar",
  );
  expect(
    screen.getByRole("button", { name: "Tentar novamente" }),
  ).toBeEnabled();
});

it("explica resultado vazio", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => [] }),
  );
  render(
    <MemoryRouter>
      <Catalog />
    </MemoryRouter>,
  );
  expect(
    await screen.findByText("A feira está esperando a próxima colheita"),
  ).toBeVisible();
});
