import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { Notifications } from "../src/pages/Notifications";
import { request } from "../src/services/api";

vi.mock("../src/services/api", () => ({ request: vi.fn() }));
afterEach(() => vi.clearAllMocks());

const item = {
  id: 8,
  title: "Pedido pronto",
  message: "Sua compra está pronta.",
  href: "/orders",
  is_read: false,
  created_at: "2026-11-25T12:00:00Z",
};

it("marca uma notificação como lida e atualiza a contagem", async () => {
  request.mockImplementation(async (_path, options) =>
    options?.method
      ? undefined
      : {
          items: [
            {
              ...item,
              is_read: request.mock.calls.some(
                (call) => call[1]?.method === "PATCH",
              ),
            },
          ],
          unread_count: request.mock.calls.some(
            (call) => call[1]?.method === "PATCH",
          )
            ? 0
            : 1,
        },
  );
  render(
    <MemoryRouter>
      <Notifications />
    </MemoryRouter>,
  );
  expect(await screen.findByText("Pedido pronto")).toBeVisible();
  expect(screen.getByRole("link", { name: "Ver detalhes" })).toHaveAttribute(
    "href",
    "/orders",
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Marcar como lida", exact: true }),
  );
  await waitFor(() =>
    expect(request).toHaveBeenCalledWith("/notifications/8/read", {
      method: "PATCH",
    }),
  );
  expect(await screen.findByText("0 não lidas")).toBeVisible();
  expect(screen.queryByText("Não lida")).not.toBeInTheDocument();
});

it("preserva notificações quando não consegue marcar todas como lidas", async () => {
  request.mockImplementation(async (_path, options) => {
    if (options?.method) throw new Error("Conexão interrompida");
    return { items: [item], unread_count: 1 };
  });
  render(
    <MemoryRouter>
      <Notifications />
    </MemoryRouter>,
  );
  await screen.findByText("Pedido pronto");
  fireEvent.click(
    screen.getByRole("button", { name: "Marcar todas como lidas" }),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Conexão interrompida",
  );
  expect(screen.getByText("1 não lidas")).toBeVisible();
});
