import { v7 as uuidv7 } from 'uuid';

/**
 * UUID 生成工具类
 * 统一使用 UUIDv7 作为主键生成策略
 * UUIDv7 是时间排序的 UUID，适合数据库索引
 */
export class IdGenerator {
  /**
   * 生成 UUIDv7
   * @returns 时间排序的 UUID 字符串
   */
  static generate(): string {
    return uuidv7();
  }

  /**
   * 批量生成 UUIDv7
   * @param count 生成数量
   * @returns UUID 字符串数组
   */
  static generateBatch(count: number): string[] {
    return Array.from({ length: count }, () => uuidv7());
  }
}
