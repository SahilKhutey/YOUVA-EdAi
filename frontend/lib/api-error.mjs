/** Shared pure helpers for API error parsing and 401 handling (dependency-free for Node tests). */

/**
 * Extracts a safe, user-facing error message from an Axios-like error object.
 * @param {unknown} err
 * @param {string} fallback
 * @returns {string}
 */
export function getApiErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  const data = /** @type {{ response?: { data?: { message?: string | string[]; errors?: string[] } } } | null | undefined} */ (err)?.response?.data;
  if (!data) {
    if (err && typeof err === "object" && "code" in err && err.code === "ECONNABORTED") {
      return "The request timed out. Please check your connection and try again.";
    }
    return fallback;
  }
  const base = Array.isArray(data.message) ? data.message.join(" ") : data.message;
  if (Array.isArray(data.errors) && data.errors.length > 0) {
    return `${base || fallback} ${data.errors.join(" · ")}`;
  }
  return typeof base === "string" && base.trim() ? base : fallback;
}

/**
 * Returns true if a 401 response should trigger session expiration (skipping login/register calls).
 * @param {number | undefined} status
 * @param {string | undefined} url
 */
export function shouldExpireSession(status, url) {
  if (status !== 401) return false;
  const path = String(url ?? "").toLowerCase();
  if (path.includes("/auth/login") || path.includes("/auth/register")) return false;
  return true;
}
