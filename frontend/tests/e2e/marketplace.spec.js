import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { marketToday } from "../../src/lib/dates.js";

const password = "E2e-example-password-123";
const unique = () => randomUUID().slice(0, 8);

test.use({
  launchOptions: {
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  },
});

const photo = {
  name: "produto.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAACgAAAAeCAIAAADRv8uKAAAAQUlEQVR4nO3QwQ0AMAyDwNSTZ/S+vQD5wAIn8WbnpNywI8wV0KqEscJRnTBWOKoTxgpHdcJY4ahOGCsc1Qljna3+zgoAvBAxqAYAAAAASUVORK5CYII=",
    "base64",
  ),
};

async function register(page, role) {
  const email = `${role}-${unique()}@example.com`;
  await page.goto("/register");
  await page.getByLabel("Nome completo").fill(`Pessoa ${role}`);
  await page.getByLabel("Quero participar como").selectOption(role);
  await page
    .getByLabel("Cidade", { exact: true })
    .fill("Santa Rita do Sapucaí");
  await page.getByLabel("UF", { exact: true }).selectOption("MG");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.getByRole("button", { name: "Criar minha conta" }).click();
  await expect(page.getByRole("link", { name: "Meu perfil" })).toBeVisible();
  return email;
}

async function addProduct(page, name) {
  await page.goto("/products/new");
  await page.getByLabel("Nome do produto").fill(name);
  await page
    .getByLabel("Descrição", { exact: true })
    .fill("Produto fresco para teste completo da feira.");
  await page.getByLabel("Preço por unidade (R$)").fill("8.50");
  await page.getByLabel("Estoque disponível").fill("10");
  await page.getByLabel("Local de retirada").fill("Sítio de teste, km 2");
  const today = marketToday();
  const expiry = new Date(`${today}T12:00:00Z`);
  expiry.setUTCDate(expiry.getUTCDate() + 7);
  await page.getByLabel("Data de colheita/coleta").fill(today);
  await page
    .getByLabel("Data de validade")
    .fill(expiry.toISOString().slice(0, 10));
  await page.getByLabel("Disponibilizar entrega nesta cidade").check();
  await page.getByRole("button", { name: "Publicar produto" }).click();
  await expect(page).toHaveURL(/\/producer$/);
  const row = page.getByRole("article").filter({ hasText: name });
  await expect(row).toBeVisible();
  const link = await row
    .getByRole("link", { name, exact: true })
    .getAttribute("href");
  return link;
}

test("produtor cadastra, consulta, edita e exclui produto persistido", async ({
  page,
}) => {
  const name = `Tomate ${unique()}`;
  await register(page, "producer");
  await addProduct(page, name);
  await page.reload();
  const row = page.getByRole("article").filter({ hasText: name });
  await expect(row).toBeVisible();
  await row.getByRole("link", { name: "Editar", exact: true }).click();
  await page.getByLabel("Anexar foto do produto").setInputFiles(photo);
  await page.getByLabel("Preço por unidade (R$)").fill("9.50");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(row).toContainText("9,50");
  await page.reload();
  await expect(row).toContainText("9,50");
  const image = row.getByRole("img", { name });
  await expect(image).toBeVisible();
  await expect
    .poll(() => image.evaluate((element) => element.naturalWidth))
    .toBeGreaterThan(0);
  await page.goto("/");
  await page.getByLabel("Buscar produtos").fill(name);
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(page.getByRole("img", { name })).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath("catalogo-com-foto.png"),
    fullPage: true,
  });
  await page.goto("/producer");
  await row.getByRole("button", { name: `Excluir ${name}` }).click();
  await row.getByRole("button", { name: "Confirmar exclusão" }).click();
  await expect(row).toHaveCount(0);
  await page.reload();
  await expect(page.getByText(name, { exact: true })).toHaveCount(0);
});

