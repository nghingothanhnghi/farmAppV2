// src/utils/landingPath.ts
// First page after signing in: the first business module the organisation has enabled.
// Only pages without a permission guard are listed, so every member can open them.
const LANDING_PAGES: ReadonlyArray<readonly [module: string, path: string]> = [
  ['product', '/dashboard/products'],
  ['hydro', '/hydroponic-system'],
  ['billiard', '/billiard'],
  ['cms', '/dashboard/cms'],
  ['android', '/devices-controller'],
  ['camera', '/ar-detection'],
  ['jackpot', '/jackpot'],
  ['data_pipeline', '/migrate'],
];

/** No business module at all: the organisation page is open to everyone. */
export const getLandingPath = (hasModule: (module: string) => boolean): string =>
  LANDING_PAGES.find(([module]) => hasModule(module))?.[1] ?? '/tenant';
