import { describe, expect, it } from "vitest";
import ar from "../../settings/locales/ar.json";
import en from "../../settings/locales/en.json";
import fr from "../../settings/locales/fr.json";
import ja from "../../settings/locales/ja.json";
import ms from "../../settings/locales/ms.json";
import pt from "../../settings/locales/pt.json";
import zhFile from "../../settings/locales/zh.json";
import { TRADITIONAL_CHINESE } from "./labels.js";

type Tree = { [key: string]: string | Tree };

/** Dotted path of every string of a locale file, in file order. */
const flatten = (tree: Tree, prefix = ""): [string, string][] =>
  Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string" ? [[`${prefix}${key}`, value]] : flatten(value, `${prefix}${key}.`),
  );

/** The {{placeholders}} of a value, sorted. */
const placeholders = (value: string) =>
  (value.match(/{{\s*\w+\s*}}/g) ?? []).sort((a, b) => a.localeCompare(b));

/**
 * zh.json holds two sets of labels: Simplified at its root and their Traditional copy under
 * "zh-Hant" (the engine reads one file per language, lib/labels.ts picks the set). Each is checked
 * against en.json, so a key added in Simplified and not in Traditional fails here.
 */
const { [TRADITIONAL_CHINESE]: zhHant, ...zh } = zhFile;

/**
 * CLDR plural forms English does not have (Arabic uses all six): a locale adds them next to the
 * `_one` / `_other` pair of en.json. The test compares a locale without them, and a form for zero,
 * one or two may spell its number out instead of using {{count}}.
 */
const EXTRA_PLURAL = /_(zero|two|few|many)$/;
const SPELLED_PLURAL = /_(zero|one|two)$/;

const reference = flatten(en);
const referenceKeys = reference.map(([key]) => key);

describe.each([
  ["fr", fr],
  ["pt", pt],
  ["ja", ja],
  ["zh", zh],
  ["zh-Hant", zhHant],
  ["ar", ar],
  ["ms", ms],
] as const)("%s labels against en.json", (language, locale) => {
  const all = flatten(locale);
  const entries = all.filter(([key]) => !EXTRA_PLURAL.test(key));
  const pluralRules = new Intl.PluralRules(language);

  it("has exactly the keys of en.json, in the same order", () => {
    expect(entries.map(([key]) => key)).toEqual(referenceKeys);
  });

  it("has no empty value", () => {
    expect(all.filter(([, value]) => value.trim() === "").map(([key]) => key)).toEqual([]);
  });

  it("keeps the placeholders of every value", () => {
    const byKey = new Map(entries);
    const broken = reference
      .filter(
        ([key]) =>
          !(pluralRules.resolvedOptions().pluralCategories.length > 2 && SPELLED_PLURAL.test(key)),
      )
      .filter(
        ([key, value]) => placeholders(byKey.get(key) ?? "").join() !== placeholders(value).join(),
      )
      .map(([key]) => key);
    expect(broken).toEqual([]);
  });

  // French, Portuguese... have a "many" form too (millions), which en.json's pair covers well
  // enough: only a locale that adds plural forms must add every one its language has.
  it.runIf(flatten(locale).some(([key]) => EXTRA_PLURAL.test(key)))(
    "has every plural form its language needs, and no other",
    () => {
      const categories = pluralRules.resolvedOptions().pluralCategories;
      const extra = all
        .map(([key]) => EXTRA_PLURAL.exec(key)?.[1])
        .filter((form): form is string => form !== undefined);
      expect(extra.every((form) => (categories as string[]).includes(form))).toBe(true);
      const bases = reference
        .filter(([key]) => key.endsWith("_other"))
        .map(([key]) => key.slice(0, -6));
      const keys = new Set(all.map(([key]) => key));
      const missing = bases.flatMap((base) =>
        categories
          .filter((form) => form !== "one" && !keys.has(`${base}_${form}`))
          .map((form) => `${base}_${form}`),
      );
      expect(missing).toEqual([]);
    },
  );
});

describe("zh.json, Simplified and Traditional", () => {
  const simplified = flatten(zh);
  const traditional = new Map(flatten(zhHant));

  it("has a Traditional copy of every Simplified key", () => {
    expect(simplified.map(([key]) => key).filter((key) => !traditional.has(key))).toEqual([]);
  });

  it("writes the two sets in their own script", () => {
    const byKey = new Map(simplified);
    expect(byKey.get("editorial.readingTime_other")).toBe("阅读时间 {{count}} 分钟");
    expect(traditional.get("editorial.readingTime_other")).toBe("閱讀時間 {{count}} 分鐘");
  });
});
