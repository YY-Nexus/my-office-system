import { cookies } from "next/headers"

// CSRF令牌有效期（1小时）
const CSRF_TOKEN_TTL = 60 * 60 * 1000

// 生成CSRF令牌
export function generateCsrfToken(): string {
  // 使用Web Crypto API生成随机值
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  const token = Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join("")

  const expires = Date.now() + CSRF_TOKEN_TTL

  // 存储令牌哈希和过期时间
  const tokenHash = hashToken(token)
  cookies().set({
    name: "csrf_token",
    value: `${tokenHash}:${expires}`,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
  })

  return token
}

// 验证CSRF令牌
export function validateCsrfToken(token: string): boolean {
  if (!token) return false

  const storedToken = cookies().get("csrf_token")?.value

  if (!storedToken) {
    return false
  }

  const [storedHash, expiresStr] = storedToken.split(":")
  const expires = Number.parseInt(expiresStr, 10)

  // 检查令牌是否过期
  if (Date.now() > expires) {
    return false
  }

  // 验证令牌哈希
  const tokenHash = hashToken(token)
  return tokenHash === storedHash
}

// 哈希令牌 - 使用Web Crypto API
async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(token)
  const hashBuffer = await crypto.subtle.digest("SHA-256", data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")
}
