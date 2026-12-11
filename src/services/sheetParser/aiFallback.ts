import type { AiFallbackAdapter, AiFallbackConfig, ImportedCharacterPreview } from "./types";

/**
 * Default pluggable AI fallback adapter (disabled by default: 100% local & free).
 * If a user configures an OpenAI-compatible endpoint/key, this adapter can
 * enrich only fields currently marked `"empty"`.
 */
export const defaultAiFallbackAdapter: AiFallbackAdapter = {
  name: "OptionalEndpointAdapter",
  async enrichPreview(
    rawText: string,
    preview: ImportedCharacterPreview,
    config: AiFallbackConfig,
  ): Promise<Partial<ImportedCharacterPreview>> {
    if (!config.enabled || !config.endpoint?.trim() || !config.apiKey?.trim()) {
      return {};
    }

    const response = await fetch(config.endpoint.trim(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: config.model?.trim() || "gpt-4o-mini",
        temperature: 0,
        messages: [
          {
            role: "system",
            content:
              "Extraia apenas campos JSON faltantes da ficha Asas de Anjo RPG (name, age, height, origin, personality, appearance, past). Retorne apenas JSON válido.",
          },
          { role: "user", content: rawText.slice(0, 6000) },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`Fallback de IA retornou HTTP ${response.status}`);
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = payload.choices?.[0]?.message?.content;
    if (!content) return {};

    try {
      const parsed = JSON.parse(content) as Record<string, string>;
      const patch: Partial<ImportedCharacterPreview> = {};
      if (preview.name.status === "empty" && parsed.name) {
        patch.name = { value: parsed.name, status: "recognized", note: "Via IA opcional" };
      }
      if (preview.age.status === "empty" && parsed.age) {
        patch.age = { value: parsed.age, status: "recognized", note: "Via IA opcional" };
      }
      if (preview.height.status === "empty" && parsed.height) {
        patch.height = { value: parsed.height, status: "recognized", note: "Via IA opcional" };
      }
      if (preview.origin.status === "empty" && parsed.origin) {
        patch.origin = { value: parsed.origin, status: "recognized", note: "Via IA opcional" };
      }
      return patch;
    } catch {
      return {};
    }
  },
};
