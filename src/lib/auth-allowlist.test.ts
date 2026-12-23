import { describe, expect, it } from "vitest";
import { isEmailAllowed, parseAllowedEmails } from "./auth-allowlist";

describe("parseAllowedEmails", () => {
  it("découpe, nettoie et met en minuscules", () => {
    expect(parseAllowedEmails(" Moi@Exemple.com , autre@exemple.com,, ")).toEqual(
      new Set(["moi@exemple.com", "autre@exemple.com"]),
    );
  });

  it("renvoie un ensemble vide si la variable est absente", () => {
    expect(parseAllowedEmails(undefined).size).toBe(0);
  });
});

describe("isEmailAllowed", () => {
  const allowed = parseAllowedEmails("moi@exemple.com");

  it("accepte l'adresse autorisée, sans tenir compte de la casse", () => {
    expect(isEmailAllowed("MOI@exemple.com", allowed)).toBe(true);
  });

  it("refuse toute autre adresse", () => {
    expect(isEmailAllowed("intrus@exemple.com", allowed)).toBe(false);
  });

  it("refuse une adresse vide", () => {
    expect(isEmailAllowed("", allowed)).toBe(false);
    expect(isEmailAllowed(null, allowed)).toBe(false);
  });

  it("refuse tout le monde si la liste est vide", () => {
    expect(isEmailAllowed("moi@exemple.com", new Set())).toBe(false);
  });
});
