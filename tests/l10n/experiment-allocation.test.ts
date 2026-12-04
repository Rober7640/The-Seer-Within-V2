import { describe, it, expect } from "vitest";
import { fbChatFlowKeyForLocale, V1_FB_CHAT_FLOW_EXPERIMENT_KEY, V1_FB_CHAT_FLOW_FR_EXPERIMENT_KEY } from "../../server/lib/experiments";

describe("fbChatFlowKeyForLocale — French-only fork, English unchanged", () => {
  it("English uses today's live key", () => {
    expect(fbChatFlowKeyForLocale("en")).toBe("v1_fb_chat_flow_2026");
    expect(fbChatFlowKeyForLocale("en")).toBe(V1_FB_CHAT_FLOW_EXPERIMENT_KEY);
  });
  it("French uses its own key", () => {
    expect(fbChatFlowKeyForLocale("fr-FR")).toBe("v1_fb_chat_flow_fr_2026");
    expect(fbChatFlowKeyForLocale("fr-FR")).toBe(V1_FB_CHAT_FLOW_FR_EXPERIMENT_KEY);
  });
  it("NO Spanish fork — es-US falls through to the English key (French-only build)", () => {
    expect(fbChatFlowKeyForLocale("es-US")).toBe("v1_fb_chat_flow_2026");
  });
  it("any unknown locale falls through to the English key", () => {
    expect(fbChatFlowKeyForLocale("de-DE")).toBe("v1_fb_chat_flow_2026");
  });
});
