// api/mirror.api.ts — mirror endpoints
import { apiFetch } from "./client";

export async function getMirror(token: string) {
  return apiFetch<{ mirror: unknown }>("/mirror", { token });
}

export async function updateMirrorTags(token: string, tags: unknown[]) {
  return apiFetch<{ ok: boolean }>("/mirror/tags", {
    method: "PUT",
    body: JSON.stringify({ tags }),
    token,
  });
}
