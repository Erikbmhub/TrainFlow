const loopbackHosts = ["localhost", "127.0.0.1", "[::1]"];

function isLocalPreviewEnabled(): boolean {
  if (!import.meta.env.DEV || import.meta.env.VITE_SPORT_V2_PREVIEW_LOCAL !== "1" ||
    !loopbackHosts.includes(window.location.hostname)) return false;

  try {
    const apiUrl = new URL(import.meta.env.VITE_API_URL || "/api", window.location.origin);
    return ["http:", "https:"].includes(apiUrl.protocol) && loopbackHosts.includes(apiUrl.hostname);
  } catch {
    return false;
  }
}

export const sportPreviewLocalEnabled = isLocalPreviewEnabled();
export const sportPreviewPath = "/preview/v2";
