export const SUPPORTED_CURRENCIES = [
  'INR',
  'USD',
  'EUR',
  'GBP',
  'AED',
  'JPY',
  'CAD',
  'AUD',
] as const;

export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

interface CachedRates {
  base: 'EUR';
  rates: Record<string, number>;
  source: string;
  timestamp: string;
  isFallback: boolean;
  fetchedAt: number;
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
let cachedRates: CachedRates | null = null;

// Transparent fallback reference rates (EUR base) used only when Frankfurter API is unreachable
const FALLBACK_EUR_RATES: Record<string, number> = {
  EUR: 1,
  USD: 1.08,
  INR: 91.5,
  GBP: 0.85,
  JPY: 162.0,
  CAD: 1.48,
  AUD: 1.66,
  AED: 1.08 * 3.6725,
};

export async function getExchangeRates(): Promise<CachedRates> {
  if (cachedRates && Date.now() - cachedRates.fetchedAt < CACHE_TTL_MS) {
    return cachedRates;
  }

  try {
    const response = await fetch(
      'https://api.frankfurter.app/latest?from=EUR&to=INR,USD,GBP,JPY,CAD,AUD',
      { signal: AbortSignal.timeout(5000) }
    );
    if (!response.ok) {
      throw new Error(`Frankfurter API returned ${response.status}`);
    }
    const data = (await response.json()) as {
      base: string;
      date: string;
      rates: Record<string, number>;
    };

    const rates: Record<string, number> = {
      EUR: 1,
      ...data.rates,
    };
    // AED is not in ECB reference rates; derive from USD peg (1 USD = 3.6725 AED)
    if (rates.USD) {
      rates.AED = Number((rates.USD * 3.6725).toFixed(4));
    }

    cachedRates = {
      base: 'EUR',
      rates,
      source: 'Frankfurter (European Central Bank reference rates)',
      timestamp: data.date,
      isFallback: false,
      fetchedAt: Date.now(),
    };
    return cachedRates;
  } catch {
    return {
      base: 'EUR',
      rates: FALLBACK_EUR_RATES,
      source: 'Static Reference Fallback (Frankfurter/ECB unreachable)',
      timestamp: new Date().toISOString().slice(0, 10),
      isFallback: true,
      fetchedAt: Date.now(),
    };
  }
}

export async function convertAmount(
  amount: number,
  from: string,
  to: string
): Promise<{
  originalAmount: number;
  convertedAmount: number;
  from: string;
  to: string;
  rate: number;
  source: string;
  timestamp: string;
  isFallback: boolean;
}> {
  const fromCode = from.toUpperCase();
  const toCode = to.toUpperCase();
  const rateData = await getExchangeRates();

  if (fromCode === toCode) {
    return {
      originalAmount: amount,
      convertedAmount: amount,
      from: fromCode,
      to: toCode,
      rate: 1,
      source: rateData.source,
      timestamp: rateData.timestamp,
      isFallback: rateData.isFallback,
    };
  }

  const fromRate = rateData.rates[fromCode];
  const toRate = rateData.rates[toCode];
  if (!fromRate || !toRate) {
    throw new Error(`Unsupported currency pair: ${fromCode} -> ${toCode}`);
  }

  const rate = toRate / fromRate;
  const decimals = toCode === 'JPY' ? 0 : 2;
  const convertedAmount = Number((amount * rate).toFixed(decimals));

  return {
    originalAmount: amount,
    convertedAmount,
    from: fromCode,
    to: toCode,
    rate: Number(rate.toFixed(6)),
    source: rateData.source,
    timestamp: rateData.timestamp,
    isFallback: rateData.isFallback,
  };
}
