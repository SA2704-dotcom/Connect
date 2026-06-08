/**
 * Basic Client-Side Encryption Utility for Chat Messages.
 * In a true E2EE system, this key would be derived via Diffie-Hellman Key Exchange per conversation.
 * For this MVP, we use a shared derived key to ensure messages are encrypted BEFORE leaving the device
 * and are stored as ciphertext in the Supabase database.
 */

// A fixed salt/password for MVP to derive the AES key
const SECRET_PASSPHRASE = 'connect-sphere-ultimate-security-key-2024'

// Helper to derive a CryptoKey from a passphrase
async function deriveKey(): Promise<CryptoKey> {
  const enc = new TextEncoder()
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(SECRET_PASSPHRASE),
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  )
  
  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: enc.encode('secure-chat-salt'),
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  )
}

// Convert ArrayBuffer to Hex String for DB storage
function buf2hex(buffer: ArrayBuffer) {
  return Array.prototype.map.call(new Uint8Array(buffer), x => ('00' + x.toString(16)).slice(-2)).join('')
}

// Convert Hex String back to ArrayBuffer
function hex2buf(hexString: string) {
  const bytes = new Uint8Array(Math.ceil(hexString.length / 2))
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hexString.substr(i * 2, 2), 16)
  }
  return bytes.buffer
}

export async function encryptMessage(text: string): Promise<string> {
  if (!text) return ''
  try {
    const key = await deriveKey()
    const iv = window.crypto.getRandomValues(new Uint8Array(12))
    const encodedText = new TextEncoder().encode(text)
    
    const cipherBuffer = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      encodedText
    )
    
    // Return iv + ciphertext as hex
    const ivHex = buf2hex(iv.buffer)
    const cipherHex = buf2hex(cipherBuffer)
    return `${ivHex}:${cipherHex}`
  } catch (err) {
    console.error('Encryption failed', err)
    return text // Fallback for MVP if crypto fails
  }
}

export async function decryptMessage(cipherTextRaw: string): Promise<string> {
  if (!cipherTextRaw || !cipherTextRaw.includes(':')) return cipherTextRaw
  
  try {
    const key = await deriveKey()
    const [ivHex, cipherHex] = cipherTextRaw.split(':')
    const iv = hex2buf(ivHex)
    const cipherBuffer = hex2buf(cipherHex)
    
    const decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: new Uint8Array(iv) },
      key,
      cipherBuffer
    )
    
    return new TextDecoder().decode(decryptedBuffer)
  } catch (err) {
    console.error('Decryption failed', err)
    return '🔒 [Encrypted Message Unreadable]'
  }
}
