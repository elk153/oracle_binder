import scryfallFetch from "./scryfallFetch.ts";

export type ApiRecord = Record<string, unknown>;
export type ApiParams = Record<
  string,
  string | number | boolean | null | undefined
>;

function isApiRecord(value: unknown): value is ApiRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export default function createApiClient(baseUrl: string) {
  const basePath = baseUrl.replace(/\/$/, "");

  function buildQueryUrl(path: string, params: ApiParams = {}) {
    const filteredParams = Object.fromEntries(
      Object.entries(params)
        .filter(([, value]) => value != null)
        .map(([key, value]) => [key, String(value)]),
    );
    const query = new URLSearchParams(filteredParams).toString();
    const normalizedPath = path.replace(/^\//, "");

    return `${basePath}/${normalizedPath}${query ? `?${query}` : ""}`;
  }

  async function fetchData(
    path: string,
    params: ApiParams = {},
    signal?: AbortSignal,
  ): Promise<ApiRecord[]> {
    // D-090: the app-wide Scryfall queue, status and error handling.
    const json = await scryfallFetch(buildQueryUrl(path, params), { signal });

    switch (json.object) {
      case "card":
        return [json];
      case "list":
      case "catalog":
        if (!Array.isArray(json.data) || !json.data.every(isApiRecord)) {
          throw new Error("[API error] List response did not contain object data");
        }
        return json.data;
      default:
        throw new Error(`[API Error] Unexpected response object: ${String(json.object)}`);
    }
  }

  return { fetchData };
}
