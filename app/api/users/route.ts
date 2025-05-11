import { type NextRequest, NextResponse } from "next/server"
import { withPermission } from "@/lib/permission-decorator"
import { validateInput, userQuerySchema } from "@/lib/validations"

// 模拟用户数据
const USERS = [
  {
    id: "1",
    username: "admin",
    email: "admin@example.com",
    name: "管理员",
    role: "admin",
    status: "active",
    createdAt: new Date("2023-01-01"),
    updatedAt: new Date("2023-01-01"),
    lastLogin: new Date("2023-06-01"),
  },
  {
    id: "2",
    username: "user",
    email: "user@example.com",
    name: "普通用户",
    role: "user",
    status: "active",
    createdAt: new Date("2023-02-01"),
    updatedAt: new Date("2023-02-01"),
    lastLogin: new Date("2023-06-02"),
  },
  {
    id: "3",
    username: "manager",
    email: "manager@example.com",
    name: "经理",
    role: "manager",
    status: "active",
    createdAt: new Date("2023-03-01"),
    updatedAt: new Date("2023-03-01"),
    lastLogin: new Date("2023-06-03"),
  },
]

// 获取用户列表（需要用户查看权限）
async function getUsers(req: NextRequest) {
  try {
    // 获取查询参数
    const { searchParams } = new URL(req.url)
    const queryParams = Object.fromEntries(searchParams.entries())

    // 验证查询参数
    const validationResult = await validateInput(userQuerySchema, {
      ...queryParams,
      page: queryParams.page ? Number.parseInt(queryParams.page) : undefined,
      limit: queryParams.limit ? Number.parseInt(queryParams.limit) : undefined,
    })

    if (!validationResult.success) {
      const errors = validationResult.errors?.errors.map((err) => `${err.path.join(".")}: ${err.message}`).join(", ")
      return NextResponse.json({ success: false, message: `输入验证失败: ${errors}` }, { status: 400 })
    }

    const { search, role, status, page, limit, sortBy, sortOrder } = validationResult.data

    // 筛选用户
    let filteredUsers = [...USERS]

    if (search) {
      const searchLower = search.toLowerCase()
      filteredUsers = filteredUsers.filter(
        (user) =>
          user.username.toLowerCase().includes(searchLower) ||
          user.name.toLowerCase().includes(searchLower) ||
          user.email.toLowerCase().includes(searchLower),
      )
    }

    if (role) {
      filteredUsers = filteredUsers.filter((user) => user.role === role)
    }

    if (status) {
      filteredUsers = filteredUsers.filter((user) => user.status === status)
    }

    // 排序
    filteredUsers.sort((a, b) => {
      if (sortBy === "createdAt" || sortBy === "updatedAt" || sortBy === "lastLogin") {
        return sortOrder === "asc"
          ? new Date(a[sortBy]).getTime() - new Date(b[sortBy]).getTime()
          : new Date(b[sortBy]).getTime() - new Date(a[sortBy]).getTime()
      }

      return sortOrder === "asc"
        ? String(a[sortBy]).localeCompare(String(b[sortBy]))
        : String(b[sortBy]).localeCompare(String(a[sortBy]))
    })

    // 分页
    const total = filteredUsers.length
    const startIndex = (page - 1) * limit
    const endIndex = startIndex + limit
    const paginatedUsers = filteredUsers.slice(startIndex, endIndex)

    return NextResponse.json({
      success: true,
      data: paginatedUsers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error("获取用户列表错误:", error)
    return NextResponse.json({ success: false, message: "服务器错误" }, { status: 500 })
  }
}

// 导出带权限控制的处理程序
export const GET = (req: NextRequest) => withPermission(getUsers, "user:read")(req)

// 创建用户（需要用户管理权限）
async function createUser(req: NextRequest) {
  // 实现创建用户的逻辑
  return NextResponse.json({ success: true, message: "创建用户功能尚未实现" })
}

export const POST = (req: NextRequest) => withPermission(createUser, "user:manage")(req)
