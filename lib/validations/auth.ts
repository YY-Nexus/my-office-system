import { z } from "zod"

// 登录表单验证
export const loginSchema = z.object({
  username: z.string().min(3, "用户名至少需要3个字符").max(50, "用户名不能超过50个字符"),
  password: z.string().min(6, "密码至少需要6个字符").max(100, "密码不能超过100个字符"),
  captcha: z.string().min(4, "验证码必须是4个字符").max(4, "验证码必须是4个字符").optional(),
  generatedCaptcha: z.string().optional(),
  csrfToken: z.string(),
})

// 用户注册表单验证
export const registerSchema = z
  .object({
    username: z.string().min(3, "用户名至少需要3个字符").max(50, "用户名不能超过50个字符"),
    password: z
      .string()
      .min(8, "密码至少需要8个字符")
      .max(100, "密码不能超过100个字符")
      .regex(/[A-Z]/, "密码必须包含至少一个大写字母")
      .regex(/[a-z]/, "密码必须包含至少一个小写字母")
      .regex(/[0-9]/, "密码必须包含至少一个数字")
      .regex(/[^A-Za-z0-9]/, "密码必须包含至少一个特殊字符"),
    confirmPassword: z.string(),
    email: z.string().email("请输入有效的电子邮件地址"),
    name: z.string().min(2, "姓名至少需要2个字符").max(50, "姓名不能超过50个字符"),
    csrfToken: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "两次输入的密码不匹配",
    path: ["confirmPassword"],
  })

// 密码重置请求验证
export const passwordResetRequestSchema = z.object({
  email: z.string().email("请输入有效的电子邮件地址"),
  csrfToken: z.string(),
})

// 密码重置验证
export const passwordResetSchema = z
  .object({
    token: z.string(),
    newPassword: z
      .string()
      .min(8, "密码至少需要8个字符")
      .max(100, "密码不能超过100个字符")
      .regex(/[A-Z]/, "密码必须包含至少一个大写字母")
      .regex(/[a-z]/, "密码必须包含至少一个小写字母")
      .regex(/[0-9]/, "密码必须包含至少一个数字")
      .regex(/[^A-Za-z0-9]/, "密码必须包含至少一个特殊字符"),
    confirmPassword: z.string(),
    csrfToken: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "两次输入的密码不匹配",
    path: ["confirmPassword"],
  })

// 修改密码验证
export const changePasswordSchema = z
  .object({
    currentPassword: z.string(),
    newPassword: z
      .string()
      .min(8, "密码至少需要8个字符")
      .max(100, "密码不能超过100个字符")
      .regex(/[A-Z]/, "密码必须包含至少一个大写字母")
      .regex(/[a-z]/, "密码必须包含至少一个小写字母")
      .regex(/[0-9]/, "密码必须包含至少一个数字")
      .regex(/[^A-Za-z0-9]/, "密码必须包含至少一个特殊字符"),
    confirmPassword: z.string(),
    csrfToken: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "两次输入的密码不匹配",
    path: ["confirmPassword"],
  })
