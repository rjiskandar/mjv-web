export class HttpError extends Error {
  constructor(
    message: string,
    public status: number,
    public url: string
  ) {
    super(message);
  }
}

export type EndpointTarget = {
  base: string;
  url: string;
};

export function buildApiTargets(bases: string[], path: string): EndpointTarget[] {
  return bases.map((base) => ({
    base,
    url: new URL(path, base).toString()
  }));
}

export async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.headers ?? {})
    }
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new HttpError(text || `HTTP ${res.status}`, res.status, url);
  }
  return (await res.json()) as T;
}

export async function getJsonWithFallback<T>(
  targets: EndpointTarget[],
  onSwitch?: (base: string) => void,
  init?: RequestInit
): Promise<T> {
  let lastError: Error | null = null;
  for (const target of targets) {
    try {
      const data = await getJson<T>(target.url, init);
      if (targets[0]?.base !== target.base) onSwitch?.(target.base);
      return data;
    } catch (err) {
      lastError = err as Error;
    }
  }
  throw lastError ?? new Error("All endpoints failed");
}
