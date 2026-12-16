import { IS_STATIC_PREVIEW } from "./base-path";
import { handleStaticPreviewRequest } from "./static-preview";

/**
 * Em dev local / Vercel, delega diretamente para `fetch` nativo.
 * Na prévia estática (GitHub Pages), intercepta `/api/*` sem gerar requisições 404.
 */
export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  if (IS_STATIC_PREVIEW && path.startsWith("/api/")) {
    return handleStaticPreviewRequest(path, init);
  }
  return fetch(path, init);
}
