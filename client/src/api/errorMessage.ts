export function errorMessage(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : "";

  try {
    const body: unknown = JSON.parse(raw);

    if (
      typeof body === "object" &&
      body !== null &&
      "message" in body &&
      typeof body.message === "string"
    ) {
      return body.message;
    }
  } catch {
    // ответ не в формате JSON
  }

  return raw || fallback;
}