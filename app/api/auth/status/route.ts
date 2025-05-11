import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { verifyToken } from "@/lib/auth"
import { generateCsrfToken } from "@/lib/csrf"
import { validateEnv } from "@/lib/env"

// 确保环境变量已验证
validateEnv()

export async function GET() {
  try {
    // 获取认证cookie
    const token = cookies().get("auth_token")?.value

    if (!token) {
      // 生成新的CSRF令牌
      const csrfToken = generateCsrfToken()
      return NextResponse.json(
        {
          success: false,
          message: "未认证",
          csrfToken,
        },
        { status: 401 },
      )
    }

    // 验证令牌
    try {
      const payload = await verifyToken(token)

      // 生成新的CSRF令牌
      const csrfToken = generateCsrfToken()

      return NextResponse.json({
        success: true,
        user: payload,
        csrfToken,
      })
    } catch (error) {
      // 令牌无效或已过期
      cookies().set({
        name: "auth_token",
        value: "",
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 0,
        path: "/",
      })

      // 生成新的CSRF令牌
      const csrfToken = generateCsrfToken()

      return NextResponse.json(
        {
          success: false,
          message: "会话已过期",
          csrfToken,
        },
        { status: 401 },
      )
    }
  } catch (error) {
    console.error("状态检查错误:", error)
    return NextResponse.json({ success: false, message: "服务器错误" }, { status: 500 })
  }
}
