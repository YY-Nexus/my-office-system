"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { loginSchema } from "@/lib/validations"

type User = {
  id: string
  username: string
  role: string
  name: string
}

type AuthContextType = {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  csrfToken: string
  login: (
    username: string,
    password: string,
    captcha: string,
    generatedCaptcha: string,
  ) => Promise<{ success: boolean; message?: string }>
  logout: () => Promise<void>
  checkAuthStatus: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [csrfToken, setCsrfToken] = useState("")
  const router = useRouter()

  // 检查认证状态
  const checkAuthStatus = async () => {
    try {
      setIsLoading(true)
      const response = await fetch("/api/auth/status")
      const data = await response.json()

      if (response.ok && data.success) {
        setUser(data.user)
        setIsAuthenticated(true)
      } else {
        setUser(null)
        setIsAuthenticated(false)
      }

      // 保存CSRF令牌
      if (data.csrfToken) {
        setCsrfToken(data.csrfToken)
      }
    } catch (error) {
      console.error("认证状态检查失败:", error)
      setUser(null)
      setIsAuthenticated(false)
    } finally {
      setIsLoading(false)
    }
  }

  // 初始加载时检查认证状态
  useEffect(() => {
    checkAuthStatus()
  }, [])

  // 登录函数
  const login = async (username: string, password: string, captcha: string, generatedCaptcha: string) => {
    try {
      setIsLoading(true)

      // 验证输入
      try {
        loginSchema.parse({
          username,
          password,
          captcha,
          generatedCaptcha,
          csrfToken,
        })
      } catch (error) {
        return { success: false, message: "输入验证失败" }
      }

      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username,
          password,
          captcha,
          generatedCaptcha,
          csrfToken,
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setUser(data.user)
        setIsAuthenticated(true)
        return { success: true }
      } else {
        // 更新CSRF令牌（如果有）
        if (data.csrfToken) {
          setCsrfToken(data.csrfToken)
        }
        return { success: false, message: data.message || "登录失败" }
      }
    } catch (error) {
      console.error("登录失败:", error)
      return { success: false, message: "服务器错误" }
    } finally {
      setIsLoading(false)
    }
  }

  // 登出函数
  const logout = async () => {
    try {
      setIsLoading(true)
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ csrfToken }),
      })
      setUser(null)
      setIsAuthenticated(false)
      router.push("/login")
    } catch (error) {
      console.error("登出失败:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated,
        csrfToken,
        login,
        logout,
        checkAuthStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
