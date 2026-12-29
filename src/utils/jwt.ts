// src/utils/jwt.ts
export function isJwtExpired(token: string): boolean {
  try {
    const [, payload] = token.split('.');
    const decoded = JSON.parse(atob(payload));
    const exp = decoded.exp * 1000;
    return Date.now() > exp;
  } catch {
    return true; // invalid token = treat as expired
  }
}

/** The tenant a token acts in (`cid`), or the account itself when it acts in its home tenant. */
export function selectedTenantOf(token: string): string {
  try {
    const { sub, cid } = JSON.parse(atob(token.split('.')[1]));
    return `${sub}:${cid ?? ''}`;
  } catch {
    return token;
  }
}
