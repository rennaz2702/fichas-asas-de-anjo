import { expect, test } from "@playwright/test";

test.describe("Fichas Asas de Anjo E2E", () => {
  test("fluxo completo: cadastro, wizard, editar ficha, mestre, mapa vetorial e temas", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem("asas_de_anjo_cloud_config_v1", JSON.stringify({ mode: "local" }));
    });
    await page.goto("/");

    // 1. Primeiro acesso: abre na aba Criar Conta
    await expect(page.getByRole("heading", { name: /Registro de Aventureiro/i })).toBeVisible();
    await page.getByPlaceholder("ex: kaelen_silfiano").fill("e2e_kaelen");
    await page.getByPlaceholder(/Mínimo/i).fill("123456");
    await page.getByPlaceholder("Repita sua senha").fill("123456");
    await page.getByRole("button", { name: /Registrar e Acessar/i }).click();

    await expect(page.getByRole("heading", { name: /Bem-vindo, e2e_kaelen/i })).toBeVisible();

    // 2. Criar Nova Ficha pelo Wizard
    await page.getByRole("button", { name: /Criar Primeira Ficha/i }).click();
    await page.getByPlaceholder(/Kaelen Aurivell/i).fill("Kaelen E2E");
    await page.getByRole("button", { name: /Próximo Passo/i }).click();

    // Passo 2: Elfo
    await page.getByRole("button", { name: /Elfo/i }).first().click();
    await page.getByRole("button", { name: /Próximo Passo/i }).click();

    // Passo 3: Matriz
    await page
      .getByRole("button", { name: /Aventureiro/i })
      .first()
      .click();
    await page.getByRole("button", { name: /Próximo Passo/i }).click();

    // Passo 4: Feiticeiros -> Mago -> Destrutivo
    await page
      .getByRole("button", { name: /Feiticeiros/i })
      .first()
      .click();
    await page.getByRole("button", { name: /Próximo Passo/i }).click();

    // Passo 5: Distribuir 3 pontos livres e concluir
    const plusInt = page.getByRole("button", { name: "Aumentar INT" });
    await plusInt.click();
    await plusInt.click();
    await page.getByRole("button", { name: "Aumentar MAG" }).click();
    await page.getByRole("button", { name: /Concluir e Abrir Ficha/i }).click();

    await expect(page.getByRole("heading", { name: "Kaelen E2E" })).toBeVisible();

    // 3. Modo Editar
    await page.getByRole("button", { name: "Editar" }).click();
    await expect(page.getByText(/Modo de Edição Ativo/i)).toBeVisible();
    await page.getByRole("button", { name: /Concluir Edição/i }).click();

    // 4. Mestre da Sessão
    await page.getByRole("button", { name: /Mestre da Sessão/i }).click();
    await page.getByRole("button", { name: /^Nova$/i }).click();
    await page.getByPlaceholder(/Nome da campanha/i).fill("Mesa E2E Hereforge");
    await page.getByRole("button", { name: /Criar Sessão/i }).click();
    await expect(page.getByRole("heading", { name: "Mesa E2E Hereforge" })).toBeVisible();

    // 5. Mapa Vetorial de Evermere
    await page.getByRole("button", { name: /Mapa de Evermere/i }).click();
    await expect(page.getByRole("heading", { name: /Mapa-Múndi Vetorial/i })).toBeVisible();
    await page.getByRole("button", { name: /Hereforge \(Terranovus\)/i }).click();
    await expect(page.getByText(/Códice de Evermere/i)).toBeVisible();

    // 6. Alternar para Pergaminho Desgastado
    await page.getByRole("button", { name: /Pergaminho/i }).click();
    await expect(page.getByRole("button", { name: /Dark Fantasy/i })).toBeVisible();
  });
});
