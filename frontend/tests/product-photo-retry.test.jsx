import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { ProductForm } from "../src/pages/ProductForm";
import { request } from "../src/services/api";

vi.mock("../src/services/api", () => ({ request: vi.fn() }));
vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({
    user: { city: "Santa Rita", state: "MG", role: "producer" },
  }),
}));
vi.mock("../src/components/PhotoPicker", () => ({
  PhotoPicker: ({ onChange }) => (
    <button
      type="button"
      onClick={() =>
        onChange(new File(["photo"], "foto.jpg", { type: "image/jpeg" }))
      }
    >
      Selecionar foto de teste
    </button>
  ),
}));

it("falha no upload permite tentar novamente sem duplicar o anúncio", async () => {
  request
    .mockResolvedValueOnce({ id: 7 })
    .mockRejectedValueOnce(new Error("Conexão interrompida"))
    .mockResolvedValueOnce({ id: 7 })
    .mockResolvedValueOnce({ id: 7 });
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<ProductForm />} />
        <Route path="/producer" element={<h1>Produtos salvos</h1>} />
      </Routes>
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  await user.click(
    screen.getByRole("button", { name: "Selecionar foto de teste" }),
  );
  await user.type(screen.getByLabelText("Nome do produto"), "Tomate");
  await user.type(screen.getByLabelText("Descrição"), "Tomate colhido hoje");
  await user.type(screen.getByLabelText("Preço por unidade (R$)"), "5");
  await user.type(screen.getByLabelText("Estoque disponível"), "10");
  await user.type(screen.getByLabelText("Local de retirada"), "Sitio da feira");
  await user.type(
    screen.getByLabelText("Data de colheita/coleta"),
    "2020-01-01",
  );
  await user.type(screen.getByLabelText("Data de validade"), "2099-01-01");
  await user.click(screen.getByRole("button", { name: "Publicar produto" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "dados do produto foram salvos, mas a foto não",
  );
  await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
  expect(await screen.findByText("Produtos salvos")).toBeVisible();
  await waitFor(() => expect(request).toHaveBeenCalledTimes(4));
  expect(request.mock.calls[0]).toEqual([
    "/products",
    expect.objectContaining({ method: "POST" }),
  ]);
  expect(request.mock.calls[2]).toEqual([
    "/products/7",
    expect.objectContaining({ method: "PATCH" }),
  ]);
});
