export function readCookies() {
  try {
    return document.cookie;
  } catch {
    return "";
  }
}

export function writeCookie(cookie: string) {
  try {
    document.cookie = cookie;
  } catch {
    return;
  }
}
