import 'server-only'

export function studioScope(): 'preview' | 'production' {
  // Les développeurs et les aperçus Vercel travaillent sur les mêmes données d’essai.
  return process.env.VERCEL_ENV === 'production' &&
    (!process.env.VERCEL_TARGET_ENV || process.env.VERCEL_TARGET_ENV === 'production')
    ? 'production' : 'preview'
}
