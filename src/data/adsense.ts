// Verification only. The browser never needs an ad loader or a display unit.
export const publisher =
  import.meta.env.PROD && import.meta.env.VERCEL_ENV === "production"
    ? "pub-3170956588756972"
    : undefined;
