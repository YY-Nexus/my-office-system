// 环境变量配置
export const env = {
  JWT_SECRET: process.env.JWT_SECRET || "fallback-secret-key-for-development-only",
  NODE_ENV: process.env.NODE_ENV || "development",
  // 添加其他环境变量
}

// 验证环境变量
export function validateEnv() {
  if (env.NODE_ENV === "production" && env.JWT_SECRET === "fallback-secret-key-for-development-only") {
    console.warn("警告: 在生产环境中使用了默认JWT密钥。请设置JWT_SECRET环境变量。")
  }
}
