import { z } from "zod"

// 客户表单验证
export const customerSchema = z.object({
  name: z.string().min(2, "姓名至少需要2个字符").max(50, "姓名不能超过50个字符"),
  phone: z.string().regex(/^1[3-9]\d{9}$/, "请输入有效的手机号码"),
  memberNo: z.string().min(1, "会员编号不能为空"),
  date: z.string().optional(),
  notes: z.string().optional(),
  lastContact: z.string().optional(),
  nextContact: z.string().optional(),
  csrfToken: z.string(),
})

// 客户查询验证
export const customerQuerySchema = z.object({
  search: z.string().optional(),
  page: z.number().int().positive().optional().default(1),
  limit: z.number().int().positive().optional().default(10),
  sortBy: z.string().optional().default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
})
