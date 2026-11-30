import type { Ad, RawAd } from '../schemas/game-api'

const base64 = (text: string) => Buffer.from(text, 'base64').toString('utf8')

const rot13 = (text: string) =>
  text.replace(/[a-z]/gi, (char) => {
    const start = char <= 'Z' ? 65 : 97

    return String.fromCharCode(((char.charCodeAt(0) - start + 13) % 26) + start)
  })

const decoders: Record<number, (text: string) => string> = { 1: base64, 2: rot13 }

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
