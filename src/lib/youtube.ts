/** Utilidades compartilhadas de YouTube (CMS + página da aula usam a MESMA fonte). */

const ID_RE = /^[A-Za-z0-9_-]{11}$/;

/** Extrai o videoId de qualquer formato comum de URL do YouTube. Retorna null se inválido. */
export function extractYoutubeId(input?: string | null): string | null {
  if (!input) return null;
  const raw = input.trim();
  if (!raw) return null;

  // Já é um ID puro
  if (ID_RE.test(raw)) return raw;

  let url: URL;
  try {
    url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  const parts = url.pathname.split("/").filter(Boolean);

  let candidate: string | null = null;

  if (host === "youtu.be") {
    candidate = parts[0] ?? null;
  } else if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
    if (parts[0] === "watch") candidate = url.searchParams.get("v");
    else if (["embed", "shorts", "v", "live"].includes(parts[0] ?? ""))
      candidate = parts[1] ?? null;
    else candidate = url.searchParams.get("v");
  }

  if (!candidate) return null;
  candidate = candidate.split(/[?&#]/)[0];
  return ID_RE.test(candidate) ? candidate : null;
}

/** URL canônica armazenada no banco (mantém compatibilidade: continua sendo uma URL completa). */
export function normalizeYoutubeUrl(input?: string | null): string | null {
  const id = extractYoutubeId(input);
  return id ? `https://www.youtube.com/watch?v=${id}` : null;
}

/** URL de embed correta para iframe. */
export function toYoutubeEmbedUrl(input?: string | null): string | null {
  const id = extractYoutubeId(input);
  return id ? `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1` : null;
}

/** Capa 16:9 pequena (320x180), sem as faixas pretas de "hqdefault". */
export function youtubeThumbnail(input?: string | null): string | null {
  const id = extractYoutubeId(input);
  return id ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : null;
}

export function youtubeWatchUrl(input?: string | null): string | null {
  const id = extractYoutubeId(input);
  return id ? `https://www.youtube.com/watch?v=${id}` : null;
}
