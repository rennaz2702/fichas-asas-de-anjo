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

    // Passo 5: Bloqueia avanço antes de distribuir os 3 pontos livres
    const finishBtn = page.getByRole("button", { name: /Concluir e Abrir Ficha/i });
    await expect(finishBtn).toBeDisabled();
    const plusInt = page.getByRole("button", { name: "Aumentar INT" });
    await plusInt.click();
    await plusInt.click();
    await page.getByRole("button", { name: "Aumentar MAG" }).click();
    await expect(finishBtn).toBeEnabled();
    await finishBtn.click();

    await expect(page.getByRole("heading", { name: "Kaelen E2E" })).toBeVisible();

    // 3. Modo Editar, Elemento Nível 50 (Eco Inerte -> MN = 1) e Sub-abas da Ficha
    await page.getByRole("button", { name: "Editar" }).click();
    await expect(page.getByText(/Modo de Edição(?: Estrutural)? Ativo/i)).toBeVisible();
    await expect(page.getByLabel("Elemento")).toHaveCount(0);
    const levelInput = page
      .locator("div")
      .filter({ hasText: /^Nível \(1–100\)/ })
      .locator("input");
    await levelInput.fill("50");
    await levelInput.press("Enter");
    await expect(page.getByLabel("Elemento")).toBeVisible();
    await page.getByLabel("Elemento").selectOption("ruptura");
    await page.getByLabel("Ranque de Proteção (RP)").fill("15");
    await page.getByRole("button", { name: /Concluir Edição/i }).click();
    await expect(page.getByTestId("rp-hud-display")).toHaveText("15");
    await expect(page.getByText("Eco Inerte (Ruptura Absoluta)")).toBeVisible();
    await expect(page.getByTestId("sheet-identity-banner")).toHaveAttribute(
      "data-element",
      "ruptura",
    );
    await expect(
      page.getByTestId("sheet-identity-banner").locator(".element-banner-layer"),
    ).toBeVisible();
    await expect(page.getByTestId("elemental-banner-pixel-art")).toBeVisible();
    await expect(page.getByTestId("elemental-banner-pixel-art")).toHaveAttribute(
      "data-element-visual",
      "ruptura",
    );
    await expect(
      page
        .getByTestId("elemental-banner-pixel-art")
        .evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0),
    ).resolves.toBe(true);
    await expect(
      page.getByTestId("sheet-identity-banner").locator(".elem-banner-scrim"),
    ).toBeVisible();
    await expect(page.getByTestId("elemental-banner-svg")).toBeVisible();
    await expect(page.getByTestId("elemental-banner-svg")).toHaveAttribute(
      "data-element-visual",
      "ruptura",
    );
    await expect(page.getByLabel("MN Atual")).toHaveValue("1");
    await expect(page.getByTestId("mn-max-display")).toHaveText(/^1\*?$/);
    await page.getByTestId("bard-technique-btn").click();
    await expect(page.getByTestId("bard-technique-modal")).toBeVisible();
    await page.getByRole("button", { name: /\+2d base de Dano/i }).click();
    await expect(page.getByTestId("bard-technique-btn")).toContainText("+2d Dano");
    await page.getByTestId("bard-technique-btn").click();
    await expect(page.getByTestId("bard-technique-btn")).toHaveText("Técnica de Bardo");
    await page.getByLabel("Rolar FOR", { exact: true }).click();
    await expect(page.getByTestId("dice-roll-panel")).toBeVisible();
    await expect(page.getByTestId("sanctuary-3d-tray")).toBeVisible();
    await expect(page.getByTestId("dice-roll-panel").getByText(/Atributo: FOR/i)).toBeVisible();
    await page
      .getByTestId("dice-roll-panel")
      .getByRole("button", { name: "Fechar", exact: true })
      .click();
    await expect(page.getByTestId("dice-roll-panel")).toHaveCount(0);
    await page.getByRole("button", { name: /Combate/i }).click();
    await expect(page.getByText(/Armas/i).first()).toBeVisible();
    await page.getByRole("button", { name: /Adicionar Arma/i }).click();
    await page
      .locator("div")
      .filter({ hasText: /^Punhal/ })
      .getByRole("button")
      .first()
      .click();
    await page.getByRole("button", { name: "Fechar" }).click();
    await page.getByLabel("Rolar ataque Punhal").click();
    await expect(
      page.getByTestId("dice-roll-panel").getByRole("button", { name: /Dano Normal/i }),
    ).toBeVisible();
    await expect(
      page.getByTestId("dice-roll-panel").getByRole("button", { name: /Dano Crítico/i }),
    ).toBeVisible();
    await page
      .getByTestId("dice-roll-panel")
      .getByRole("button", { name: "Fechar", exact: true })
      .click();
    await expect(page.getByTestId("dice-roll-panel")).toHaveCount(0);
    await page.getByRole("button", { name: /Adicionar Feitiço/i }).click();
    await page
      .locator(".rpg-card-elevated")
      .filter({ hasText: "Faísca Incandescente" })
      .getByRole("button")
      .click();
    await page.getByRole("button", { name: "Fechar" }).click();
    await page.getByLabel("Rolar dano de Faísca Incandescente").click();
    await expect(page.getByTestId("dice-roll-panel")).toBeVisible();
    await expect(
      page.getByTestId("dice-roll-panel").getByText(/Faísca Incandescente/i),
    ).toBeVisible();
    await page
      .getByTestId("dice-roll-panel")
      .getByRole("button", { name: "Fechar", exact: true })
      .click();
    await expect(page.getByTestId("dice-roll-panel")).toHaveCount(0);
    // Testar botão de gasto de MN no feitiço com MN insuficiente (1 MN < custo de Faísca Incandescente)
    await page.getByLabel(/Gastar \d+ MN de Faísca Incandescente/i).click();
    await expect(page.getByTestId("insufficient-mana-modal")).toBeVisible();
    await expect(
      page.getByTestId("insufficient-mana-modal").getByText(/Não é possível fazer a ação/i),
    ).toBeVisible();
    await page
      .getByTestId("insufficient-mana-modal")
      .getByRole("button", { name: "Entendi" })
      .click();
    await expect(page.getByTestId("insufficient-mana-modal")).toHaveCount(0);

    // Adicionar Grimório e testar vínculo com feitiço (Normal e Crítico 3x)
    await page.getByRole("button", { name: /Adicionar Arma/i }).click();
    await page
      .locator("div")
      .filter({ hasText: /^Grimório/ })
      .getByRole("button")
      .first()
      .click();
    await page.getByRole("button", { name: "Fechar" }).click();
    await expect(page.getByLabel("Feitiço vinculado a Grimório")).toBeVisible();
    await page.getByLabel("Rolar ataque Grimório").click();
    await expect(page.getByTestId("catalyst-spell-roll-box")).toBeVisible({ timeout: 6000 });
    await page
      .getByTestId("catalyst-spell-roll-box")
      .getByRole("button", { name: /Dano Crítico \(3x\)/i })
      .click();
    await expect(page.getByTestId("dice-roll-panel").getByText(/9d4 \+ 2/i)).toBeVisible({
      timeout: 6000,
    });
    await page
      .getByTestId("dice-roll-panel")
      .getByRole("button", { name: "Fechar", exact: true })
      .click();
    await expect(page.getByTestId("dice-roll-panel")).toHaveCount(0);
    await page.getByRole("button", { name: /Adicionar Habilidade/i }).click();
    await expect(page.getByText(/Explosão Arcana/i).first()).toBeVisible();
    await expect(page.getByText(/Ativa • 8 MN/i).first()).toBeVisible();
    await expect(page.getByText(/Postura Defensiva/i)).toHaveCount(0);
    await expect(page.getByText(/Mapa Mental/i)).toHaveCount(0);
    await page.getByRole("button", { name: "Fechar" }).click();
    await page.getByTitle("Editar habilidade").first().click();
    await page.getByLabel("Descrição").fill("Passiva editada via E2E");
    await page.getByRole("button", { name: "Salvar" }).last().click();
    await expect(page.getByText("Passiva editada via E2E")).toBeVisible();
    await page.getByRole("button", { name: /Inventário/i }).click();
    await expect(page.getByText(/Moedas/i).first()).toBeVisible();
    await page.getByRole("button", { name: /Adicionar Item/i }).click();
    await expect(page.getByText(/Poção de Cura/i).first()).toBeVisible();
    await expect(page.getByText(/Manto da Maré/i).first()).toBeVisible();
    await expect(page.getByText(/Armadura de Escamas de Dragão/i)).toHaveCount(0);
    await page.getByRole("button", { name: "Fechar" }).click();
    await page.getByRole("button", { name: /Armaduras & Escudos/i }).click();
    await expect(page.getByText(/Armadura de Escamas de Dragão/i).first()).toBeVisible();
    await expect(page.getByText(/Escudo Espinhoso/i).first()).toBeVisible();
    await expect(page.getByText(/Poção de Cura/i)).toHaveCount(0);
    await page.getByRole("button", { name: "Fechar" }).click();
    await page.getByRole("button", { name: /Selecionar Flechas/i }).click();
    await expect(page.getByText(/Flecha Élfica \(10\)/i).first()).toBeVisible();
    await page
      .locator(".rpg-card-elevated")
      .filter({ hasText: "Flecha Élfica (10)" })
      .getByRole("button")
      .click();
    await page.getByRole("button", { name: "Fechar" }).click();
    await expect(page.getByText(/Restantes: 10 \/ 10/i)).toBeVisible();
    await page.getByLabel(/Usar 1 flecha de Flecha Élfica/i).click();
    await expect(page.getByText(/Restantes: 9 \/ 10/i)).toBeVisible();

    // 4. Mestre da Sessão + Código ANJO-
    await page.getByRole("button", { name: /Mestre da Sessão/i }).click();
    await page.getByRole("button", { name: /^Nova$/i }).click();
    await page.getByPlaceholder(/Nome da campanha/i).fill("Mesa E2E Hereforge");
    await page.getByRole("button", { name: /Criar Sessão/i }).click();
    await expect(page.getByRole("heading", { name: "Mesa E2E Hereforge" })).toBeVisible();
    await expect(page.getByText(/Código: ANJO-/i)).toBeVisible();
    await expect(page.getByText(/Vincular Ficha da Minha Conta \(0\/5\)/i)).toBeVisible();
    await page.getByRole("button", { name: /Vincular Minha Ficha/i }).click();
    await expect(page.getByText(/Aventureiros Vinculados \(1\)/i)).toBeVisible();
    await expect(page.getByTestId("gm-rolls-sidebar")).toBeVisible();

    // Testar Sanctuary Dice Shadow DOM modal (2d20+3, sincronização no painel lateral e fechamento com ESC)
    await page.locator("#sanctuary-dice-trigger").click();
    const sdOpen = await page.evaluate(() => {
      const el = document.querySelector("sanctuary-dice");
      const backdrop = el?.shadowRoot?.querySelector<HTMLElement>(".backdrop");
      return Boolean(backdrop && getComputedStyle(backdrop).display !== "none");
    });
    expect(sdOpen).toBe(true);
    await page.evaluate(() => {
      const el = document.querySelector("sanctuary-dice");
      const input = el?.shadowRoot?.querySelector<HTMLInputElement>("#sd-formula");
      const rollBtn = el?.shadowRoot?.querySelector<HTMLButtonElement>(".roll-btn");
      if (input && rollBtn) {
        input.value = "2d20+3";
        rollBtn.click();
      }
    });
    await expect(
      page
        .getByTestId("gm-rolls-sidebar")
        .getByText(/Kaelen E2E/i)
        .first(),
    ).toBeVisible();
    await expect(
      page
        .getByTestId("gm-rolls-sidebar")
        .getByText(/2d20\+3/i)
        .first(),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    const sdClosed = await page.evaluate(() => {
      const el = document.querySelector("sanctuary-dice");
      const backdrop = el?.shadowRoot?.querySelector<HTMLElement>(".backdrop");
      return !backdrop || getComputedStyle(backdrop).display === "none";
    });
    expect(sdClosed).toBe(true);
    await page.getByRole("button", { name: /Bestiário & NPCs/i }).click();
    await page.getByLabel("Criatura do Bestiário").selectOption("nereth");
    await page.getByRole("button", { name: /Salvar na Lista do Mestre/i }).click();
    await expect(page.getByRole("heading", { name: "Nereth" })).toBeVisible();
    await expect(
      page.locator("article").filter({ hasText: "Nereth" }).getByText("EP 60"),
    ).toBeVisible();
    await page.getByLabel("Remover Nereth").click();
    await expect(page.getByTestId("confirm-delete-modal")).toBeVisible();
    await page.getByTestId("confirm-delete-modal").getByRole("button", { name: "Excluir" }).click();
    await expect(page.getByRole("heading", { name: "Nereth" })).toHaveCount(0);

    // 5. Mapa de Evermere + Imagem nítida + Busca + Zoom
    await page.getByRole("button", { name: /Mapa de Evermere/i }).click();
    await expect(page.getByRole("heading", { name: /Mapa de Evermere/i })).toBeVisible();
    const mapImg = page.getByAltText("Mapa de Evermere");
    await expect(mapImg).toBeVisible();
    const imgLoaded = await mapImg.evaluate(
      (img: HTMLImageElement) =>
        img.complete && img.naturalWidth > 0 && img.src.includes("evermere-map.jpg"),
    );
    expect(imgLoaded).toBe(true);
    await page.getByPlaceholder(/Buscar cidade ou província/i).fill("Hereforge");
    await page.getByTitle("Aumentar zoom").click();
    await page
      .getByRole("button", { name: /Hereforge \(Terranovus\)/i })
      .first()
      .click();
    await expect(page.getByText(/Códice de Evermere/i)).toBeVisible();

    // 6. Alternar entre Pergaminho Envelhecido e Dark Fantasy
    await page.getByRole("button", { name: /Pergaminho/i }).click();
    await expect(page.getByRole("button", { name: /Dark Fantasy/i })).toBeVisible();
    await page.getByRole("button", { name: /Dark Fantasy/i }).click();
    await expect(page.getByRole("button", { name: /Pergaminho/i })).toBeVisible();

    // 7. Voltar à Página Inicial e validar card único da sessão com lista por extenso
    await page.getByRole("button", { name: /Página Inicial/i }).click();
    await expect(page.getByText(/Sessões em que Participo \(1\)/i)).toBeVisible();
    await expect(
      page.locator("p").filter({ hasText: /Fichas vinculadas:.*Kaelen E2E/i }),
    ).toBeVisible();

    // 8. Validar página standalone fora do sistema (Sanctuary Dice 3D Demo)
    await page.goto("/sanctuary-dice-demo.html");
    await expect(page.getByRole("heading", { name: /Sanctuary Dice 3D/i })).toBeVisible();
    await expect(page.getByTestId("standalone-3d-tray")).toBeVisible();
    await page.getByRole("button", { name: /Rolar 3D/i }).click();
    await expect(page.locator("#total-value")).toHaveText("...");
    await expect(page.locator("#total-value")).toHaveText(/^\d+$/, { timeout: 6000 });
  });
});
