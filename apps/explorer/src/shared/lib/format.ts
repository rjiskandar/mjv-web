export function shortHash(s: string, left = 8, right = 6) {
  if (!s) return "";
  if (s.length <= left + right + 3) return s;
  return `${s.slice(0, left)}...${s.slice(-right)}`;
}

const LOCALE_MAP: Record<string, string> = {
  en: "en-US",
  id: "id-ID",
  my: "ms-MY"
};

export function formatDateTime(
  value: string | number | Date | null | undefined,
  locale: string = "en"
) {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  const resolved = LOCALE_MAP[locale] ?? locale;
  return new Intl.DateTimeFormat(resolved, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(date);
}

export function formatTimeAgo(value: string | number | Date | null | undefined, locale = "en") {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  const resolved = LOCALE_MAP[locale] ?? locale;
  const now = Date.now();
  const diffMs = date.getTime() - now;
  const diffSec = Math.round(diffMs / 1000);

  const absSec = Math.abs(diffSec);
  const rtf = new Intl.RelativeTimeFormat(resolved, { numeric: "auto" });

  if (absSec < 60) return rtf.format(diffSec, "second");
  const diffMin = Math.round(diffSec / 60);
  if (Math.abs(diffMin) < 60) return rtf.format(diffMin, "minute");
  const diffHour = Math.round(diffMin / 60);
  if (Math.abs(diffHour) < 24) return rtf.format(diffHour, "hour");
  const diffDay = Math.round(diffHour / 24);
  if (Math.abs(diffDay) < 30) return rtf.format(diffDay, "day");
  const diffMonth = Math.round(diffDay / 30);
  if (Math.abs(diffMonth) < 12) return rtf.format(diffMonth, "month");
  const diffYear = Math.round(diffMonth / 12);
  return rtf.format(diffYear, "year");
}

export function formatFiat(value: number | null | undefined, locale = "en", currency = "USD") {
  if (value === null || value === undefined || Number.isNaN(value)) return "-";
  const resolved = LOCALE_MAP[locale] ?? locale;
  return new Intl.NumberFormat(resolved, {
    style: "currency",
    currency,
    maximumFractionDigits: value < 1 ? 6 : 2
  }).format(value);
}

export function formatNumber(
  value: number | null | undefined,
  locale = "en",
  maximumFractionDigits = 2
) {
  if (value === null || value === undefined || Number.isNaN(value)) return "-";
  const resolved = LOCALE_MAP[locale] ?? locale;
  return new Intl.NumberFormat(resolved, {
    maximumFractionDigits
  }).format(value);
}

type TokenAsset = {
  base: string;
  symbol: string;
  display?: string;
  exponent: number;
};

const getNumberSymbols = (locale: string) => {
  const parts = new Intl.NumberFormat(locale).formatToParts(1000.1);
  const group = parts.find((p) => p.type === "group")?.value ?? ",";
  const decimal = parts.find((p) => p.type === "decimal")?.value ?? ".";
  return { group, decimal };
};

const groupDigits = (value: string, group: string) =>
  value.replace(/\B(?=(\d{3})+(?!\d))/g, group);

const toDecimalString = (amount: string, exponent: number) => {
  const sign = amount.trim().startsWith("-") ? "-" : "";
  const digits = amount.replace(/[^0-9]/g, "");
  if (!digits) return "0";
  if (exponent <= 0) return `${sign}${digits}`;
  const pad = exponent - digits.length;
  if (pad >= 0) return `${sign}0.${"0".repeat(pad)}${digits}`;
  const idx = digits.length - exponent;
  return `${sign}${digits.slice(0, idx)}.${digits.slice(idx)}`;
};

type TokenFormatOptions = {
  compact?: boolean;
  maximumFractionDigits?: number;
};

export function formatTokenAmount(
  amount: string | number | null | undefined,
  denom: string | null | undefined,
  assets: TokenAsset[] | undefined,
  locale: string = "en",
  options: TokenFormatOptions = {}
) {
  if (amount === null || amount === undefined || amount === "") return "-";
  if (!denom) return String(amount);
  const asset = assets?.find((a) => a.base === denom);
  const raw = String(amount);
  const fallbackSymbol =
    denom.startsWith("u") && denom.length > 1 ? denom.slice(1).toUpperCase() : denom;
  const exponent = asset ? asset.exponent : denom.startsWith("u") ? 6 : 0;
  const decimal = toDecimalString(raw, exponent);
  const [intPart, fracPart = ""] = decimal.split(".");
  const { group, decimal: decimalSep } = getNumberSymbols(LOCALE_MAP[locale] ?? locale);
  let formattedInt = intPart;
  const resolvedLocale = LOCALE_MAP[locale] ?? locale;
  const maxFraction = options.maximumFractionDigits ?? 6;
  if (options.compact) {
    const numeric = Number(decimal);
    if (!Number.isNaN(numeric)) {
      const compact = new Intl.NumberFormat(resolvedLocale, {
        notation: "compact",
        maximumFractionDigits: Math.min(2, maxFraction)
      }).format(numeric);
      const symbol = asset?.symbol || asset?.display || fallbackSymbol;
      return `${compact} ${symbol}`;
    }
  }
  try {
    formattedInt = new Intl.NumberFormat(resolvedLocale).format(BigInt(intPart || "0"));
  } catch {
    formattedInt = groupDigits(intPart, group);
  }
  const limitedFrac =
    options.maximumFractionDigits !== undefined
      ? fracPart.slice(0, Math.max(0, options.maximumFractionDigits))
      : fracPart;
  const trimmedFrac = limitedFrac.replace(/0+$/, "");
  const value = trimmedFrac ? `${formattedInt}${decimalSep}${trimmedFrac}` : formattedInt;
  const symbol = asset?.symbol || asset?.display || fallbackSymbol;
  return `${value} ${symbol}`;
}