test("compra, preparo e entrega completos com sessões separadas", async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(120000);
  const contexts = await Promise.all(
    [0, 1, 2].map(() => browser.newContext({ baseURL })),
  );
  const [producer, customer, courier] = await Promise.all(
    contexts.map((context) => context.newPage()),
  );
  try {
    const name = `Cenoura ${unique()}`;
    await register(producer, "producer");
    await producer.goto("/profile");
    await producer.getByLabel("Pix", { exact: true }).check();
    await producer.getByLabel("Dinheiro", { exact: true }).check();
    await producer.getByRole("button", { name: "Salvar perfil" }).click();
    await expect(producer.getByRole("status")).toContainText(
      "Perfil atualizado",
    );
    await producer.reload();
    await expect(producer.getByLabel("Pix", { exact: true })).toBeChecked();
    const productUrl = await addProduct(producer, name);
    await register(customer, "customer");
    await customer.goto(productUrl);
    await expect(customer.getByText("Pix", { exact: true })).toBeVisible();
    await expect(customer.getByText("Dinheiro", { exact: true })).toBeVisible();
    await expect(customer.getByText("Cartão", { exact: true })).toHaveCount(0);
    await customer.getByLabel("Quantidade").fill("2");
    await customer.getByLabel("Receber em casa").check();
    await customer
      .getByLabel("Endereço de entrega")
      .fill("Rua de teste, 123, Centro");
    await customer.getByRole("button", { name: "Confirmar pedido" }).click();
    await expect(customer).toHaveURL(/\/orders$/);
    const customerOrder = customer
      .getByRole("article")
      .filter({ hasText: name });
    await expect(customerOrder).toContainText("17,00");
    await customer.reload();
    await expect(customerOrder).toContainText("Pedido recebido");
    await expect(
      customerOrder.getByRole("button", { name: "Avaliar compra" }),
    ).toHaveCount(0);
    await register(courier, "courier");
    await producer.goto("/orders");
    const producerOrder = producer
      .getByRole("article")
      .filter({ hasText: name });
    await producerOrder
      .getByRole("button", { name: "Confirmar", exact: true })
      .click();
    await expect(producerOrder).toContainText("Confirmado");
    await producerOrder
      .getByRole("button", { name: "Marcar como pronto" })
      .click();
    await expect(producerOrder).toContainText("Pronto");
    await courier.goto("/notifications");
    const deliveryNotice = courier
      .getByRole("article")
      .filter({ hasText: "Nova entrega na sua região" });
    await expect(deliveryNotice).toBeVisible();
    await deliveryNotice.getByRole("link", { name: "Ver detalhes" }).click();
    await courier
      .getByRole("article")
      .filter({ hasText: name })
      .getByRole("button", { name: "Assumir entrega" })
      .click();
    await courier
      .getByRole("button", { name: "Minhas entregas", exact: true })
      .click();
    const courierOrder = courier.getByRole("article").filter({ hasText: name });
    await expect(courierOrder).toContainText("Em entrega");
    await courierOrder
      .getByRole("button", { name: "Concluir entrega" })
      .click();
    await expect(courierOrder).toContainText("Concluído");
    await customer.reload();
    await expect(customerOrder).toContainText("Concluído");
    await customerOrder.getByRole("button", { name: "Avaliar compra" }).click();
    await customerOrder.getByLabel("Nota da compra").selectOption("5");
    await customerOrder
      .getByLabel("Comentário (opcional)")
      .fill("Colheita fresca, compra excelente!");
    await customerOrder
      .getByRole("button", { name: "Publicar avaliação" })
      .click();
    await expect(customerOrder).toContainText("Sua avaliação: 5 de 5 estrelas");
    await customer.reload();
    await expect(
      customerOrder.getByRole("button", { name: "Avaliar compra" }),
    ).toHaveCount(0);
    await customer.goto(productUrl);
    await expect(
      customer.getByText("Você já comprou deste produtor"),
    ).toBeVisible();
    await customer.goto("/");
    await customer.getByLabel("Buscar produtos").fill(name);
    await customer.getByRole("button", { name: "Buscar", exact: true }).click();
    await expect(
      customer.getByText("Você já comprou deste produtor"),
    ).toBeVisible();
    for (const actor of [customer, producer, courier]) {
      await actor.goto("/notifications");
      await expect(
        actor.getByRole("heading", { name: "Pedido concluído" }),
      ).toBeVisible();
      await actor
        .getByRole("button", { name: "Marcar todas como lidas" })
        .click();
      await expect(actor.getByText("0 não lidas")).toBeVisible();
      await actor.reload();
      await expect(actor.getByText("0 não lidas")).toBeVisible();
    }
    await customer.setViewportSize({ width: 390, height: 844 });
    await customer.screenshot({
      path: test.info().outputPath("central-notificacoes-mobile.png"),
      fullPage: true,
    });
    expect(
      await customer.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await courier.goto(productUrl);
    await expect(
      courier.getByText("Colheita fresca, compra excelente!"),
    ).toBeVisible();
    await expect(courier.getByText("5,0 de 5 · 1 avaliação")).toBeVisible();
    await expect(
      courier.getByText("Você já comprou deste produtor"),
    ).toHaveCount(0);
    await courier.screenshot({
      path: test.info().outputPath("produto-com-avaliacao.png"),
      fullPage: true,
    });
    await producer.goto("/producer");
    await expect(
      producer.getByRole("article").filter({ hasText: name }),
    ).toContainText("Estoque: 8");
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});

test("foto de perfil capturada pela câmera persiste e pode ser removida", async ({
  page,
}) => {
  await page.context().grantPermissions(["camera"]);
  await register(page, "customer");
  await page.goto("/profile");
  const cameraStatus = await page.evaluate(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
      for (const track of stream.getTracks()) track.stop();
      return "ready";
    } catch (error) {
      return `${error.name}: ${error.message}`;
    }
  });
  expect(cameraStatus).toBe("ready");
  await page.getByRole("button", { name: "Tirar foto" }).click();
  const video = page.getByLabel("Prévia da câmera");
  await expect(video).toBeVisible();
  await expect
    .poll(() => video.evaluate((element) => element.videoWidth))
    .toBeGreaterThan(0);
  await page
    .getByRole("button", { name: "Capturar foto", exact: true })
    .click();
  await expect(video).toHaveCount(0);
  await expect(
    page.getByRole("img", { name: "Prévia: Foto de perfil" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Salvar perfil" }).click();
  await expect(page.getByRole("status")).toContainText("Perfil atualizado");
  await page.reload();
  const avatar = page
    .getByRole("img", { name: "Foto de Pessoa customer" })
    .first();
  await expect(avatar).toBeVisible();
  await expect
    .poll(() => avatar.evaluate((element) => element.naturalWidth))
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Remover foto" }).click();
  await page.getByRole("button", { name: "Salvar perfil" }).click();
  await expect(page.getByRole("status")).toContainText("Perfil atualizado");
  await page.reload();
  await expect(
    page.getByRole("img", { name: "Foto de Pessoa customer" }),
  ).toHaveCount(0);
});

test("catálogo funciona em celular sem rolagem horizontal", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Da terra à sua mesa. Simples assim." }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Navegação móvel" }),
  ).toBeVisible();
  const sizes = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  expect(sizes.scroll).toBeLessThanOrEqual(sizes.width);
});
test("produto vencido sai da feira e avisa o produtor sem apagar o anúncio", async ({
  browser,
  baseURL,
}) => {
  const producerContext = await browser.newContext({ baseURL });
  const customerContext = await browser.newContext({ baseURL });
  const producer = await producerContext.newPage();
  const customer = await customerContext.newPage();
  try {
    const name = `Alface ${unique()}`;
    await register(producer, "producer");
    const productUrl = await addProduct(producer, name);
    await producer.goto(`${productUrl}/edit`);
    await producer.getByLabel("Data de colheita/coleta").fill("2020-01-01");
    await producer.getByLabel("Data de validade").fill("2020-01-02");
    await producer.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(producer).toHaveURL(/\/producer$/);
    await expect(producer.getByText(/Vencido — fora da feira/)).toBeVisible();
    await producer
      .getByRole("link", { name: "Notificações", exact: true })
      .click();
    const alert = producer.getByRole("article").filter({
      has: producer.getByRole("heading", {
        name: /^Produto vencido/,
      }),
    });
    await expect(alert).toContainText(name);
    await expect(alert).toContainText("02/01/2020");
    await producer.reload();
    await expect(alert).toHaveCount(1);
    await alert.getByRole("link", { name: "Ver detalhes" }).click();
    await expect(producer.getByLabel("Data de validade")).toHaveValue(
      "2020-01-02",
    );
    await customer.goto("/");
    await customer.getByLabel("Buscar produtos").fill(name);
    await customer.getByRole("button", { name: "Buscar", exact: true }).click();
    await expect(
      customer.getByRole("article").filter({ hasText: name }),
    ).toHaveCount(0);
    await customer.goto(productUrl);
    await expect(customer.getByRole("alert")).toContainText(
      "Produto não encontrado",
    );
    await producer.screenshot({
      path: test.info().outputPath("produto-vencido-editavel.png"),
      fullPage: true,
    });
  } finally {
    await producerContext.close();
    await customerContext.close();
  }
});
