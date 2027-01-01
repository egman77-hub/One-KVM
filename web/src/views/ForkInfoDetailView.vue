<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { forkChanges, forkMeta, forkVersion, versionFor } from '@/lib/forkChanges'

const { t, te } = useI18n()
const route = useRoute()
const router = useRouter()

const key = computed(() => String(route.params.key ?? ''))
const change = computed(() => forkChanges.find((c) => c.key === key.value) ?? null)
const known = computed(() => change.value !== null && te(`fork.${key.value}.title`))
</script>

<template>
  <div class="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4">
    <div class="flex items-center justify-between gap-2">
      <div class="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
        <RouterLink to="/fork-info" class="shrink-0 hover:underline">{{ t('fork.title') }}</RouterLink>
        <span>/</span>
        <span class="truncate">{{ known ? t('fork.' + key + '.title') : key }}</span>
      </div>
      <Button variant="outline" size="sm" @click="router.back()">←</Button>
    </div>

    <Card v-if="known && change">
      <CardHeader>
        <CardTitle>{{ t('fork.' + key + '.title') }}</CardTitle>
        <p class="text-xs text-muted-foreground">
          {{ t('fork.customVersion') }}：{{ versionFor(change.date) }} ·
          {{ t('fork.collectedAt') }}：{{ change.date }}
        </p>
      </CardHeader>
      <CardContent class="space-y-3 text-sm">
        <p class="whitespace-pre-line">{{ t('fork.' + key + '.detail') }}</p>
        <div class="rounded-md bg-muted/40 p-3">
          <p class="mb-1 text-xs font-medium text-muted-foreground">{{ t('fork.files') }}</p>
          <p class="break-all font-mono text-xs text-muted-foreground">{{ change.files }}</p>
        </div>
        <p class="text-xs text-muted-foreground">
          {{ forkMeta.id }} @ {{ forkMeta.branch }} · {{ t('fork.customVersion') }} {{ forkVersion }}
        </p>
      </CardContent>
    </Card>

    <Card v-else>
      <CardContent class="p-4 text-sm text-muted-foreground">
        {{ t('fork.notFound') }}
        <RouterLink to="/fork-info" class="ml-1 text-primary hover:underline">{{ t('fork.backToList') }}</RouterLink>
      </CardContent>
    </Card>
  </div>
</template>
