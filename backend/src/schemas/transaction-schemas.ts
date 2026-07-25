import z from 'zod'

export const transactionTypeSchema = z.enum(['income', 'expense'])

export const transactionSchema = z.object({
  id: z.string(),
  type: transactionTypeSchema,
  amount: z.number().positive(),
  category: z.string(),
  description: z.string(),
  date: z.string(),
  createdAt: z.string(),
})

export const createTransactionSchema = z.object({
  type: transactionTypeSchema,
  amount: z.number().positive(),
  category: z.string().min(1),
  description: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' }),
})

export const updateTransactionSchema = createTransactionSchema.partial()

export const idParamSchema = z.object({
  id: z.string().min(1),
})

export const categoriesResponseSchema = z.object({
  data: z.record(z.string(), z.array(z.string())),
})

export const transactionResponseSchema = z.object({ data: transactionSchema })
export const transactionListResponseSchema = z.object({ data: z.array(transactionSchema) })

export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
})
