import api from './index'
import type {
  ApiResponse,
  PaginatedResponse,
  Order,
  CreateOrderDto,
} from '@/types/api'

/**
 * 创建订单
 */
export const createOrder = (data: CreateOrderDto) => {
  return api.post<ApiResponse<Order>>('/orders', data)
}

/**
 * 获取订单列表
 */
export const getOrders = (params?: {
  page?: number
  limit?: number
  status?: string
  orderNo?: string
  userId?: string
}) => {
  const queryParams = new URLSearchParams()
  if (params?.page) queryParams.append('page', params.page.toString())
  if (params?.limit) queryParams.append('limit', params.limit.toString())
  if (params?.status) queryParams.append('status', params.status)
  if (params?.orderNo) queryParams.append('orderNo', params.orderNo)
  if (params?.userId) queryParams.append('userId', params.userId)

  const query = queryParams.toString()
  return api.get<ApiResponse<PaginatedResponse<Order>>>(
    `/orders${query ? `?${query}` : ''}`
  )
}

/**
 * 获取订单详情
 */
export const getOrderById = (id: string) => {
  return api.get<ApiResponse<Order>>(`/orders/${id}`)
}

/**
 * 取消订单
 */
export const cancelOrder = (id: string) => {
  return api.post<ApiResponse<Order>>(`/orders/${id}/cancel`)
}

/**
 * 根据订单号获取订单
 */
export const getOrderByOrderNo = (orderNo: string) => {
  return api.get<ApiResponse<Order>>(`/orders/by-order-no/${orderNo}`)
}

