<script setup lang="ts">
import { useTransactionStore } from '@/stores/use-transaction-store'
import type { CreateTransactionBody, UpdateTransactionBody, Transaction } from '@/models/transaction'

const transactionStore = useTransactionStore()
const { transactions, categories, isLoading, error } = storeToRefs(transactionStore)

const headers = [
  { title: 'Date', key: 'date' },
  { title: 'Type', key: 'type' },
  { title: 'Amount', key: 'amount' },
  { title: 'Category', key: 'category' },
  { title: 'Description', key: 'description' },
  { title: 'Action', key: 'action', sortable: false, align: 'end' as const },
]

// Dialog state
const dialog = ref(false)
const deleteDialog = ref(false)
const isSubmitting = ref(false)
const editingTransaction = ref<Transaction | null>(null)
const deletingTransaction = ref<Transaction | null>(null)

const form = ref<CreateTransactionBody>({
  type: 'expense',
  amount: 0,
  category: '',
  description: '',
  date: new Date().toISOString().slice(0, 10),
})

function openCreate() {
  editingTransaction.value = null
  form.value = {
    type: 'expense',
    amount: 0,
    category: '',
    description: '',
    date: new Date().toISOString().slice(0, 10),
  }
  dialog.value = true
}

function openEdit(tx: Transaction) {
  editingTransaction.value = tx
  form.value = {
    type: tx.type,
    amount: tx.amount,
    category: tx.category,
    description: tx.description,
    date: tx.date,
  }
  dialog.value = true
}

function openDelete(tx: Transaction) {
  deletingTransaction.value = tx
  deleteDialog.value = true
}

async function submit() {
  isSubmitting.value = true
  try {
    if (editingTransaction.value)
      await transactionStore.updateTransaction(editingTransaction.value.id, form.value)
    else
      await transactionStore.createTransaction(form.value as CreateTransactionBody)
    dialog.value = false
  }
  finally {
    isSubmitting.value = false
  }
}

async function confirmDelete() {
  if (!deletingTransaction.value) return
  isSubmitting.value = true
  try {
    await transactionStore.deleteTransaction(deletingTransaction.value.id)
    deleteDialog.value = false
  }
  finally {
    isSubmitting.value = false
  }
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('th-TH', { dateStyle: 'medium' })
}

