import { SignJWT, jwtVerify } from 'jose';

// Helper to convert ArrayBuffer/Uint8Array to hex string
function toHex(buffer: ArrayBuffer | Uint8Array): string {
  return Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// Helper to convert hex string to Uint8Array
function fromHex(hex: string): Uint8Array {
  return new Uint8Array(hex.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16)));
}

// --- Password Hashing (PBKDF2) ---
// Using Web Crypto API for Cloudflare Workers compatibility

export async function hashPassword(password: string): Promise<string> {
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  );
  
  const hash = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    key,
    256
  );

  // Return formatted string: iterations.salt(hex).hash(hex)
  const saltHex = toHex(salt);
  const hashHex = toHex(hash);
  return `100000.${saltHex}.${hashHex}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [iterations, saltHex, hashHex] = storedHash.split('.');
  const salt = fromHex(saltHex);
  const enc = new TextEncoder();
  
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  );

  const hash = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: parseInt(iterations),
      hash: 'SHA-256',
    },
    key,
    256
  );

  const calculatedHashHex = toHex(hash);
  return calculatedHashHex === hashHex;
}

// --- Encryption (AES-GCM) ---

async function getEncryptionKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: enc.encode('organic-encryption-salt'), // Fixed salt for deterministic key derivation from secret
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encrypt(text: string, secret: string): Promise<string> {
  const key = await getEncryptionKey(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(text);

  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );

  // Return: iv(hex).ciphertext(hex)
  return `${toHex(iv)}.${toHex(encrypted)}`;
}

export async function decrypt(cipherText: string, secret: string): Promise<string> {
  const [ivHex, dataHex] = cipherText.split('.');
  if (!ivHex || !dataHex) throw new Error('Invalid cipher format');

  const key = await getEncryptionKey(secret);
  const iv = fromHex(ivHex);
  const data = fromHex(dataHex);

  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    data
  );

  return new TextDecoder().decode(decrypted);
}

// --- JWT ---

export async function signSessionToken(payload: any, secret: string): Promise<string> {
  const encodedSecret = new TextEncoder().encode(secret);
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(encodedSecret);
}

export async function verifySessionToken(token: string, secret: string): Promise<any> {
  const encodedSecret = new TextEncoder().encode(secret);
  try {
    const { payload } = await jwtVerify(token, encodedSecret);
    return payload;
  } catch (e) {
    return null;
  }
}
