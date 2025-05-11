import type { LogLevel, LogType } from "@/models/log"

// 简化的日志配置
const LOG_CONFIG = {
  minLevel: process.env.NODE_ENV === "production" ? "INFO" : "DEBUG",
  enableConsole: true,
}

// 简化的日志服务
export class Logger {
  // 创建日志
  static async log(level: LogLevel, type: LogType, message: string, metadata?: any): Promise<void> {
    // 检查日志级别
    if (!this.shouldLog(level)) {
      return
    }

    const logEntry = {
      timestamp: new Date(),
      level,
      type,
      message,
      ...metadata,
    }

    // 控制台日志
    if (LOG_CONFIG.enableConsole) {
      this.logToConsole(logEntry)
    }
  }

  // 调试日志
  static async debug(type: LogType, message: string, metadata?: any): Promise<void> {
    return this.log("DEBUG" as LogLevel, type, message, metadata)
  }

  // 信息日志
  static async info(type: LogType, message: string, metadata?: any): Promise<void> {
    return this.log("INFO" as LogLevel, type, message, metadata)
  }

  // 警告日志
  static async warn(type: LogType, message: string, metadata?: any): Promise<void> {
    return this.log("WARN" as LogLevel, type, message, metadata)
  }

  // 错误日志
  static async error(type: LogType, message: string, error?: any, metadata?: any): Promise<void> {
    return this.log("ERROR" as LogLevel, type, message, { ...metadata, error })
  }

  // 检查是否应该记录日志
  private static shouldLog(level: LogLevel): boolean {
    const levels = ["DEBUG", "INFO", "WARN", "ERROR"]
    const configLevelIndex = levels.indexOf(LOG_CONFIG.minLevel)
    const currentLevelIndex = levels.indexOf(level as string)
    return currentLevelIndex >= configLevelIndex
  }

  // 控制台日志
  private static logToConsole(logEntry: any): void {
    const { timestamp, level, type, message } = logEntry
    const formattedTimestamp = timestamp.toISOString()

    let consoleMethod: "log" | "info" | "warn" | "error" = "log"
    switch (level) {
      case "INFO":
        consoleMethod = "info"
        break
      case "WARN":
        consoleMethod = "warn"
        break
      case "ERROR":
        consoleMethod = "error"
        break
    }

    console[consoleMethod](`[${formattedTimestamp}] [${level}] [${type}] ${message}`)

    // 如果有错误，打印错误堆栈
    if (logEntry.error) {
      console.error(logEntry.error)
    }
  }
}
