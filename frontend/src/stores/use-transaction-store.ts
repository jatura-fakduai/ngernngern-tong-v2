import { defineStore } from 'pinia'
import { transactionApi } from '@/apis/transaction-api'
import type { Transaction } from '@/models/transaction'
import type { CreateTransactionBody, UpdateTransactionBody } from '@/models/transaction'

export const useTransactionStore = defineStore('TransactionStore', () => {
  const transactions = ref<Transaction[]>([])
  const categories = ref<Record<string, string[]>>({})
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  async function fetchTransactions() {
    isLoading.value = true
    error.value = null
    try {
      const res = await transactionApi.list()
      transactions.value = res.data
    }
    catch (e: any) {
      error.value = e.message
    }
    finally {
      isLoading.value = false
    }
  }

  async function fetchCategories() {
    try {
      const res = await transactionApi.categories()
      categories.value = res.data
    }
    catch {
      // silently fail — categories are optional UX enhancement
    }
  }

  async function createTransaction(body: CreateTransactionBody) {
    const res = await transactionApi.create(body)
    transactions.value.unshift(res.data)
    return res.data
  }

  async function updateTransaction(id: string, body: UpdateTransactionBody) {
    const res = await transactionApi.update(id, body)
    const idx = transactions.value.findIndex(t => t.id === id)
    if (idx !== -1) transactions.value[idx] = res.data
    return res.data
  }

  async function deleteTransaction(id: string) {
    await transactionApi.remove(id)
    transactions.value = transactions.value.filter(t => t.id !== id)
  }

  return {
    transactions,
    categories,
    isLoading,
    error,
    fetchTransactions,
    fetchCategories,
    createTransaction,
    updateTransaction,
    deleteTransaction,
  }
})
