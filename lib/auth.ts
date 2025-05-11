import * as jose from "jose"
import { env } from "./env"

// 用于JWT签名的密钥
export const JWT_SECRET = new TextEncoder().encode(env.JWT_SECRET)

// 使用Web Crypto API进行密码哈希
export async function hashPassword(password: string): Promise<string> {
  // 在服务器端使用更安全的方法
  if (typeof window === "undefined") {
    // 创建一个随机盐值
    const salt = crypto.getRandomValues(new Uint8Array(16))
    // 使用PBKDF2派生密钥
    const keyBuffer = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      { name: "PBKDF2" },
      false,
      ["deriveBits", "deriveKey"],
    )

    const derivedKey = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt,
        iterations: 100000,
        hash: "SHA-256",
      },
      keyBuffer,
      256,
    )

    // 将盐和派生密钥合并并编码为base64
    const combined = new Uint8Array(salt.length + derivedKey.byteLength)
    combined.set(salt)
    combined.set(new Uint8Array(derivedKey), salt.length)

    return btoa(String.fromCharCode(...combined))
  } else {
    throw new Error("密码哈希应该只在服务器端执行")
  }
}

// 验证密码
export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  if (typeof window === "undefined") {
    try {
      // 解码存储的哈希
      const combined = Uint8Array.from(atob(hashedPassword), (c) => c.charCodeAt(0))

      // 提取盐值（前16字节）
      const salt = combined.slice(0, 16)
      // 提取存储的派生密钥
      const storedKey = combined.slice(16)

      // 使用相同的参数重新计算密钥
      const keyBuffer = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(password),
        { name: "PBKDF2" },
        false,
        ["deriveBits", "deriveKey"],
      )

      const derivedKey = await crypto.subtle.deriveBits(
        {
          name: "PBKDF2",
          salt,
          iterations: 100000,
          hash: "SHA-256",
        },
        keyBuffer,
        256,
      )

      // 比较派生密钥
      const newKey = new Uint8Array(derivedKey)

      if (storedKey.length !== newKey.length) {
        return false
      }

      // 时间恒定比较
      let result = 0
      for (let i = 0; i < storedKey.length; i++) {
        result |= storedKey[i] ^ newKey[i]
      }

      return result === 0
    } catch (error) {
      console.error("密码验证失败:", error)
      return false
    }
  } else {
    throw new Error("密码验证应该只在服务器端执行")
  }
}

// 创建JWT令牌
export async function createToken(payload: any): Promise<string> {
  return new jose.SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(JWT_SECRET)
}

// 验证JWT令牌
export async function verifyToken(token: string): Promise<any> {
  const { payload } = await jose.jwtVerify(token, JWT_SECRET)
  return payload
}
