import request from './index'
import type {
  ApiResponse,
  PaginatedResponse,
  PaginationParams,
  PointsAccount,
  PointsTransaction,
} from '@/types/api'

/**
 * 获取积分账户信息
 */
export const getPointsAccount = () => {
  return request.get<ApiResponse<PointsAccount>>('/points/account')
}

/**
 * 获取积分交易记录
 */
export const getPointsTransactions = (params: PaginationParams) => {
  return request.get<ApiResponse<PaginatedResponse<PointsTransaction>>>('/points/transactions', { params })
}
