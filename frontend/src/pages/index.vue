<script setup lang="ts">
import { useTransactionStore } from '@/stores/use-transaction-store'
import { useUserStore } from '@/stores/use-user-store'
import { useSEO } from '@/composables/useSEO'

useSEO({
  title: 'Dashboard - NgernNgern ThongThong',
  description: 'ภาพรวมรายรับรายจ่ายของคุณ',
  keywords: ['รายรับ', 'รายจ่าย', 'dashboard', 'การเงิน'],
})

const userStore = useUserStore()
const transactionStore = useTransactionStore()

const summaryIncome = computed(() =>
  transactionStore.transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0)
)

const summaryExpense = computed(() =>
  transactionStore.transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0)
)

const summaryBalance = computed(() => summaryIncome.value - summaryExpense.value)
const totalTransactions = computed(() => transactionStore.transactions.length)

function formatAmount(amount: number) {
  return new Intl.NumberFormat('th-TH', {
    style: 'decimal',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('th-TH', { dateStyle: 'medium' })
}

const recentTransactions = computed(() => transactionStore.transactions.slice(0, 8))

onMounted(async () => {
  await Promise.all([
    userStore.fetchUsers(),
    transactionStore.fetchTransactions(),
  ])
})
</script>

<template>
  <div>
    <h1 class="text-h5 font-weight-bold mb-6">Dashboard</h1>

    <VRow class="mb-6">
      <VCol cols="12" sm="6" lg="3">
        <VCard>
          <VCardText class="d-flex align-center gap-3">
            <VAvatar color="success" variant="tonal" size="48">
              <VIcon icon="ri-arrow-up-line" size="24" />
            </VAvatar>
            <div>
              <div class="text-caption text-medium-emphasis">รายรับทั้งหมด</div>
              <div class="text-h5 font-weight-bold text-success">
                ฿{{ formatAmount(summaryIncome) }}
              </div>
            </div>
          </VCardText>
        </VCard>
      </VCol>
      <VCol cols="12" sm="6" lg="3">
        <VCard>
          <VCardText class="d-flex align-center gap-3">
            <VAvatar color="error" variant="tonal" size="48">
              <VIcon icon="ri-arrow-down-line" size="24" />
            </VAvatar>
            <div>
              <div class="text-caption text-medium-emphasis">รายจ่ายทั้งหมด</div>
              <div class="text-h5 font-weight-bold text-error">
                ฿{{ formatAmount(summaryExpense) }}
              </div>
            </div>
          </VCardText>
        </VCard>
      </VCol>
      <VCol cols="12" sm="6" lg="3">
        <VCard>
          <VCardText class="d-flex align-center gap-3">
            <VAvatar
              :color="summaryBalance >= 0 ? 'primary' : 'warning'"
              variant="tonal"
              size="48"
            >
              <VIcon icon="ri-funds-line" size="24" />
            </VAvatar>
            <div>
              <div class="text-caption text-medium-emphasis">คงเหลือ</div>
              <div class="text-h5 font-weight-bold" :class="summaryBalance >= 0 ? 'text-primary' : 'text-warning'">
                ฿{{ formatAmount(summaryBalance) }}
              </div>
            </div>
          </VCardText>
        </VCard>
      </VCol>
      <VCol cols="12" sm="6" lg="3">
        <VCard>
          <VCardText class="d-flex align-center gap-3">
            <VAvatar color="secondary" variant="tonal" size="48">
              <VIcon icon="ri-exchange-funds-line" size="24" />
            </VAvatar>
            <div>
              <div class="text-caption text-medium-emphasis">รายการทั้งหมด</div>
              <div class="text-h5 font-weight-bold">{{ totalTransactions }}</div>
            </div>
          </VCardText>
        </VCard>
      </VCol>
    </VRow>

    <VRow>
      <VCol cols="12" md="7">
        <VCard title="รายการล่าสุด">
          <VList lines="two">
            <VListItem
              v-for="tx in recentTransactions"
              :key="tx.id"
            >
              <template #prepend>
                <VAvatar
                  :color="tx.type === 'income' ? 'success' : 'error'"
                  variant="tonal"
                  size="36"
                >
                  <VIcon
                    :icon="tx.type === 'income' ? 'ri-arrow-up-line' : 'ri-arrow-down-line'"
                    size="18"
                  />
                </VAvatar>
              </template>
              <VListItemTitle>
                {{ tx.description }}
                <span class="float-right" :class="tx.type === 'income' ? 'text-success' : 'text-error'">
                  {{ tx.type === 'income' ? '+' : '-' }}฿{{ formatAmount(tx.amount) }}
                </span>
              </VListItemTitle>
              <VListItemSubtitle>
                {{ tx.category }} · {{ formatDate(tx.date) }}
              </VListItemSubtitle>
            </VListItem>
            <VListItem v-if="totalTransactions === 0" class="text-center text-medium-emphasis py-4">
              ยังไม่มีรายการ
            </VListItem>
          </VList>
          <VCardActions>
            <RouterLink :to="{ name: 'transaction-page' }">
              <VBtn variant="text" size="small">ดูทั้งหมด</VBtn>
            </RouterLink>
          </VCardActions>
        </VCard>
      </VCol>

      <VCol cols="12" md="5">
        <VCard title="ผู้ใช้">
          <VList lines="two">
            <VListItem
              v-for="user in userStore.users.slice(0, 5)"
              :key="user.id"
            >
              <template #prepend>
                <VAvatar color="primary" variant="tonal" size="36">
                  <VIcon icon="ri-user-3-line" size="18" />
                </VAvatar>
              </template>
              <VListItemTitle>{{ user.name }}</VListItemTitle>
              <VListItemSubtitle>{{ user.email }}</VListItemSubtitle>
            </VListItem>
            <VListItem v-if="userStore.users.length === 0" class="text-center text-medium-emphasis py-4">
              No users yet.
            </VListItem>
          </VList>
          <VCardActions>
            <RouterLink :to="{ name: 'user-page' }">
              <VBtn variant="text" size="small">View all users</VBtn>
            </RouterLink>
          </VCardActions>
        </VCard>
      </VCol>
    </VRow>
  </div>
</template>
