import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { PhotoPicker } from "../src/components/PhotoPicker";
import { ProductPhoto } from "../src/components/ProductPhoto";
import { ProductCard } from "../src/pages/Catalog";
import { request } from "../src/services/api";

it("envia foto binária com sessão e proteção CSRF", async () => {
  const fetch = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ photo_url: "/api/products/1/photo" }),
  });
  vi.stubGlobal("fetch", fetch);
  const photo = new File(["picture"], "tomate.jpg", { type: "image/jpeg" });
  await request("/products/1/photo", { method: "POST", photo });
  expect(fetch.mock.calls[0][1]).toMatchObject({
    body: photo,
    credentials: "include",
    headers: {
      "X-Requested-With": "FeiraDaTerra",
      "Content-Type": "application/octet-stream",
    },
  });
});

it("foto do produto vira capa e preserva fallback se indisponível", () => {
  const product = {
    id: 1,
    name: "Tomate",
    category: "vegetables",
    photo_url: "/api/products/1/photo",
    price: "5",
    stock: 2,
  };
  const { unmount } = render(
    <MemoryRouter>
      <ProductCard product={product} />
    </MemoryRouter>,
  );
  expect(screen.getByRole("img", { name: "Tomate" })).toHaveAttribute(
    "src",
    "http://localhost:8000/api/products/1/photo",
  );
  unmount();
  render(<ProductPhoto product={product} />);
  fireEvent.error(screen.getByRole("img", { name: "Tomate" }));
  expect(screen.queryByRole("img", { name: "Tomate" })).not.toBeInTheDocument();
});

it("permite anexar e rejeita arquivo excessivo sem trocar a foto", async () => {
  const onChange = vi.fn();
  render(<PhotoPicker label="Foto do produto" onChange={onChange} />);
  const input = screen.getByLabelText("Anexar foto do produto");
  const photo = new File(["picture"], "foto.png", { type: "image/png" });
  await userEvent.upload(input, photo);
  expect(onChange).toHaveBeenCalledWith(photo);
  const large = new File([new Uint8Array(8 * 1024 * 1024 + 1)], "grande.jpg", {
    type: "image/jpeg",
  });
  await userEvent.upload(input, large);
  expect(await screen.findByRole("alert")).toHaveTextContent("8 MB");
  expect(onChange).toHaveBeenCalledTimes(1);
});

it("explica câmera negada e encerra câmera ao sair", async () => {
  const getUserMedia = vi
    .fn()
    .mockRejectedValueOnce(new Error("Permission denied"));
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia },
  });
  const { unmount } = render(
    <PhotoPicker label="Foto do produto" onChange={vi.fn()} />,
  );
  await userEvent.click(screen.getByRole("button", { name: "Tirar foto" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("permissão");
  const stop = vi.fn();
  getUserMedia.mockResolvedValue({ getTracks: () => [{ stop }] });
  await userEvent.click(screen.getByRole("button", { name: "Tirar foto" }));
  await waitFor(() =>
    expect(screen.getByLabelText("Prévia da câmera")).toBeVisible(),
  );
  unmount();
  expect(stop).toHaveBeenCalled();
});
