import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PaymentMethods } from "../src/components/PaymentMethods";

it("exibe somente os meios aceitos e orienta quando não informados", () => {
  const { rerender } = render(<PaymentMethods methods={["pix", "cash"]} />);
  expect(screen.getByText("Pix")).toBeVisible();
  expect(screen.getByText("Dinheiro")).toBeVisible();
  expect(screen.queryByText("Cartão")).not.toBeInTheDocument();
  rerender(<PaymentMethods />);
  expect(screen.getByText(/ainda não informou/)).toBeVisible();
});
