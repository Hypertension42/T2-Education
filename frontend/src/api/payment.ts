import api from './index'
import type {
  ApiResponse,
  PackageListResponse,
  CreatePaymentOrderDto,
  PaymentOrder,
} from '@/types/api'

/**
 * 获取积分套餐列表
 */
export const getPackages = () => {
  return api.get<PackageListResponse>('/payment/packages')
}

/**
 * 创建支付订单
 * 注意：后端会自动创建业务订单（Order），无需单独调用创建订单接口
 * 响应拦截器已返回 response.data，所以这里返回的是 ApiResponse<PaymentOrder>
 */
export const createPaymentOrder = (data: CreatePaymentOrderDto) => {
  return api.post<ApiResponse<PaymentOrder>>('/payment/orders', data)
}

/**
 * 查询订单状态
 */
export const getOrderStatus = (orderNo: string) => {
  return api.get<PaymentOrder>(`/payment/orders/${orderNo}`)
}
