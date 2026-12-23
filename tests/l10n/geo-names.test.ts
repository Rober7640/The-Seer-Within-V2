import { describe, expect, it } from "vitest";
import { geoCountryName, geoLookupUrl } from "../../server/lib/geoNames";

const OLD = "http://ip-api.com/json/1.2.3.4?fields=city,country";
describe("place names in the visitor's language", () => {
  it("English and Spanish make exactly the request they always made", () => {
    expect(geoLookupUrl("1.2.3.4", "en")).toBe(OLD);
    expect(geoLookupUrl("1.2.3.4", "es-US")).toBe(OLD);
    expect(geoCountryName({ country: "Germany", countryCode: "DE" }, "en")).toBe("Germany");
    expect(geoCountryName({}, "en")).toBeNull();
  });
  it("German and French ask ip-api.com for their own language", () => {
    expect(geoLookupUrl("1.2.3.4", "de-DE")).toBe(`${OLD}&lang=de`);
    expect(geoLookupUrl("1.2.3.4", "fr-FR")).toBe(`${OLD}&lang=fr`);
    expect(geoCountryName({ country: "Deutschland" }, "de-DE")).toBe("Deutschland");
  });
  it("Italian names the country from its code, and survives a bad one", () => {
    expect(geoLookupUrl("1.2.3.4", "it-IT")).toBe(`${OLD},countryCode`);
    expect(geoCountryName({ country: "Italy", countryCode: "IT" }, "it-IT")).toBe("Italia");
    expect(geoCountryName({ country: "Italy", countryCode: "??" }, "it-IT")).toBe("Italy");
    expect(geoCountryName({ country: "Italy" }, "it-IT")).toBe("Italy");
  });
});
