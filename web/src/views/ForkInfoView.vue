<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useRouter } from 'vue-router'

const { t } = useI18n()
const router = useRouter()

const fork = {
  id: 'egman77-hub/One-KVM',
  base: 'mofeng-git/One-KVM',
  fork_version: '0.3.0-cardveout.1',
  branch: 'feat/split-hid',
  build: 'CI run#5+ (GitHub Actions armv7 cross build)',
}

const changes = computed(() => [
  {
    key: 'split',
    files: 'src/hid/{mod,backend,factory,composite}.rs, src/config/schema/hid.rs, src/otg/service.rs, src/runtime/usb.rs, src/platform/{linux,defaults}.rs, src/web/handlers/config/usb_update.rs, web: HidDriverForm/hidGuide/api/i18n',
  },
  { key: 'mouse_only', files: 'src/hid/ch9329.rs (WorkerCommand::ResetState + release_state_on_port)' },
  { key: 'hidg_wait', files: 'src/hid/otg.rs, src/otg/service.rs' },
  { key: 'scrolllock', files: 'src/mcp/keyboard.rs' },
  { key: 'descriptor_gate', files: 'src/hid/mod.rs (ch9329_backend 放行 Split)' },
  { key: 'udc_check', files: 'src/web/handlers/config/usb_update.rs' },
  { key: 'console_cursor', files: 'web: ConsoleView/HidConfigPopover/TargetComputerSettings/i18n; src/config/schema/targets.rs (show_cursor)' },
  { key: 'crop_borders', files: 'web: composables/useVideoContentBox.ts, useVideoScaling.ts, ConsoleView.vue (crop_borders)' },
  { key: 'screen_group', files: 'src/config/schema/targets.rs (TargetScreenConfig/ScreenCalibration), src/hid/{mod.rs,ch9329.rs}, src/targets/{mod.rs,plan.rs}, src/state.rs, web: TargetComputerSettings.vue, ConsoleView.vue' },
  { key: 'pico_line', files: 'src/hid/ch9329.rs (r,<w>,<h> / h / v probe)' },
  { key: 'mac_keys', files: 'web: ConsoleView.vue normalizeKeyboardCode' },
  { key: 'session_keepalive', files: 'src/auth/{session.rs,middleware.rs,mod.rs}, src/web/ws.rs, src/hid/websocket.rs, src/web/handlers/config/types.rs, web: lib/sessionExpired.ts, api/request.ts, composables/useWebSocket.ts, useHidWebSocket.ts, AccountSettings.vue' },
  { key: 'fork_info', files: 'web/src/views/ForkInfoView.vue + 路由 + 关于页入口' },
])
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
        <p><b>Fork:</b> {{ fork.id }}</p>
        <p><b>{{ t('fork.base') }}:</b> {{ fork.base }} (main @ sync 2026-12-31)</p>
        <p><b>{{ t('fork.customVersion') }}:</b> {{ fork.fork_version }}（分支 {{ fork.branch }}）</p>
        <p><b>{{ t('fork.build') }}:</b> {{ fork.build }}</p>
      </CardContent>
    </Card>

    <Card>
      <CardHeader><CardTitle>{{ t('fork.diffList') }}</CardTitle></CardHeader>
      <CardContent class="space-y-3 text-sm">
        <div v-for="c in changes" :key="c.key" class="rounded-md border p-3">
          <p class="font-medium">{{ t('fork.' + c.key + '.title') }}</p>
          <p class="mt-1 text-muted-foreground">{{ t('fork.' + c.key + '.detail') }}</p>
          <p class="mt-1 break-all font-mono text-xs text-muted-foreground">{{ c.files }}</p>
        </div>
      </CardContent>
    </Card>

    <p class="text-xs text-muted-foreground">{{ t('fork.footer') }}</p>
  </div>
</template>
