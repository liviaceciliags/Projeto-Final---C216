import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it } from "vitest";
import { ProductCard } from "../src/pages/Catalog";

it("mostra compra anterior apenas para o cliente autenticado", () => {
  const product = {
    id: 1,
    name: "Tomate",
    category: "vegetables",
    price: "5",
    purchased_from_producer: true,
  };
  const { rerender } = render(
    <MemoryRouter>
      <ProductCard product={product} showPurchaseHistory />
    </MemoryRouter>,
  );
  expect(screen.getByText("Você já comprou deste produtor")).toBeVisible();
  rerender(
    <MemoryRouter>
      <ProductCard product={product} />
    </MemoryRouter>,
  );
  expect(
    screen.queryByText("Você já comprou deste produtor"),
  ).not.toBeInTheDocument();
});
