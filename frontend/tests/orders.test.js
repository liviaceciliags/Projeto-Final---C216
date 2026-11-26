import { expect, it } from "vitest";
import { orderActions } from "../src/lib/format";

it("cliente não cancela pedido pronto e produtor só conclui retirada", () => {
  expect(orderActions({ status: "ready" }, { role: "customer" })).toEqual([]);
  expect(
    orderActions(
      { status: "ready", fulfillment: "delivery" },
      { role: "producer" },
    ),
  ).toEqual([]);
  expect(
    orderActions(
      { status: "ready", fulfillment: "pickup" },
      { role: "producer" },
    ),
  ).toEqual([["complete", "Confirmar retirada"]]);
});
