export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
}

const FALLBACK = [
  "USD", "EUR", "GBP", "INR", "JPY", "CNY", "AUD", "CAD", "CHF", "SGD", "AED", "SAR", "ZAR", "BRL",
  "MXN", "KRW", "IDR", "THB", "MYR", "PHP", "PKR", "BDT", "LKR", "NPR", "NGN", "KES", "EGP", "TRY",
  "RUB", "SEK", "NOK", "DKK", "PLN", "NZD", "HKD", "VND",
];

const REGION_CURRENCY: Record<string, string> = {
  IN: "INR", US: "USD", GB: "GBP", CA: "CAD", AU: "AUD", NZ: "NZD", JP: "JPY", CN: "CNY", SG: "SGD",
  AE: "AED", SA: "SAR", ZA: "ZAR", BR: "BRL", MX: "MXN", KR: "KRW", ID: "IDR", PK: "PKR", BD: "BDT",
  LK: "LKR", NP: "NPR", NG: "NGN", KE: "KES", CH: "CHF", SE: "SEK", NO: "NOK", DK: "DKK", PL: "PLN",
  TR: "TRY", RU: "RUB", DE: "EUR", FR: "EUR", ES: "EUR", IT: "EUR", NL: "EUR", IE: "EUR", PT: "EUR",
};

let cache: CurrencyInfo[] | null = null;

export function currencySymbol(code: string): string {
  try {
    const parts = new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: code,
      currencyDisplay: "narrowSymbol",
    }).formatToParts(0);
    return parts.find((p) => p.type === "currency")?.value ?? code;
  } catch {
    return code;
  }
}

/** Every currency the browser knows (about 160), with its name and symbol. */
export function getCurrencies(): CurrencyInfo[] {
  if (cache) return cache;
  const intl = Intl as unknown as { supportedValuesOf?: (key: string) => string[] };
  let codes = FALLBACK;
  try {
    const all = intl.supportedValuesOf?.("currency");
    if (all && all.length > 0) codes = all;
  } catch {
    codes = FALLBACK;
  }
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames(["en"], { type: "currency" });
  } catch {
    names = null;
  }
  cache = codes.map((code) => ({
    code,
    name: names?.of(code) ?? code,
    symbol: currencySymbol(code),
  }));
  return cache;
}

export function guessCurrency(): string {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone === "Asia/Kolkata" || zone === "Asia/Calcutta") return "INR";
    const region = new Intl.Locale(navigator.language).region;
    if (region) return REGION_CURRENCY[region] ?? "USD";
  } catch {
    return "USD";
  }
  return "USD";
}
