/**
 * Custom-fork differences shown on /fork-info (list) and /fork-info/:key
 * (detail). `date` is the day the change entered the fork (Beijing time).
 * Keep this list in sync with the feat/split-hid commit history whenever the
 * fork syncs upstream or gains a new customisation.
 *
 * Fork versioning is date based: YYYY.MM.DD-N, where N counts the releases
 * made on that day. The fork's current version is the newest entry's version.
 */
export interface ForkChange {
  key: string
  /** YYYY-MM-DD (Beijing time) when this change was added to the fork. */
  date: string
  files: string
}

export const forkMeta = {
  id: 'egman77-hub/One-KVM',
  base: 'mofeng-git/One-KVM',
  baseSynced: '2026-12-31',
  branch: 'feat/split-hid',
  build: 'CI (GitHub Actions armv7 cross build)',
}

/** Date based fork version for a change: 2027-01-02 -> 2027.01.02-1. */
export function versionFor(date: string, seq = 1): string {
  return `${date.replace(/-/g, '.')}-${seq}`
}

export const forkChanges: ForkChange[] = [
  {
    key: 'split',
    date: '2026-12-31',
    files: 'src/hid/{mod,backend,factory,composite}.rs, src/config/schema/hid.rs, src/otg/service.rs, src/runtime/usb.rs, src/platform/{linux,defaults}.rs, src/web/handlers/config/usb_update.rs, web: HidDriverForm/hidGuide/api/i18n',
  },
  {
    key: 'mouse_only',
    date: '2026-12-31',
    files: 'src/hid/ch9329.rs (WorkerCommand::ResetState + release_state_on_port)',
  },
  {
    key: 'hidg_wait',
    date: '2026-12-18',
    files: 'src/hid/otg.rs, src/otg/service.rs',
  },
  {
    key: 'scrolllock',
    date: '2026-12-21',
    files: 'src/mcp/keyboard.rs',
  },
  {
    key: 'descriptor_gate',
    date: '2026-12-31',
    files: 'src/hid/mod.rs (ch9329_backend 放行 Split)',
  },
  {
    key: 'udc_check',
    date: '2026-12-31',
    files: 'src/web/handlers/config/usb_update.rs',
  },
  {
    key: 'fork_info',
    date: '2026-12-31',
    files: 'web/src/views/ForkInfoView.vue, ForkInfoDetailView.vue, lib/forkChanges.ts + 路由 + 关于页入口',
  },
  {
    key: 'mac_keys',
    date: '2027-01-01',
    files: 'web: ConsoleView.vue normalizeKeyboardCode',
  },
  {
    key: 'screen_group',
    date: '2027-01-01',
    files: 'src/config/schema/targets.rs (TargetScreenConfig/ScreenCalibration), src/hid/{mod.rs,ch9329.rs}, src/targets/{mod.rs,plan.rs}, src/state.rs, web: TargetComputerSettings.vue, ConsoleView.vue',
  },
  {
    key: 'pico_line',
    date: '2027-01-01',
    files: 'src/hid/ch9329.rs (r,<w>,<h> / h / v probe)',
  },
  {
    key: 'crop_borders',
    date: '2027-01-02',
    files: 'web: composables/useVideoContentBox.ts, useVideoScaling.ts, ConsoleView.vue (crop_borders)',
  },
  {
    key: 'calibration_wizard',
    date: '2027-01-02',
    files: 'web: ConsoleView.vue (calibrationCorners/fitAffine/isPlausibleCalibration), ActionBar.vue before-display-controls slot, i18n',
  },
  {
    key: 'console_cursor',
    date: '2027-01-02',
    files: 'web: ConsoleView/HidConfigPopover/TargetComputerSettings/i18n; src/config/schema/targets.rs (show_cursor)',
  },
  {
    key: 'session_keepalive',
    date: '2027-01-02',
    files: 'src/auth/{session.rs,middleware.rs,mod.rs}, src/web/ws.rs, src/hid/websocket.rs, src/web/handlers/config/types.rs, web: lib/sessionExpired.ts, api/request.ts, composables/useWebSocket.ts, useHidWebSocket.ts, AccountSettings.vue',
  },
]

/** Current fork version: the newest change entry's date based version. */
export const forkVersion = (() => {
  const newest = forkChanges.reduce(
    (latest, c) => (c.date > latest ? c.date : latest),
    forkChanges[0]?.date ?? '1970-01-01',
  )
  return versionFor(newest)
})()
