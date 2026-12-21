import { beforeEach, describe, expect, it } from "vitest";
import { createNewCharacterSheet } from "../utils/calculations";
import { MAX_SHEETS_PER_SESSION } from "./dataService";
import { createLocalDataService } from "./localService";

function installMemoryStorage() {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => {
        store.clear();
      },
    },
    configurable: true,
  });
}

describe("localService multi-sheet mission linking & GM self-linking", () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it("allows linking up to 5 sheets per account in a single session and blocks the 6th and duplicates", async () => {
    const svc = createLocalDataService();
    const gm = await svc.signUp("mestre01", "SenhaForte123!");
    const player = await svc.signUp("jogador01", "SenhaForte123!");
    const session = await svc.createSession(gm, "Missão Cinco", "Teste de limite");

    const sheets = Array.from({ length: 6 }, (_, idx) =>
      createNewCharacterSheet({
        id: `sheet-${idx + 1}`,
        ownerId: player.id,
        ownerNickname: player.nickname,
        name: `Herói ${idx + 1}`,
        raceId: "humano",
        matrixId: "aventureiro",
        classId: "guerreiro",
        subclassId: "campeao",
        attributes: { FOR: 2, DES: 0, MAG: 0, VIT: 1, INT: 0, CAR: 0 },
      }),
    );
    for (const s of sheets) {
      await svc.saveCharacter(s);
    }

    // Vincular 5 fichas diferentes na mesma missão
    for (let i = 0; i < MAX_SHEETS_PER_SESSION; i++) {
      await svc.joinSessionByCode?.(session.joinCode ?? "", player, sheets[i]);
    }

    const linked = await svc.listSessionLinkedMembers(session.id);
    expect(linked).toHaveLength(5);

    // Bloqueia a mesma ficha vinculada duas vezes
    await expect(
      svc.joinSessionByCode?.(session.joinCode ?? "", player, sheets[0]),
    ).rejects.toThrow(/já está vinculada/i);

    // Bloqueia a 6ª ficha da mesma conta na mesma missão
    await expect(
      svc.joinSessionByCode?.(session.joinCode ?? "", player, sheets[5]),
    ).rejects.toThrow(/Limite de 5 fichas/i);
  });

  it("allows the session GM to link their own account sheets (up to 5) into their mission", async () => {
    const svc = createLocalDataService();
    const gm = await svc.signUp("mestre_proprio", "SenhaForte123!");
    const session = await svc.createSession(gm, "Mesa do Mestre", "Mestre também joga");

    const gmSheet1 = createNewCharacterSheet({
      id: "gm-sheet-1",
      ownerId: gm.id,
      ownerNickname: gm.nickname,
      name: "NPC Aliado do Mestre",
      raceId: "elfo",
      matrixId: "aventureiro",
      classId: "mago",
      subclassId: "destrutivo",
      attributes: { FOR: 0, DES: 0, MAG: 1, VIT: 0, INT: 2, CAR: 0 },
    });
    const gmSheet2 = createNewCharacterSheet({
      id: "gm-sheet-2",
      ownerId: gm.id,
      ownerNickname: gm.nickname,
      name: "Escudeiro do Mestre",
      raceId: "anao",
      matrixId: "aventureiro",
      classId: "paladino",
      subclassId: "cruzado_luminar",
      attributes: { FOR: 0, DES: 0, MAG: 0, VIT: 2, INT: 0, CAR: 1 },
    });
    await svc.saveCharacter(gmSheet1);
    await svc.saveCharacter(gmSheet2);

    await svc.linkOwnCharacterToSession?.({ ...session, joinCode: undefined }, gm, gmSheet1);
    const inv = await svc.sendSessionInvite(session, gm.nickname);
    await svc.respondToInvite(inv.id, gm, "accepted", gmSheet2);

    const linked = await svc.listSessionLinkedMembers(session.id);
    expect(linked.map((m) => m.character.name)).toEqual([
      "NPC Aliado do Mestre",
      "Escudeiro do Mestre",
    ]);

    await expect(
      svc.linkOwnCharacterToSession?.({ ...session, joinCode: undefined }, gm, gmSheet1),
    ).rejects.toThrow(/já está vinculada/i);
  });
});
