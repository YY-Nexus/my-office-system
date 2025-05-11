import { z } from "zod"

// 用户角色枚举
export const UserRole = z.enum(["admin", "manager", "user"])

// 用户状态枚举
export const UserStatus = z.enum(["active", "inactive", "suspended"])

// 用户创建验证
export const createUserSchema = z.object({
  username: z.string().min(3, "用户名至少需要3个字符").max(50, "用户名不能超过50个字符"),
  password: z
    .string()
    .min(8, "密码至少需要8个字符")
    .max(100, "密码不能超过100个字符")
    .regex(/[A-Z]/, "密码必须包含至少一个大写字母")
    .regex(/[a-z]/, "密码必须包含至少一个小写字母")
    .regex(/[0-9]/, "密码必须包含至少一个数字")
    .regex(/[^A-Za-z0-9]/, "密码必须包含至少一个特殊字符"),
  email: z.string().email("请输入有效的电子邮件地址"),
  name: z.string().min(2, "姓名至少需要2个字符").max(50, "姓名不能超过50个字符"),
  role: UserRole,
  status: UserStatus.optional().default("active"),
  csrfToken: z.string(),
})

// 用户更新验证
export const updateUserSchema = z.object({
  username: z.string().min(3, "用户名至少需要3个字符").max(50, "用户名不能超过50个字符").optional(),
  email: z.string().email("请输入有效的电子邮件地址").optional(),
  name: z.string().min(2, "姓名至少需要2个字符").max(50, "姓名不能超过50个字符").optional(),
  role: UserRole.optional(),
  status: UserStatus.optional(),
  csrfToken: z.string(),
})

// 用户查询验证
export const userQuerySchema = z.object({
  search: z.string().optional(),
  role: UserRole.optional(),
  status: UserStatus.optional(),
  page: z.number().int().positive().optional().default(1),
  limit: z.number().int().positive().optional().default(10),
  sortBy: z.string().optional().default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
})
