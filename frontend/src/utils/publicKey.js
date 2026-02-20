import { PublicKey } from '@solana/web3.js'

export const isValidPublicKey = (address) => {
  try {
    new PublicKey(address)
    return true
  } catch {
    return false
  }
}

export const createPublicKey = (address) => {
  try {
    return new PublicKey(address)
  } catch (error) {
    throw new Error(`Invalid public key: ${address}`)
  }
}

export const publicKeyToString = (publicKey) => {
  return publicKey.toString()
}
