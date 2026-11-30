import { runNow } from "../core/provider";
import { useSettings } from "../core/settings";
import type { Provider } from "../core/widget";
import { ensureOk, httpGet } from "./http";

export interface CurrencyInfo {
  code: string;
  name: string;
  countries: string;
}

export const CURRENCIES: CurrencyInfo[] = [
  { code: "USD", name: "US Dollar", countries: "United States USA" },
  { code: "EUR", name: "Euro", countries: "Europe France Germany Spain Italy" },
  { code: "GBP", name: "British Pound", countries: "United Kingdom UK England" },
  { code: "JPY", name: "Japanese Yen", countries: "Japan" },
  { code: "CHF", name: "Swiss Franc", countries: "Switzerland" },
  { code: "CAD", name: "Canadian Dollar", countries: "Canada" },
  { code: "AUD", name: "Australian Dollar", countries: "Australia" },
  { code: "CNY", name: "Chinese Yuan", countries: "China" },
  { code: "INR", name: "Indian Rupee", countries: "India" },
  { code: "AED", name: "UAE Dirham", countries: "United Arab Emirates Dubai" },
  { code: "SAR", name: "Saudi Riyal", countries: "Saudi Arabia" },
  { code: "KRW", name: "South Korean Won", countries: "South Korea" },
  { code: "SGD", name: "Singapore Dollar", countries: "Singapore" },
  { code: "HKD", name: "Hong Kong Dollar", countries: "Hong Kong" },
  { code: "NZD", name: "New Zealand Dollar", countries: "New Zealand" },
  { code: "SEK", name: "Swedish Krona", countries: "Sweden" },
  { code: "NOK", name: "Norwegian Krone", countries: "Norway" },
  { code: "DKK", name: "Danish Krone", countries: "Denmark" },
  { code: "PLN", name: "Polish Zloty", countries: "Poland" },
  { code: "CZK", name: "Czech Koruna", countries: "Czechia" },
  { code: "HUF", name: "Hungarian Forint", countries: "Hungary" },
  { code: "RON", name: "Romanian Leu", countries: "Romania" },
  { code: "BGN", name: "Bulgarian Lev", countries: "Bulgaria" },
  { code: "TRY", name: "Turkish Lira", countries: "Turkey" },
  { code: "RUB", name: "Russian Ruble", countries: "Russia" },
  { code: "UAH", name: "Ukrainian Hryvnia", countries: "Ukraine" },
  { code: "UZS", name: "Uzbekistani Som", countries: "Uzbekistan" },
  { code: "KZT", name: "Kazakhstani Tenge", countries: "Kazakhstan" },
  { code: "AZN", name: "Azerbaijani Manat", countries: "Azerbaijan" },
  { code: "GEL", name: "Georgian Lari", countries: "Georgia" },
  { code: "AMD", name: "Armenian Dram", countries: "Armenia" },
  { code: "BYN", name: "Belarusian Ruble", countries: "Belarus" },
  { code: "KGS", name: "Kyrgyzstani Som", countries: "Kyrgyzstan" },
  { code: "TJS", name: "Tajikistani Somoni", countries: "Tajikistan" },
  { code: "TMT", name: "Turkmenistani Manat", countries: "Turkmenistan" },
  { code: "BRL", name: "Brazilian Real", countries: "Brazil" },
  { code: "MXN", name: "Mexican Peso", countries: "Mexico" },
  { code: "ARS", name: "Argentine Peso", countries: "Argentina" },
  { code: "CLP", name: "Chilean Peso", countries: "Chile" },
  { code: "COP", name: "Colombian Peso", countries: "Colombia" },
  { code: "PEN", name: "Peruvian Sol", countries: "Peru" },
  { code: "ZAR", name: "South African Rand", countries: "South Africa" },
  { code: "EGP", name: "Egyptian Pound", countries: "Egypt" },
  { code: "NGN", name: "Nigerian Naira", countries: "Nigeria" },
  { code: "KES", name: "Kenyan Shilling", countries: "Kenya" },
  { code: "MAD", name: "Moroccan Dirham", countries: "Morocco" },
  { code: "TND", name: "Tunisian Dinar", countries: "Tunisia" },
  { code: "DZD", name: "Algerian Dinar", countries: "Algeria" },
  { code: "ILS", name: "Israeli Shekel", countries: "Israel" },
  { code: "JOD", name: "Jordanian Dinar", countries: "Jordan" },
  { code: "KWD", name: "Kuwaiti Dinar", countries: "Kuwait" },
  { code: "QAR", name: "Qatari Riyal", countries: "Qatar" },
  { code: "BHD", name: "Bahraini Dinar", countries: "Bahrain" },
  { code: "OMR", name: "Omani Rial", countries: "Oman" },
  { code: "THB", name: "Thai Baht", countries: "Thailand" },
  { code: "MYR", name: "Malaysian Ringgit", countries: "Malaysia" },
  { code: "IDR", name: "Indonesian Rupiah", countries: "Indonesia" },
  { code: "PHP", name: "Philippine Peso", countries: "Philippines" },
  { code: "VND", name: "Vietnamese Dong", countries: "Vietnam" },
  { code: "TWD", name: "Taiwan Dollar", countries: "Taiwan" },
  { code: "PKR", name: "Pakistani Rupee", countries: "Pakistan" },
  { code: "BDT", name: "Bangladeshi Taka", countries: "Bangladesh" },
  { code: "LKR", name: "Sri Lankan Rupee", countries: "Sri Lanka" },
  { code: "NPR", name: "Nepalese Rupee", countries: "Nepal" },
  { code: "ISK", name: "Icelandic Krona", countries: "Iceland" },
  { code: "HRK", name: "Croatian Kuna", countries: "Croatia" },
  { code: "RSD", name: "Serbian Dinar", countries: "Serbia" },
  { code: "BAM", name: "Bosnian Mark", countries: "Bosnia" },
  { code: "MKD", name: "Macedonian Denar", countries: "North Macedonia" },
  { code: "ALL", name: "Albanian Lek", countries: "Albania" },
  { code: "MDL", name: "Moldovan Leu", countries: "Moldova" },
  { code: "IQD", name: "Iraqi Dinar", countries: "Iraq" },
  { code: "LBP", name: "Lebanese Pound", countries: "Lebanon" },
  { code: "IRR", name: "Iranian Rial", countries: "Iran" },
  { code: "AFN", name: "Afghan Afghani", countries: "Afghanistan" },
  { code: "MNT", name: "Mongolian Tugrik", countries: "Mongolia" },
  { code: "KHR", name: "Cambodian Riel", countries: "Cambodia" },
  { code: "LAK", name: "Lao Kip", countries: "Laos" },
  { code: "MMK", name: "Myanmar Kyat", countries: "Myanmar" },
  { code: "BND", name: "Brunei Dollar", countries: "Brunei" },
  { code: "MOP", name: "Macanese Pataca", countries: "Macau" },
  { code: "FJD", name: "Fijian Dollar", countries: "Fiji" },
  { code: "PGK", name: "Papua New Guinean Kina", countries: "Papua New Guinea" },
  { code: "XPF", name: "CFP Franc", countries: "French Polynesia" },
  { code: "UYU", name: "Uruguayan Peso", countries: "Uruguay" },
  { code: "PYG", name: "Paraguayan Guarani", countries: "Paraguay" },
  { code: "BOB", name: "Bolivian Boliviano", countries: "Bolivia" },
  { code: "VES", name: "Venezuelan Bolivar", countries: "Venezuela" },
  { code: "CRC", name: "Costa Rican Colon", countries: "Costa Rica" },
  { code: "DOP", name: "Dominican Peso", countries: "Dominican Republic" },
  { code: "GTQ", name: "Guatemalan Quetzal", countries: "Guatemala" },
  { code: "HNL", name: "Honduran Lempira", countries: "Honduras" },
  { code: "NIO", name: "Nicaraguan Cordoba", countries: "Nicaragua" },
  { code: "PAB", name: "Panamanian Balboa", countries: "Panama" },
  { code: "JMD", name: "Jamaican Dollar", countries: "Jamaica" },
  { code: "TTD", name: "Trinidad Dollar", countries: "Trinidad and Tobago" },
  { code: "BBD", name: "Barbadian Dollar", countries: "Barbados" },
  { code: "BSD", name: "Bahamian Dollar", countries: "Bahamas" },
  { code: "BZD", name: "Belize Dollar", countries: "Belize" },
  { code: "GHS", name: "Ghanaian Cedi", countries: "Ghana" },
  { code: "ETB", name: "Ethiopian Birr", countries: "Ethiopia" },
  { code: "TZS", name: "Tanzanian Shilling", countries: "Tanzania" },
  { code: "UGX", name: "Ugandan Shilling", countries: "Uganda" },
  { code: "RWF", name: "Rwandan Franc", countries: "Rwanda" },
  { code: "ZMW", name: "Zambian Kwacha", countries: "Zambia" },
  { code: "BWP", name: "Botswana Pula", countries: "Botswana" },
  { code: "MUR", name: "Mauritian Rupee", countries: "Mauritius" },
  { code: "NAD", name: "Namibian Dollar", countries: "Namibia" },
  { code: "AOA", name: "Angolan Kwanza", countries: "Angola" },
  { code: "MZN", name: "Mozambican Metical", countries: "Mozambique" },
  { code: "XOF", name: "West African CFA Franc", countries: "Senegal Ivory Coast" },
  { code: "XAF", name: "Central African CFA Franc", countries: "Cameroon Gabon" },
  { code: "SCR", name: "Seychellois Rupee", countries: "Seychelles" },
  { code: "MVR", name: "Maldivian Rufiyaa", countries: "Maldives" },
  { code: "BTN", name: "Bhutanese Ngultrum", countries: "Bhutan" },
  { code: "CUP", name: "Cuban Peso", countries: "Cuba" },
  { code: "HTG", name: "Haitian Gourde", countries: "Haiti" },
  { code: "SRD", name: "Surinamese Dollar", countries: "Suriname" },
  { code: "GYD", name: "Guyanese Dollar", countries: "Guyana" },
  { code: "XCD", name: "East Caribbean Dollar", countries: "Caribbean" },
  { code: "AWG", name: "Aruban Florin", countries: "Aruba" },
  { code: "ANG", name: "Netherlands Antillean Guilder", countries: "Curacao" },
  { code: "BMD", name: "Bermudian Dollar", countries: "Bermuda" },
  { code: "KYD", name: "Cayman Islands Dollar", countries: "Cayman Islands" },
  { code: "GIP", name: "Gibraltar Pound", countries: "Gibraltar" },
  { code: "FKP", name: "Falkland Islands Pound", countries: "Falkland Islands" },
  { code: "SHP", name: "Saint Helena Pound", countries: "Saint Helena" },
  { code: "WST", name: "Samoan Tala", countries: "Samoa" },
  { code: "TOP", name: "Tongan Paanga", countries: "Tonga" },
  { code: "VUV", name: "Vanuatu Vatu", countries: "Vanuatu" },
  { code: "SBD", name: "Solomon Islands Dollar", countries: "Solomon Islands" },
  { code: "BIF", name: "Burundian Franc", countries: "Burundi" },
  { code: "CDF", name: "Congolese Franc", countries: "DR Congo" },
  { code: "DJF", name: "Djiboutian Franc", countries: "Djibouti" },
  { code: "ERN", name: "Eritrean Nakfa", countries: "Eritrea" },
  { code: "GMD", name: "Gambian Dalasi", countries: "Gambia" },
  { code: "GNF", name: "Guinean Franc", countries: "Guinea" },
  { code: "KMF", name: "Comorian Franc", countries: "Comoros" },
  { code: "LRD", name: "Liberian Dollar", countries: "Liberia" },
  { code: "LSL", name: "Lesotho Loti", countries: "Lesotho" },
  { code: "LYD", name: "Libyan Dinar", countries: "Libya" },
  { code: "MGA", name: "Malagasy Ariary", countries: "Madagascar" },
  { code: "MWK", name: "Malawian Kwacha", countries: "Malawi" },
  { code: "MRU", name: "Mauritanian Ouguiya", countries: "Mauritania" },
  { code: "SLL", name: "Sierra Leonean Leone", countries: "Sierra Leone" },
  { code: "SOS", name: "Somali Shilling", countries: "Somalia" },
  { code: "SSP", name: "South Sudanese Pound", countries: "South Sudan" },
  { code: "SDG", name: "Sudanese Pound", countries: "Sudan" },
  { code: "SZL", name: "Swazi Lilangeni", countries: "Eswatini" },
  { code: "SYP", name: "Syrian Pound", countries: "Syria" },
  { code: "YER", name: "Yemeni Rial", countries: "Yemen" },
  { code: "ZWL", name: "Zimbabwean Dollar", countries: "Zimbabwe" },
];

