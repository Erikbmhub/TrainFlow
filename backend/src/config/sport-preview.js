export function isSportPreviewEnabled() {
  return process.env.NODE_ENV === "development" && process.env.SPORT_V2_PREVIEW_LOCAL === "1";
}

export function isLoopbackHost(host) {
  return ["localhost", "127.0.0.1", "[::1]"].includes(host);
}
