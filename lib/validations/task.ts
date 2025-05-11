import { z } from "zod"

// 任务状态枚举
export const TaskStatus = z.enum(["pending", "in_progress", "completed", "cancelled"])

// 任务优先级枚举
export const TaskPriority = z.enum(["low", "medium", "high", "urgent"])

// 任务表单验证
export const taskSchema = z.object({
  content: z.string().min(1, "任务内容不能为空").max(200, "任务内容不能超过200个字符"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式必须为YYYY-MM-DD"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "时间格式必须为HH:MM"),
  assignedTo: z.string().min(1, "必须指定负责人"),
  priority: TaskPriority.optional().default("medium"),
  status: TaskStatus.optional().default("pending"),
  csrfToken: z.string(),
})

// 任务查询验证
export const taskQuerySchema = z.object({
  search: z.string().optional(),
  status: TaskStatus.optional(),
  priority: TaskPriority.optional(),
  assignedTo: z.string().optional(),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式必须为YYYY-MM-DD")
    .optional(),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式必须为YYYY-MM-DD")
    .optional(),
  page: z.number().int().positive().optional().default(1),
  limit: z.number().int().positive().optional().default(10),
  sortBy: z.string().optional().default("date"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("asc"),
})
