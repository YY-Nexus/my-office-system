import { type NextRequest, NextResponse } from "next/server"
import { withPermission } from "@/lib/permission-decorator"
import { z } from "zod"
import { validateInput } from "@/lib/validations"
import { LogLevel, LogType } from "@/models/log"
import fs from "fs"
import path from "path"
import { promisify } from "util"

// 将 fs 函数转换为 Promise 版本
const readdir = promisify(fs.readdir)
const readFile = promisify(fs.readFile)

// 日志目录
const LOG_DIR = path.join(process.cwd(), "logs")

// 日志查询验证模式
const logQuerySchema = z.object({
  level: z.enum([LogLevel.DEBUG, LogLevel.INFO, LogLevel.WARN, LogLevel.ERROR]).optional(),
  type: z.enum([LogType.AUTH, LogType.USER, LogType.CUSTOMER, LogType.TASK, LogType.SYSTEM]).optional(),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式必须为YYYY-MM-DD")
    .optional(),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式必须为YYYY-MM-DD")
    .optional(),
  search: z.string().optional(),
  userId: z.string().optional(),
  page: z.number().int().positive().optional().default(1),
  limit: z.number().int().positive().optional().default(50),
  sortBy: z.string().optional().default("timestamp"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
})

// 获取日志列表（需要日志查看权限）
async function getLogs(req: NextRequest) {
  try {
    // 获取查询参数
    const { searchParams } = new URL(req.url)
    const queryParams = Object.fromEntries(searchParams.entries())

    // 验证查询参数
    const validationResult = await validateInput(logQuerySchema, {
      ...queryParams,
      page: queryParams.page ? Number.parseInt(queryParams.page) : undefined,
      limit: queryParams.limit ? Number.parseInt(queryParams.limit) : undefined,
    })

    if (!validationResult.success) {
      const errors = validationResult.errors?.errors.map((err) => `${err.path.join(".")}: ${err.message}`).join(", ")
      return NextResponse.json({ success: false, message: `输入验证失败: ${errors}` }, { status: 400 })
    }

    const { level, type, startDate, endDate, search, userId, page, limit, sortBy, sortOrder } = validationResult.data

    // 确保日志目录存在
    if (!fs.existsSync(LOG_DIR)) {
      return NextResponse.json({
        success: true,
        data: [],
        pagination: {
          page,
          limit,
          total: 0,
          totalPages: 0,
        },
      })
    }

    // 获取日志文件列表
    let logFiles = await readdir(LOG_DIR)

    // 根据日志级别筛选
    if (level) {
      logFiles = logFiles.filter((file) => file.endsWith(`_${level}.log`))
    }

    // 根据日期范围筛选
    if (startDate || endDate) {
      logFiles = logFiles.filter((file) => {
        const fileDate = file.split("_")[0]
        if (startDate && fileDate < startDate) return false
        if (endDate && fileDate > endDate) return false
        return true
      })
    }

    // 按日期排序
    logFiles.sort((a, b) => {
      const dateA = a.split("_")[0]
      const dateB = b.split("_")[0]
      return sortOrder === "asc" ? dateA.localeCompare(dateB) : dateB.localeCompare(dateA)
    })

    // 读取日志内容
    let allLogs: any[] = []

    for (const file of logFiles) {
      const filePath = path.join(LOG_DIR, file)
      const content = await readFile(filePath, "utf8")

      // 解析每一行为一个日志条目
      const logs = content
        .split("\n")
        .filter((line) => line.trim())
        .map((line) => {
          try {
            return JSON.parse(line)
          } catch (error) {
            console.error(`解析日志行失败: ${line}`, error)
            return null
          }
        })
        .filter((log) => log !== null)

      allLogs = [...allLogs, ...logs]
    }

    // 应用筛选条件
    if (type) {
      allLogs = allLogs.filter((log) => log.type === type)
    }

    if (search) {
      const searchLower = search.toLowerCase()
      allLogs = allLogs.filter(
        (log) =>
          log.message.toLowerCase().includes(searchLower) ||
          (log.username && log.username.toLowerCase().includes(searchLower)),
      )
    }

    if (userId) {
      allLogs = allLogs.filter((log) => log.userId === userId)
    }

    // 排序
    if (sortBy !== "timestamp") {
      allLogs.sort((a, b) => {
        if (!a[sortBy]) return 1
        if (!b[sortBy]) return -1
        return sortOrder === "asc" ? a[sortBy].localeCompare(b[sortBy]) : b[sortBy].localeCompare(a[sortBy])
      })
    }

    // 计算总数
    const total = allLogs.length

    // 分页
    const startIndex = (page - 1) * limit
    const endIndex = startIndex + limit
    const paginatedLogs = allLogs.slice(startIndex, endIndex)

    // 为每个日志条目添加唯一ID
    const logsWithId = paginatedLogs.map((log, index) => ({
      id: `${log.timestamp}-${index}`,
      ...log,
    }))

    return NextResponse.json({
      success: true,
      data: logsWithId,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error("获取日志列表错误:", error)
    return NextResponse.json({ success: false, message: "服务器错误" }, { status: 500 })
  }
}

// 导出带权限控制的处理程序
export const GET = (req: NextRequest) => withPermission(getLogs, "log:read")(req)
