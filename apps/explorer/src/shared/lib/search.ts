export function isHex64(input: string) {
  return /^[0-9a-fA-F]{64}$/.test(input);
}

export function isPositiveInt(input: string) {
  return /^\d+$/.test(input) && Number(input) > 0;
}

export function looksLikeBech32(input: string) {
  // simple heuristic (cukup untuk routing awal)
  return input.includes("1") && input.length >= 20;
}
