// French /fb takes the FIXED control price (€35/€25) and never the V1 price-split
// experiment — so French runs only the chat-flow A/B. The fr-FR guard short-circuits
// before any DB read, so these assert without a database. English/es-US are NOT
// gated (they fall through to the normal lookup) — proven by the chat-flow tests and
// the live price suite, which this file leaves untouched.
import { describe, it, expect } from "vitest";
import { withLocale } from "../../server/lib/locale";
import { getVariantForEmail } from "../../server/lib/priceVariant";

describe("French funnel takes the fixed control price (no price split)", () => {
  it("fr-FR → control variant '35', €35/€25", async () => {
    const v = await withLocale("fr-FR", () => getVariantForEmail("qa-fr@test.fr"));
    expect(v.variant).toBe("35");
    expect(v.priceCents).toBe(3500);
    expect(v.downsellCents).toBe(2500);
  });

  it("two different French emails get the SAME price — not bucketed into the split", async () => {
    const a = await withLocale("fr-FR", () => getVariantForEmail("aaaaa@test.fr"));
    const b = await withLocale("fr-FR", () => getVariantForEmail("zzzzz@test.fr"));
    expect(a.variant).toBe(b.variant);
    expect(a.priceCents).toBe(b.priceCents);
    expect(a.downsellCents).toBe(b.downsellCents);
  });
});
