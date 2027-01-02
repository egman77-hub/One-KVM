<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { RouterLink, useRouter } from 'vue-router'
import { forkChanges, forkMeta, forkVersion, versionFor } from '@/lib/forkChanges'

const { t } = useI18n()
const router = useRouter()

// Newest first: by recording date descending, later entries first within a day.
const changes = computed(() => forkChanges
  .map((c, index) => ({ ...c, index }))
  .sort((a, b) => b.date.localeCompare(a.date) || b.index - a.index))
</script>

<template>
  <div class="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4">
    <div class="flex items-center justify-between">
      <h1 class="text-xl font-semibold">{{ t('fork.title') }}</h1>
      <Button variant="outline" size="sm" @click="router.back()">←</Button>
    </div>

    <Card>
      <CardHeader><CardTitle>{{ t('fork.versionCard') }}</CardTitle></CardHeader>
      <CardContent class="space-y-1 text-sm">
        <p><b>Fork:</b> {{ forkMeta.id }}</p>
        <p><b>{{ t('fork.base') }}:</b> {{ forkMeta.base }} (main @ sync {{ forkMeta.baseSynced }})</p>
        <p><b>{{ t('fork.customVersion') }}:</b> {{ forkVersion }}（分支 {{ forkMeta.branch }}）</p>
        <p><b>{{ t('fork.build') }}:</b> {{ forkMeta.build }}</p>
      </CardContent>
    </Card>

    <Card>
      <CardHeader><CardTitle>{{ t('fork.diffList') }}</CardTitle></CardHeader>
      <CardContent class="space-y-2 text-sm">
        <RouterLink
          v-for="c in changes"
          :key="c.key"
          :to="`/fork-info/${c.key}`"
          class="flex items-start justify-between gap-3 rounded-md border p-3 transition-colors hover:bg-muted/50"
        >
          <div class="min-w-0">
            <p class="font-medium">{{ t('fork.' + c.key + '.title') }}</p>
            <p class="mt-1 line-clamp-2 text-xs text-muted-foreground">{{ t('fork.' + c.key + '.detail') }}</p>
          </div>
          <span class="shrink-0 rounded bg-muted px-2 py-0.5 text-xs tabular-nums text-muted-foreground">{{ versionFor(c.date) }}</span>
        </RouterLink>
      </CardContent>
    </Card>

    <p class="text-xs text-muted-foreground">{{ t('fork.footer') }}</p>
  </div>
</template>
