/** Normalize lesson video URLs (YouTube, Vimeo, bare domains) before persistence. */
export function extractYouTubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return m ? m[1] : /^[a-zA-Z0-9_-]{11}$/.test(url) ? url : null;
}

function toVimeoEmbedUrl(raw: string): string | null {
  const m = raw.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return m?.[1] ? `https://player.vimeo.com/video/${m[1]}` : null;
}

/** Strip accidental "Title https://…" lesson fields down to a playable URL. */
function sanitizeExternalVideoInput(raw: string | null | undefined): string {
  const input = String(raw || '').trim();
  if (!input) return '';

  const ytId = extractYouTubeId(input);
  if (ytId) return `https://www.youtube.com/watch?v=${ytId}`;

  const absolute = input.match(/https?:\/\/[^\s<>"']+/i)?.[0];
  if (absolute) return absolute.replace(/[),.]+$/g, '');

  return input;
}

export function normalizeLessonVideoUrl(raw: string | null | undefined): string | undefined {
  const url = sanitizeExternalVideoInput(raw);
  if (!url) return undefined;
  const ytId = extractYouTubeId(url);
  if (ytId) return `https://www.youtube.com/watch?v=${ytId}`;
  const vimeo = toVimeoEmbedUrl(url);
  if (vimeo) return vimeo;
  if (!/^https?:\/\//i.test(url) && /^[\w.-]+\.[a-z]{2,}/i.test(url)) {
    return `https://${url}`;
  }
  return url;
}
