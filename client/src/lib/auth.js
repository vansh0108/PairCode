const AUTH_STORAGE_KEY = "paircode.auth";

function getAuthStorage() {
  if (typeof window === "undefined") {
    return null;
  }

  window.localStorage.removeItem(AUTH_STORAGE_KEY);
  return window.sessionStorage;
}

function safeParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function getStoredAuthSession() {
  if (typeof window === "undefined") {
    return null;
  }

  const rawValue = getAuthStorage()?.getItem(AUTH_STORAGE_KEY);
  return rawValue ? safeParse(rawValue) : null;
}

function setStoredAuthSession(session) {
  if (typeof window === "undefined") {
    return;
  }

  getAuthStorage()?.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
}

function clearStoredAuthSession() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(AUTH_STORAGE_KEY);
  window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
}

function clearBrowserCookies() {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie.split(";").forEach((cookie) => {
    const separatorIndex = cookie.indexOf("=");
    const cookieName = (separatorIndex >= 0 ? cookie.slice(0, separatorIndex) : cookie).trim();

    if (!cookieName) {
      return;
    }

    document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${window.location.hostname}`;
  });
}

function clearBrowserAuthState() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.clear();
  window.sessionStorage.clear();
  clearBrowserCookies();
}

function getStoredAuthenticatedEmail() {
  return getStoredAuthSession()?.user?.email ?? "";
}

function getStoredAuthProvider() {
  return getStoredAuthSession()?.provider ?? "password";
}

export {
  AUTH_STORAGE_KEY,
  clearBrowserAuthState,
  clearStoredAuthSession,
  getStoredAuthProvider,
  getStoredAuthSession,
  getStoredAuthenticatedEmail,
  setStoredAuthSession
};
