import { SignJWT, jwtVerify } from 'jose';

// Helper to hash passwords using Web Crypto API
export async function hashPassword(password: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(password + 'static_salt_for_simplicity'); // In production, generate a random salt per user
    const hash = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hash))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
}

// Generate a JWT for a specific user ID
export async function signJwt(userId: string, secret: string): Promise<string> {
    const secretKey = new TextEncoder().encode(secret || 'default_super_secret_key');

    return new SignJWT({ userId })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime('7d') // Valid for 7 days
        .sign(secretKey);
}

// Verify a JWT and extract the user ID
export async function verifyJwt(token: string, secret: string): Promise<string | null> {
    try {
        const secretKey = new TextEncoder().encode(secret || 'default_super_secret_key');
        const { payload } = await jwtVerify(token, secretKey);
        return payload.userId as string;
    } catch (error) {
        return null;
    }
}
