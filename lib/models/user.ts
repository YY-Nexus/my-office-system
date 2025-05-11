import { executeQuery } from "@/lib/db"

export interface User {
  id: number
  email: string
  name: string
  role: string
  avatarUrl?: string
  lastLogin?: Date
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface UserWithPermissions extends User {
  permissions: string[]
}

// 获取用户列表
export async function getUsers(page = 1, limit = 10, search?: string) {
  const offset = (page - 1) * limit

  let query = `
    SELECT id, email, name, role, avatar_url, last_login, is_active, created_at, updated_at
    FROM users
  `

  const params: any[] = []

  if (search) {
    query += ` WHERE name ILIKE $1 OR email ILIKE $1`
    params.push(`%${search}%`)
  }

  query += ` ORDER BY id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`
  params.push(limit, offset)

  const users = await executeQuery(query, params)

  // 获取总数
  let countQuery = `SELECT COUNT(*) FROM users`
  if (search) {
    countQuery += ` WHERE name ILIKE $1 OR email ILIKE $1`
  }

  const countResult = await executeQuery(countQuery, search ? [`%${search}%`] : [])
  const total = Number.parseInt(countResult[0].count)

  return {
    users,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

// 根据ID获取用户
export async function getUserById(id: number): Promise<User | null> {
  const users = await executeQuery(
    `SELECT id, email, name, role, avatar_url, last_login, is_active, created_at, updated_at
     FROM users WHERE id = $1`,
    [id],
  )

  return users.length > 0 ? users[0] : null
}

// 根据邮箱获取用户
export async function getUserByEmail(email: string): Promise<User | null> {
  const users = await executeQuery(
    `SELECT id, email, name, role, avatar_url, last_login, is_active, created_at, updated_at
     FROM users WHERE email = $1`,
    [email],
  )

  return users.length > 0 ? users[0] : null
}

// 获取用户及其权限
export async function getUserWithPermissions(id: number): Promise<UserWithPermissions | null> {
  const users = await executeQuery(
    `SELECT u.id, u.email, u.name, u.role, u.avatar_url, u.last_login, u.is_active, u.created_at, u.updated_at,
     ARRAY_AGG(p.name) as permissions
     FROM users u
     LEFT JOIN user_permissions up ON u.id = up.user_id
     LEFT JOIN permissions p ON up.permission_id = p.id
     WHERE u.id = $1
     GROUP BY u.id`,
    [id],
  )

  return users.length > 0 ? users[0] : null
}

// 验证用户凭据
export async function validateUserCredentials(email: string, hashedPassword: string): Promise<User | null> {
  const users = await executeQuery(
    `SELECT id, email, name, role, avatar_url, last_login, is_active, created_at, updated_at
     FROM users 
     WHERE email = $1 AND password = $2 AND is_active = true`,
    [email, hashedPassword],
  )

  return users.length > 0 ? users[0] : null
}

// 更新用户最后登录时间
export async function updateUserLastLogin(id: number): Promise<void> {
  await executeQuery(`UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1`, [id])
}

// 检查用户是否有特定权限
export async function checkUserPermission(userId: number, permissionName: string): Promise<boolean> {
  const result = await executeQuery(
    `SELECT COUNT(*) as count
     FROM user_permissions up
     JOIN permissions p ON up.permission_id = p.id
     WHERE up.user_id = $1 AND p.name = $2`,
    [userId, permissionName],
  )

  return Number.parseInt(result[0].count) > 0
}
