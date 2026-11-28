export async function parseApiJson<T = Record<string, unknown>>(res: Response): Promise<T> {
  const raw = await res.text();
  const trimmed = raw.trim();

  if (!trimmed) {
    if (!res.ok) {
      throw new Error(`Request failed with status ${res.status}.`);
    }
    return {} as T;
  }

  try {
    return JSON.parse(trimmed) as T;
  } catch {
    if (trimmed.startsWith('<')) {
      throw new Error(
        `Server returned an HTML page (HTTP ${res.status}) instead of JSON. Please verify the API backend is running.`
      );
    }
    throw new Error(`Invalid server response (HTTP ${res.status}).`);
  }
}
