import type { CreateTransactionInput, Transaction, UpdateTransactionInput } from '../domain/entities/transaction'
import { NotFoundError, ValidationError } from '../domain/errors'
import type { CacheRepository } from '../domain/repositories/cache-repository'
import type { TransactionRepository } from '../domain/repositories/transaction-repository'

const CACHE_TTL_SECONDS = 300
const cacheKey = (id: string) => `transaction:${id}`

const VALID_TYPES = ['income', 'expense'] as const

const CATEGORIES: Record<string, string[]> = {
  income: ['เงินเดือน', 'โบนัส', 'ฟรีแลนซ์', 'รายได้พิเศษ', 'ดอกเบี้ย', 'อื่นๆ'],
  expense: ['อาหาร', 'เดินทาง', 'บิลค่าสาธารณูปโภค', 'ความบันเทิง', 'ช้อปปิ้ง', 'สุขภาพ', 'การศึกษา', 'อื่นๆ'],
}

export class TransactionService {
  constructor(
    private readonly transactionRepository: TransactionRepository,
    private readonly cache: CacheRepository
  ) {}

  getCategoryOptions(): Record<string, string[]> {
    return CATEGORIES
  }

  async listTransactions(): Promise<Transaction[]> {
    return this.transactionRepository.findAll()
  }

  async getTransaction(id: string): Promise<Transaction> {
    const cached = await this.cache.get<Transaction>(cacheKey(id))
    if (cached) return cached

    const transaction = await this.transactionRepository.findById(id)
    if (!transaction) throw new NotFoundError('Transaction')

    await this.cache.set(cacheKey(id), transaction, CACHE_TTL_SECONDS)
    return transaction
  }

  async createTransaction(input: CreateTransactionInput): Promise<Transaction> {
    this.validateInput(input)
    return this.transactionRepository.create({
      type: input.type,
      amount: input.amount,
      category: input.category,
      description: input.description.trim(),
      date: input.date,
    })
  }

  async updateTransaction(id: string, input: UpdateTransactionInput): Promise<Transaction> {
    if (input.type !== undefined && !VALID_TYPES.includes(input.type)) {
      throw new ValidationError('type must be "income" or "expense"')
    }
    if (input.amount !== undefined && input.amount <= 0) {
      throw new ValidationError('amount must be a positive number')
    }
    if (input.date !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
      throw new ValidationError('date must be in YYYY-MM-DD format')
    }

    const updated = await this.transactionRepository.update(id, input)
    if (!updated) throw new NotFoundError('Transaction')

    await this.cache.delete(cacheKey(id))
    return updated
  }

  async deleteTransaction(id: string): Promise<void> {
    const deleted = await this.transactionRepository.delete(id)
    if (!deleted) throw new NotFoundError('Transaction')
    await this.cache.delete(cacheKey(id))
  }

  private validateInput(input: CreateTransactionInput): void {
    if (!VALID_TYPES.includes(input.type as any)) {
      throw new ValidationError('type must be "income" or "expense"')
    }
    if (typeof input.amount !== 'number' || input.amount <= 0) {
      throw new ValidationError('amount must be a positive number')
    }
    if (!input.category?.trim()) {
      throw new ValidationError('category is required')
    }
    if (!input.date || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
      throw new ValidationError('date must be in YYYY-MM-DD format')
    }
  }
}
