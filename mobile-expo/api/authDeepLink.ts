export type EmailAuthLink =
  | { action: 'verify'; token: string }
  | { action: 'reset'; token: string };

const routeActions: Record<string, EmailAuthLink['action']> = {
  verify: 'verify',
  'verify-email': 'verify',
  'email-verification': 'verify',
  reset: 'reset',
  'reset-password': 'reset',
  'password-reset': 'reset',
};

/** Recognizes only email-auth routes and never stores or logs the opaque token. */
export function parseEmailAuthLink(rawUrl: string): EmailAuthLink | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }

  const path = [url.hostname, ...url.pathname.split('/')]
    .map(part => part.toLowerCase())
    .filter(Boolean);
  const action = [...path].reverse().find(part => routeActions[part]);
  if (!action) return null;

  // Web sends /verify-email#token=... and /reset-password#token=....
  // Also retain support for fragments containing a route followed by a query.
  const hashQuery = url.hash.includes('?') ? url.hash.slice(url.hash.indexOf('?') + 1) : url.hash.slice(1);
  const parameters = new URLSearchParams(url.search);
  const hashParameters = new URLSearchParams(hashQuery);
  const token = parameters.get('token')
    ?? parameters.get('verificationToken')
    ?? parameters.get('resetToken')
    ?? hashParameters.get('token')
    ?? hashParameters.get('verificationToken')
    ?? hashParameters.get('resetToken');
  if (!token || token.length > 2048 || /[\r\n]/.test(token)) return null;

  return { action: routeActions[action], token };
}