function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

export function searchCurrencies(query: string): CurrencyInfo[] {
  const q = query.trim().toLowerCase();
  if (!q) return CURRENCIES;
  const exact = CURRENCIES.filter(
    (c) => c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || c.countries.toLowerCase().includes(q),
  );
  if (exact.length > 0 || q.length < 3) return exact;
  return CURRENCIES.filter((c) => {
    const words = `${c.code} ${c.name} ${c.countries}`.toLowerCase().split(/\s+/);
    return words.some((w) => w.length >= 3 && editDistance(q, w) <= 2);
  });
}

export interface CurrencyRates {
  base: string;
  rates: Record<string, number>;
  updatedAt: number;
}

export const SAMPLE_RATES: CurrencyRates = {
  base: "USD",
  rates: { USD: 1, EUR: 0.92, GBP: 0.79, JPY: 152.4, CHF: 0.88, CAD: 1.38, AED: 3.67 },
  updatedAt: Date.now(),
};

/** How much of each currency one `base` buys. */
export async function fetchRates(base: string): Promise<Record<string, number>> {
  const res = await httpGet({ url: `https://open.er-api.com/v6/latest/${encodeURIComponent(base)}` });
  ensureOk(res, {});
  const body = JSON.parse(res.body) as { rates?: Record<string, number> };
  if (!body.rates) throw { kind: "other", message: "Unexpected currency response." };
  return body.rates;
}

export const currencyProvider: Provider<CurrencyRates> = {
  id: "currency",
  intervalMs: 60 * 60_000,
  fetch: async () => {
    const base = useSettings.getState().currency.from;
    return { base, rates: await fetchRates(base), updatedAt: Date.now() };
  },
};

useSettings.subscribe((now, prev) => {
  if (now.currency.from !== prev.currency.from) runNow(currencyProvider);
});
