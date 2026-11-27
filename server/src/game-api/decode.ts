import type { Ad, RawAd } from './schemas'

const base64 = (text: string) => Buffer.from(text, 'base64').toString('utf8')

const rot13 = (text: string) =>
  text.replace(/[a-z]/gi, (char) => {
    const start = char <= 'Z' ? 65 : 97

    return String.fromCharCode(((char.charCodeAt(0) - start + 13) % 26) + start)
  })

// 1 is verified against the live API; 2 is assumed ROT13 from a ROT13 label seen once.
const decoders: Record<number, (text: string) => string> = { 1: base64, 2: rot13 }

/** Returns the ad in plain text, or null when the encryption is unknown and the ad cannot be solved. */
export function decodeAd({ encrypted, ...ad }: RawAd): Ad | null {
  if (encrypted === null) {
    return ad
  }

  const decode = decoders[encrypted]

  if (!decode) {
    return null
  }

  return {
    ...ad,
    adId: decode(ad.adId),
    message: decode(ad.message),
    probability: decode(ad.probability),
  }
}
