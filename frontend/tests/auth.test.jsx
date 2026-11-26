import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { AuthProvider } from "../src/context/AuthContext";
import { Auth } from "../src/pages/Auth";

it("login malsucedido mantém os campos e apresenta mensagem", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ detail: "E-mail ou senha inválidos." }),
    }),
  );
  render(
    <MemoryRouter>
      <AuthProvider>
        <Auth />
      </AuthProvider>
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("E-mail"), "cliente@example.com");
  await user.type(screen.getByLabelText("Senha"), "senha-invalida");
  await user.click(screen.getByRole("button", { name: "Entrar na feira" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "E-mail ou senha inválidos.",
  );
  expect(screen.getByLabelText("E-mail")).toHaveValue("cliente@example.com");
});

it("cadastro oferece três perfis públicos e exige senha longa", () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue({ ok: false, status: 401, json: async () => ({}) }),
  );
  render(
    <MemoryRouter>
      <AuthProvider>
        <Auth register />
      </AuthProvider>
    </MemoryRouter>,
  );
  expect(
    screen
      .getAllByRole("option")
      .filter((option) =>
        ["customer", "producer", "courier"].includes(option.value),
      ),
  ).toHaveLength(3);
  expect(
    screen.queryByRole("option", { name: /Administrador/ }),
  ).not.toBeInTheDocument();
  expect(screen.getByLabelText("Senha")).toHaveAttribute("minlength", "12");
});
