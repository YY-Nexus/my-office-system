import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { verifyPassword } from "@/lib/password"
import { createToken } from "@/lib/auth"
import { validateInput, loginSchema } from "@/lib/validations"
import { validateCsrfToken } from "@/lib/csrf"
import { Logger } from "@/lib/logger"
import { LogType } from "@/models/log"

// 在实际应用中，这些信息应该存储在数据库中
// 这里仅作为示例，密码已经过哈希处理
const USERS = [
  {
    id: "1",
    username: "admin",
    // 使用bcrypt哈希的"My151001"密码
    password: "$2a$10$XQtJ5vMq5XB8xv5P.oX9O.LQvX9jI5zH0zqS1Yf.gR0TJoZ3dUEPe",
    role: "admin",
    name: "管理员",
  },
  {
    id: "2",
    username: "user",
    // 使用bcrypt哈希的"password123"密码
    password: "$2a$10$8FPsrR9/qV.YGa.l.O4sVeOl/NJxdj1lHcLJIKlbmwU6xNOCcbiQa",
    role: "user",
    name: "普通用户",
  },
]

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const ip = req.headers.get("x-forwarded-for") || "unknown"
    const userAgent = req.headers.get("user-agent") || "unknown"

    // 验证CSRF令牌
    if (!validateCsrfToken(body.csrfToken)) {
      await Logger.warn(LogType.AUTH, "登录失败: CSRF令牌无效", {
        ip,
        userAgent,
        username: body.username,
      })
      return NextResponse.json({ success: false, message: "无效的请求" }, { status: 403 })
    }

    // 验证输入数据
    const validationResult = await validateInput(loginSchema, body)
    if (!validationResult.success) {
      const errors = validationResult.errors?.errors.map((err) => `${err.path.join(".")}: ${err.message}`).join(", ")
      await Logger.warn(LogType.AUTH, `登录失败: 输入验证失败 - ${errors}`, {
        ip,
        userAgent,
        username: body.username,
      })
      return NextResponse.json({ success: false, message: `输入验证失败: ${errors}` }, { status: 400 })
    }

    const { username, password, captcha, generatedCaptcha } = validationResult.data

    // 验证码检查
    if (captcha && generatedCaptcha && captcha.toLowerCase() !== generatedCaptcha.toLowerCase()) {
      await Logger.warn(LogType.AUTH, "登录失败: 验证码错误", {
        ip,
        userAgent,
        username,
      })
      return NextResponse.json({ success: false, message: "验证码错误" }, { status: 400 })
    }

    // 查找用户
    const user = USERS.find((u) => u.username === username)

    if (!user) {
      await Logger.warn(LogType.AUTH, "登录失败: 用户不存在", {
        ip,
        userAgent,
        username,
      })
      return NextResponse.json({ success: false, message: "用户名或密码错误" }, { status: 401 })
    }

    // 验证密码
    const isPasswordValid = await verifyPassword(password, user.password)
    if (!isPasswordValid) {
      await Logger.warn(LogType.AUTH, "登录失败: 密码错误", {
        ip,
        userAgent,
        username,
        userId: user.id,
      })
      return NextResponse.json({ success: false, message: "用户名或密码错误" }, { status: 401 })
    }

    // 创建JWT令牌
    const token = await createToken({
      id: user.id,
      username: user.username,
      role: user.role,
      name: user.name,
    })

    // 设置HTTP-only cookie
    cookies().set({
      name: "auth_token",
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60 * 8, // 8小时
      path: "/",
    })

    // 记录成功登录
    await Logger.info(LogType.AUTH, "登录成功", {
      ip,
      userAgent,
      username,
      userId: user.id,
    })

    // 返回成功响应（不包含令牌，因为它已经在cookie中）
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        name: user.name,
      },
    })
  } catch (error) {
    console.error("登录错误:", error)
    await Logger.error(LogType.AUTH, "登录错误", error, {
      ip: req.headers.get("x-forwarded-for") || "unknown",
      userAgent: req.headers.get("user-agent") || "unknown",
    })
    return NextResponse.json({ success: false, message: "服务器错误" }, { status: 500 })
  }
}
