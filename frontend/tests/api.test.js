import { expect, it, vi } from "vitest";
import { request } from "../src/services/api";

it("envia credenciais e cabeçalho anti-CSRF", async () => {
  const fetch = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ id: 1 }),
  });
  vi.stubGlobal("fetch", fetch);
  await request("/orders", { method: "POST", body: { quantity: 2 } });
  expect(fetch).toHaveBeenCalledWith(
    expect.stringContaining("/api/orders"),
    expect.objectContaining({
      credentials: "include",
      headers: expect.objectContaining({ "X-Requested-With": "FeiraDaTerra" }),
      body: '{"quantity":2}',
    }),
  );
});

it("apresenta erro de negócio e falha de conexão", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({ detail: "Estoque insuficiente" }),
    }),
  );
  await expect(request("/orders")).rejects.toThrow("Estoque insuficiente");
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("failed")));
  await expect(request("/products")).rejects.toThrow(
    "Não foi possível conectar",
  );
});
