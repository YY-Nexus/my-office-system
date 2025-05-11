import { env } from "./env"
import { createPool } from "@vercel/postgres"
import { drizzle } from "drizzle-orm/vercel-postgres"

// 创建数据库连接池
export const pool = createPool({
  connectionString: env.DATABASE_URL,
  max: 10,
})

// 创建Drizzle ORM实例
export const db = drizzle(pool)

// 数据库健康检查
export async function checkDatabaseConnection() {
  try {
    const client = await pool.connect()
    await client.query("SELECT 1")
    client.release()
    console.log("✅ 数据库连接成功")
    return true
  } catch (error) {
    console.error("❌ 数据库连接失败:", error)
    return false
  }
}

// 执行原始SQL查询
export async function executeQuery(query: string, params: any[] = []) {
  try {
    const client = await pool.connect()
    const result = await client.query(query, params)
    client.release()
    return result.rows
  } catch (error) {
    console.error("查询执行失败:", error)
    throw error
  }
}

// 记录系统日志
export async function logActivity(
  userId: number | null,
  action: string,
  details?: string,
  ipAddress?: string,
  userAgent?: string,
) {
  try {
    await executeQuery(
      `INSERT INTO logs (user_id, action, details, ip_address, user_agent) 
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, action, details || null, ipAddress || null, userAgent || null],
    )
  } catch (error) {
    console.error("日志记录失败:", error)
  }
}
