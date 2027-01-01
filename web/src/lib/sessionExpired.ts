import { toast } from 'vue-sonner'
import i18n from '@/i18n'
import router from '@/router'
import { useAuthStore } from '@/stores/auth'

/** Close code the controller sends when the session ended under the client. */
export const SESSION_CLOSED_CODE = 4401
/** Reason string that goes with {@link SESSION_CLOSED_CODE}. */
export const SESSION_CLOSED_REASON = 'session expired'

let lastHandledAt = 0

/**
 * The controller ended our session (expired, revoked, logged in elsewhere).
 * Every socket and stream dies at once — video freezes and clicks do nothing.
 * Without this the console just sits there retrying and the user cannot tell
 * what broke. Clear the auth state and go to the login page, remembering where
 * we were so the login returns to it.
 */
export function handleSessionExpired(reason?: string) {
  const now = Date.now()
  // Several sockets/requests report the same event within a few ms.
  if (now - lastHandledAt < 3000) return
  lastHandledAt = now

  const authStore = useAuthStore()
  authStore.clearSession()

  const current = router.currentRoute.value
  if (current.meta.requiresAuth === false) return

  toast.error(i18n.global.t('auth.sessionExpired'), {
    description: reason && reason !== SESSION_CLOSED_REASON
      ? reason
      : i18n.global.t('auth.sessionExpiredDesc'),
    duration: 5000,
  })
  void router.replace({
    name: 'Login',
    query: current.fullPath && current.fullPath !== '/' ? { redirect: current.fullPath } : undefined,
  })
}
