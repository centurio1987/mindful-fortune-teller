// api/mirror.api.ts — mirror endpoints
import type { Mirror } from "../stores/mirror";
import { apiFetch } from "./client";

export async function getMirror(token: string) {
  return apiFetch<Mirror>("/mirror", { token });
}

export async function updateMirrorTags(token: string, tags: unknown[]) {
  return apiFetch<{ ok: boolean }>("/mirror/tags", {
    method: "PUT",
    body: JSON.stringify({ tags }),
    token,
  });
}
