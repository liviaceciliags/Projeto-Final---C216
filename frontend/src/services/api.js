const baseUrl = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export function mediaUrl(path) {
  return path?.startsWith("/api/") ? `${baseUrl}${path}` : "";
}

export async function request(
  path,
  { method = "GET", body, signal, photo } = {},
) {
  let response;
  try {
    response = await fetch(`${baseUrl}/api${path}`, {
      method,
      credentials: "include",
      signal,
      headers: {
        "Content-Type": photo ? "application/octet-stream" : "application/json",
        "X-Requested-With": "FeiraDaTerra",
      },
      ...(photo
        ? { body: photo }
        : body !== undefined
          ? { body: JSON.stringify(body) }
          : {}),
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(
      "Não foi possível conectar. Verifique sua conexão e tente novamente.",
      0,
    );
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const message =
      typeof data.detail === "string"
        ? data.detail
        : "Confira os campos preenchidos e tente novamente.";
    throw new ApiError(message, response.status);
  }
  return response.status === 204 ? null : response.json();
}
