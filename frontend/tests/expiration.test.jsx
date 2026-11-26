import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { productAvailability } from "../src/lib/dates";
import { Purchase } from "../src/pages/ProductDetail";

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({ user: { id: 1, role: "customer" } }),
}));

it("validade inclui o dia indicado e bloqueia o botão após vencer", () => {
  const product = {
    id: 1,
    name: "Tomate",
    category: "vegetables",
    price: "5",
    stock: 5,
    availability: "available",
    harvested_on: "2020-01-01",
    expires_on: "2020-01-02",
  };
  expect(productAvailability(product, "2020-01-02")).toBe("available");
  expect(productAvailability(product, "2020-01-03")).toBe("expired");
  render(
    <MemoryRouter>
      <Purchase product={product} />
    </MemoryRouter>,
  );
  expect(
    screen.getByRole("button", { name: "Produto indisponível" }),
  ).toBeDisabled();
  expect(screen.getByText(/Colheita\/coleta: 01\/01\/2020/)).toBeVisible();
  expect(screen.queryByText(/Não há cobrança online/)).not.toBeInTheDocument();
});
