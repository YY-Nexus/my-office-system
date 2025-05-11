import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// 简化的中间件，避免使用不兼容的Node.js模块
export function middleware(request: NextRequest) {
  // 获取请求路径
  const path = request.nextUrl.pathname

  // 检查是否已认证
  const isAuthenticated = request.cookies.has("auth_token")

  // 公开路径，无需认证
  const publicPaths = ["/login", "/api/auth/login", "/api/auth/register", "/api/auth/status", "/api/auth/verify-env"]
  const isPublicPath = publicPaths.some((pp) => path === pp || path.startsWith(`${pp}/`))

  // 如果未认证且不是公开路径，重定向到登录页面
  if (!isAuthenticated && !isPublicPath) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  // 如果已认证且访问登录页面，重定向到首页
  if (isAuthenticated && path === "/login") {
    return NextResponse.redirect(new URL("/", request.url))
  }

  return NextResponse.next()
}

// 配置匹配的路径
export const config = {
  matcher: [
    /*
     * 匹配所有路径，除了:
     * 1. 静态文件 (如 /favicon.ico, /images/*)
     * 2. 公共资源 (如 /fonts/*)
     */
    "/((?!_next/static|_next/image|favicon.ico|images|fonts).*)",
  ],
}
