// ==================== 通用类型 ====================

export interface ApiResponse<T = unknown> {
  data: T
  message: string
  statusCode: number
}

export interface PaginationParams {
  page: number
  limit: number
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
}

// ==================== 用户相关 ====================

export type UserRole = 'student' | 'admin'

export type UserStatus = 'active' | 'inactive' | 'banned'

export interface User {
  id: string
  username: string
  email: string
  role: UserRole
  status: UserStatus
  fullName: string | null
  avatar: string | null
  lastLoginAt: string | null
  createdAt: string
  updatedAt: string
}

export interface LoginDto {
  username: string
  password: string
}

export interface RegisterDto {
  username: string
  email: string
  password: string
  agreementIds: string[] // 注册时签署的协议ID列表
}

export interface LoginResponse {
  accessToken: string
  user: User
  requireAgreements?: AgreementCode[] // 需要重新签署的协议（协议更新后）
}

// ==================== 题目相关 ====================

export type QuestionType = 'single_choice' | 'multiple_choice'

export type QuestionDifficulty = 'easy' | 'medium' | 'hard'

export interface Question {
  id: string
  subjectId: string
  type: QuestionType
  content: string
  options: Record<string, string>
  answer: string[]
  explanation: string | null
  difficulty: QuestionDifficulty
  answerCount: number
  correctCount: number
  sourceFile: string | null
  createdAt: string
  updatedAt: string
  subject?: Subject
}

export interface SubmitAnswerDto {
  questionId: string
  userAnswer: string[]
  timeSpent?: number
}

export interface AnswerResult {
  correct: boolean
  correctAnswer: string[]
  explanation: string | null
  pointsDeducted: number
}

// ==================== 科目相关 ====================

export interface Subject {
  id: string
  name: string
  description: string | null
  questionCount: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

// ==================== 错题相关 ====================

export interface WrongQuestion {
  id: string
  userId: string
  questionId: string
  wrongCount: number
  lastWrongAt: string
  isMastered: boolean
  createdAt: string
  updatedAt: string
  question?: Question
}

// ==================== 积分相关 ====================

export type TransactionType = 'purchase' | 'answer' | 'ai_evaluation' | 'refund' | 'admin_adjust'

export interface PointsAccount {
  id: string
  userId: string
  balance: number
  totalEarned: number
  totalSpent: number
  createdAt: string
  updatedAt: string
}

export type TransactionStatus = 'pending' | 'success' | 'failed'

export interface PointsTransaction {
  id: string
  userId: string
  type: TransactionType
  amount: number
  balance: number
  status: TransactionStatus
  description: string | null
  relatedId: string | null
  createdAt: string
  updatedAt: string
}

// ==================== 订单相关 ====================

export type OrderStatus = 'pending' | 'paid' | 'cancelled' | 'refunded'

export type OrderType = 'points_purchase'

// 注意：PaymentMethod 类型已在支付相关部分定义

export interface Order {
  id: string
  orderNo: string
  userId: string
  type: OrderType
  amount: number | string  // 后端可能返回字符串格式
  points: number
  status: OrderStatus
  paymentMethod: PaymentMethod | null
  transactionNo: string | null
  paidAt: string | null
  cancelledAt: string | null
  refundedAt: string | null
  remark: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateOrderDto {
  points: number
}

// ==================== AI评估相关 ====================

export interface AiEvaluation {
  id: string
  userId: string
  weaknessAnalysis: string
  studySuggestion: string
  questionsAnalyzed: number
  pointsDeducted: number
  createdAt: string
}

export interface RequestAiEvaluationResponse {
  evaluation: AiEvaluation
  remainingPoints: number
}

// ==================== 协议相关 ====================

export type AgreementCode = 'user_service' | 'privacy_policy' | 'payment_service'

export type SignatureType = 'registration' | 'payment'

export interface Agreement {
  id: string
  code: AgreementCode
  title: string
  content: string
  version: string
  isRequired: boolean
  isActive: boolean
  publishedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface SignAgreementDto {
  agreementIds: string[]
  signatureType: SignatureType
  relatedOrderId?: string
}

export interface SignatureStatusDetail {
  code: AgreementCode
  signed: boolean
  signedVersion: string | null
  latestVersion: string
}

export interface CheckSignatureResponse {
  allSigned: boolean
  details: SignatureStatusDetail[]
}

export interface CreateAgreementDto {
  code: AgreementCode
  title: string
  content: string
  version: string
  isRequired?: boolean
}

export interface UpdateAgreementDto {
  title?: string
  content?: string
  isRequired?: boolean
}

// ==================== 支付相关 ====================

export type PaymentMethod = 'alipay' | 'wechat'

export type PaymentOrderStatus = 'PENDING' | 'PAID' | 'CANCELLED' | 'EXPIRED' | 'REFUNDED'

export interface PointsPackage {
  id: string
  name: string
  price: number
  basePoints: number
  bonusPoints: number
  totalPoints: number
  firstChargeDouble: boolean
  isRecommended: boolean
  isHot: boolean
  sortOrder: number
}

export interface PackageListResponse {
  data: PointsPackage[]
}

export interface CreatePaymentOrderDto {
  packageId: string
  paymentMethod: PaymentMethod
}

export interface PaymentOrder {
  id: string
  orderNo: string
  userId: string
  packageId: string
  amount: string
  status: PaymentOrderStatus
  paymentMethod: PaymentMethod
  paymentUrl: string | null
  qrcodeUrl: string | null
  thirdPartyOrderNo: string | null
  expiresAt: string
  paidAt: string | null
  createdAt: string
  updatedAt: string
}
