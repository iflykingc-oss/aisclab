<template>
  <div class="route-guard">
    <router-view />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { hasFeature } from '@/utils/permission'
import type { UserRole, FeatureKey } from '@/types/permissions'
import { getCurrentUserPermission } from '@/api/permission'

const route = useRoute()
const router = useRouter()
const loading = ref(true)

onMounted(async () => {
  try {
    const perm = await getCurrentUserPermission()
    const meta = route.meta as { roles?: UserRole[] }

    if (meta?.roles && !meta.roles.includes(perm.data?.role)) {
      router.replace('/welcome')
    }
  } catch {
    // Use default role
  } finally {
    loading.value = false
  }
})
</script>
