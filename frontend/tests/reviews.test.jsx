import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import {
  ProductReviews,
  RatingSummary,
  ReviewForm,
} from "../src/components/Reviews";

it("cliente publica nota e comentário para a própria compra", async () => {
  const fetch = vi.fn().mockResolvedValue({
    ok: true,
    status: 201,
    json: async () => ({ rating: 4 }),
  });
  vi.stubGlobal("fetch", fetch);
  const onSaved = vi.fn();
  render(<ReviewForm order={{ id: 7 }} onSaved={onSaved} />);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Avaliar compra" }));
  await user.selectOptions(screen.getByLabelText("Nota da compra"), "4");
  await user.type(
    screen.getByLabelText("Comentário (opcional)"),
    "Muito fresquinho!",
  );
  await user.click(screen.getByRole("button", { name: "Publicar avaliação" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  expect(fetch.mock.calls[0][0]).toContain("/orders/7/review");
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
    rating: 4,
    comment: "Muito fresquinho!",
  });
});

it("avaliação publicada substitui formulário e resumo não inventa notas", () => {
  render(
    <>
      <ReviewForm
        order={{ id: 1, review: { rating: 3, comment: "Bom produto" } }}
      />
      <RatingSummary />
    </>,
  );
  expect(screen.getByText("Sua avaliação: 3 de 5 estrelas")).toBeVisible();
  expect(screen.getByText("Bom produto")).toBeVisible();
  expect(
    screen.queryByRole("button", { name: "Avaliar compra" }),
  ).not.toBeInTheDocument();
  expect(screen.getByText("Ainda sem avaliações")).toBeVisible();
});

it("visitantes veem comentários como texto e nota da compra verificada", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [
        {
          id: 1,
          rating: 5,
          comment: '<script>alert("x")</script>',
          reviewer_name: "Maria",
          created_at: "2026-11-24T12:00:00Z",
        },
      ],
    }),
  );
  render(<ProductReviews productId={1} />);
  expect(await screen.findByText('<script>alert("x")</script>')).toBeVisible();
  expect(screen.getByText("5 de 5 estrelas")).toBeVisible();
  expect(document.querySelector(".review-list script")).toBeNull();
});
