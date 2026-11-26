import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { StateField } from "../src/components/UI";

it("associa o rótulo UF sem incorporar os textos das opções", async () => {
  render(<StateField defaultValue="MG" />);
  const field = screen.getByLabelText("UF", { exact: true });
  expect(field).toHaveAccessibleName("UF");
  await userEvent.setup().selectOptions(field, "SP");
  expect(field).toHaveValue("SP");
});
