// The plural rules (whole numbers only, from CLDR), the same in logic.js, Texts.cs and Texts.kt.
// shared/i18n/rules.test.mjs checks them against Intl.PluralRules.
export const PLURAL_RULES = {
    one: (n) => (n === 1 ? "one" : "other"),
    fr: (n) => (n === 0 || n === 1 ? "one" : "other"),
    cs: (n) => (n === 1 ? "one" : n >= 2 && n <= 4 ? "few" : "other"),
    pl: (n) => (n === 1 ? "one" : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? "few" : "many"),
    ru: (n) => (n % 10 === 1 && n % 100 !== 11 ? "one" : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? "few" : "many"),
    hr: (n) => (n % 10 === 1 && n % 100 !== 11 ? "one" : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? "few" : "other"),
    sl: (n) => (n % 100 === 1 ? "one" : n % 100 === 2 ? "two" : n % 100 === 3 || n % 100 === 4 ? "few" : "other"),
    lt: (n) => (n % 10 === 1 && !(n % 100 >= 11 && n % 100 <= 19) ? "one" : n % 10 >= 2 && !(n % 100 >= 11 && n % 100 <= 19) ? "few" : "other"),
    lv: (n) => (n % 10 === 0 || (n % 100 >= 11 && n % 100 <= 19) ? "zero" : n % 10 === 1 && n % 100 !== 11 ? "one" : "other"),
    ro: (n) => (n === 1 ? "one" : n === 0 || (n % 100 >= 1 && n % 100 <= 19) ? "few" : "other"),
    mk: (n) => (n % 10 === 1 && n % 100 !== 11 ? "one" : "other"),
    ga: (n) => (n === 1 ? "one" : n === 2 ? "two" : n >= 3 && n <= 6 ? "few" : n >= 7 && n <= 10 ? "many" : "other"),
};
export const ORDINAL_RULES = {
    none: () => "other",
    en: (n) => (n % 10 === 1 && n % 100 !== 11 ? "one" : n % 10 === 2 && n % 100 !== 12 ? "two" : n % 10 === 3 && n % 100 !== 13 ? "few" : "other"),
    fr: (n) => (n === 1 ? "one" : "other"),
    ca: (n) => (n === 1 || n === 3 ? "one" : n === 2 ? "two" : n === 4 ? "few" : "other"),
    sv: (n) => ((n % 10 === 1 || n % 10 === 2) && n % 100 !== 11 && n % 100 !== 12 ? "one" : "other"),
    mk: (n) => (n % 10 === 1 && n % 100 !== 11 ? "one" : n % 10 === 2 && n % 100 !== 12 ? "two"
        : (n % 10 === 7 || n % 10 === 8) && n % 100 !== 17 && n % 100 !== 18 ? "many" : "other"),
    be: (n) => ((n % 10 === 2 || n % 10 === 3) && n % 100 !== 12 && n % 100 !== 13 ? "few" : "other"),
    uk: (n) => (n % 10 === 3 && n % 100 !== 13 ? "few" : "other"),
    sq: (n) => (n === 1 ? "one" : n % 10 === 4 && n % 100 !== 14 ? "many" : "other"),
    // Not CLDR's (it has none for Bulgarian): 1-ви, 2-ри, 3-ти, 4-ти, 7-ми, 8-ми, the rest -и
    bg: (n) => (n % 10 === 1 && n % 100 !== 11 ? "one" : n % 10 === 2 && n % 100 !== 12 ? "two"
        : (n % 10 === 3 || n % 10 === 4) && n % 100 !== 13 && n % 100 !== 14 ? "few"
        : (n % 10 === 7 || n % 10 === 8) && n % 100 !== 17 && n % 100 !== 18 ? "many" : "other"),
};
// The ordinal rules that are CLDR's own (rules.test.mjs checks them against Intl.PluralRules)
export const CLDR_ORDINALS = ["en", "fr", "ca", "sv", "mk", "be", "uk", "sq"];
// The categories a rule gives for some whole number (what a translation has to provide)
export function categories(rules, rule) {
    const found = new Set();
    for (let n = 0; n <= 1000; n++)
        found.add(rules[rule](n));
    return [...found];
}