function formatAmount(amount: number) {
  return new Intl.NumberFormat('th-TH', {
    style: 'decimal',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

const categoryOptions = computed(() => {
  return categories.value[form.value.type] ?? []
})

const summaryIncome = computed(() =>
  transactions.value
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0)
)

const summaryExpense = computed(() =>
  transactions.value
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0)
)

const summaryBalance = computed(() => summaryIncome.value - summaryExpense.value)

onMounted(() => {
  transactionStore.fetchTransactions()
  transactionStore.fetchCategories()
})
</script>

<template>
  <div>
    <!-- Summary Cards -->
    <VRow class="mb-4">
      <VCol cols="12" md="4">
        <VCard>
          <VCardText class="d-flex align-center">
            <VAvatar color="success" variant="tonal" class="me-3" rounded>
              <VIcon icon="ri-arrow-up-line" />
            </VAvatar>
            <div>
              <div class="text-caption text-medium-emphasis">รายรับ</div>
              <div class="text-h6 text-success">
                ฿{{ formatAmount(summaryIncome) }}
              </div>
            </div>
          </VCardText>
        </VCard>
      </VCol>
      <VCol cols="12" md="4">
        <VCard>
          <VCardText class="d-flex align-center">
            <VAvatar color="error" variant="tonal" class="me-3" rounded>
              <VIcon icon="ri-arrow-down-line" />
            </VAvatar>
            <div>
              <div class="text-caption text-medium-emphasis">รายจ่าย</div>
              <div class="text-h6 text-error">
                ฿{{ formatAmount(summaryExpense) }}
              </div>
            </div>
          </VCardText>
        </VCard>
      </VCol>
      <VCol cols="12" md="4">
        <VCard>
          <VCardText class="d-flex align-center">
            <VAvatar
              :color="summaryBalance >= 0 ? 'primary' : 'warning'"
              variant="tonal"
              class="me-3"
              rounded
            >
              <VIcon icon="ri-funds-line" />
            </VAvatar>
            <div>
              <div class="text-caption text-medium-emphasis">คงเหลือ</div>
              <div
                class="text-h6"
                :class="summaryBalance >= 0 ? 'text-primary' : 'text-warning'"
              >
                ฿{{ formatAmount(summaryBalance) }}
              </div>
            </div>
          </VCardText>
        </VCard>
      </VCol>
    </VRow>

    <!-- Transactions Table -->
    <VCard>
      <VCardTitle class="d-flex align-center justify-space-between pa-4">
        <span class="text-h6">รายการเดินบัญชี</span>
        <VBtn
          color="primary"
          prepend-icon="ri-add-line"
          @click="openCreate"
        >
          เพิ่มรายการ
        </VBtn>
      </VCardTitle>

      <VDivider />

      <VAlert
        v-if="error"
        type="error"
        class="ma-4"
        :text="error"
        closable
      />

      <VDataTable
        :headers="headers"
        :items="transactions"
        :loading="isLoading"
        hover
      >
        <template #item.date="{ item }">
          {{ formatDate(item.date) }}
        </template>

        <template #item.type="{ item }">
          <VChip
            :color="item.type === 'income' ? 'success' : 'error'"
            size="small"
          >
            {{ item.type === 'income' ? 'รายรับ' : 'รายจ่าย' }}
          </VChip>
        </template>

        <template #item.amount="{ item }">
          <span :class="item.type === 'income' ? 'text-success' : 'text-error'">
            {{ item.type === 'income' ? '+' : '-' }}฿{{ formatAmount(item.amount) }}
          </span>
        </template>

        <template #item.action="{ item }">
          <IconBtn @click="openEdit(item)">
            <VTooltip activator="parent" location="top">แก้ไข</VTooltip>
            <VIcon icon="ri-pencil-line" />
          </IconBtn>
          <IconBtn color="error" @click="openDelete(item)">
            <VTooltip activator="parent" location="top">ลบ</VTooltip>
            <VIcon icon="ri-delete-bin-line" />
          </IconBtn>
        </template>

        <template #no-data>
          <div class="text-center py-8 text-disabled">
            ยังไม่มีรายการ กด "เพิ่มรายการ" เพื่อเริ่มบันทึก
          </div>
        </template>
      </VDataTable>
    </VCard>

    <!-- Create / Edit Dialog -->
    <VDialog v-model="dialog" max-width="520" persistent>
      <VCard :title="editingTransaction ? 'แก้ไขรายการ' : 'เพิ่มรายการใหม่'">
        <VCardText>
          <VForm @submit.prevent="submit">
            <VRow>
              <VCol cols="12" md="6">
                <VSelect
                  v-model="form.type"
                  label="ประเภท"
                  :items="[
                    { title: 'รายรับ', value: 'income' },
                    { title: 'รายจ่าย', value: 'expense' },
                  ]"
                  prepend-inner-icon="ri-swap-line"
                  class="mb-4"
                  @update:model-value="form.category = ''"
                />
              </VCol>
              <VCol cols="12" md="6">
                <VTextField
                  v-model="form.amount"
                  label="จำนวนเงิน"
                  type="number"
                  min="0.01"
                  step="0.01"
                  prepend-inner-icon="ri-money-dollar-circle-line"
                  required
                />
              </VCol>
            </VRow>

            <VRow>
              <VCol cols="12" md="6">
                <VSelect
                  v-model="form.category"
                  label="หมวดหมู่"
                  :items="categoryOptions"
                  prepend-inner-icon="ri-price-tag-3-line"
                  class="mb-4"
                  required
                />
              </VCol>
              <VCol cols="12" md="6">
                <VTextField
                  v-model="form.date"
                  label="วันที่"
                  type="date"
                  prepend-inner-icon="ri-calendar-line"
                  required
                />
              </VCol>
            </VRow>

            <VTextField
              v-model="form.description"
              label="รายละเอียด"
              prepend-inner-icon="ri-edit-box-line"
              required
            />
          </VForm>
        </VCardText>
        <VCardActions class="justify-end pa-4">
          <VBtn variant="text" @click="dialog = false">ยกเลิก</VBtn>
          <VBtn
            color="primary"
            :loading="isSubmitting"
            @click="submit"
          >
            {{ editingTransaction ? 'บันทึก' : 'เพิ่ม' }}
          </VBtn>
        </VCardActions>
      </VCard>
    </VDialog>

    <!-- Delete Dialog -->
    <VDialog v-model="deleteDialog" max-width="400">
      <VCard title="ลบรายการ">
        <VCardText>
          แน่ใจหรือว่าต้องการลบรายการ <strong>{{ deletingTransaction?.description }}</strong> ({{ formatAmount(deletingTransaction?.amount ?? 0) }} บาท)? การกระทำนี้ไม่สามารถย้อนกลับได้
        </VCardText>
        <VCardActions class="justify-end pa-4">
          <VBtn variant="text" @click="deleteDialog = false">ยกเลิก</VBtn>
          <VBtn
            color="error"
            :loading="isSubmitting"
            @click="confirmDelete"
          >
            ลบ
          </VBtn>
        </VCardActions>
      </VCard>
    </VDialog>
  </div>
</template>
