/** The part of a failed request that belongs into the server log. */
export function errorSummary(error: unknown) {
  if (!(error instanceof Error)) return { message: "Unknown error" };
  const { code, response } = error as Error & {
    code?: string;
    response?: { status?: number };
  };
  return {
    name: error.name,
    message: error.message,
    code,
    status: response?.status,
  };
}
