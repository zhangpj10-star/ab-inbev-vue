<template>
  <div class="auth">
    <!-- Full-bleed brand scene with a skin-specific scrim so the white form
         card always has enough contrast. -->
    <div class="auth__bg" aria-hidden="true">
      <img class="auth__bg-img" :src="heroSrc" alt="" />
      <span class="auth__bg-scrim"></span>
    </div>

    <!-- Gold outlined wordmark, matching the reference login/register page. -->
    <div class="auth__brand">{{ brandMark }}</div>

    <WwCard class="auth__card" radius="xl" padding="lg">
      <WwSectionHead class="auth__head" :title="headTitle" :accent="headAccent" />
      <p class="auth__sub">{{ headSub }}</p>

      <form class="auth__form" @submit.prevent="handleSubmit">
        <label class="auth__field">
          <span class="auth__label">{{ t('login.login.phonePlaceholder') }}</span>
          <span class="auth__control">
            <span class="auth__prefix">{{ dialCodeLabel }}</span>
            <input
              class="auth__input"
              type="tel"
              inputmode="numeric"
              maxlength="11"
              autocomplete="off"
              :value="moblie"
              :placeholder="t('login.login.phonePlaceholder')"
              @input="onMobileInput"
            />
          </span>
        </label>

        <label class="auth__field">
          <span class="auth__label">{{ t('login.login.passwordPlaceholder') }}</span>
          <span class="auth__control">
            <input
              class="auth__input"
              :type="showPassword ? 'text' : 'password'"
              maxlength="20"
              autocomplete="off"
              :value="password"
              :placeholder="passwordPlaceholder"
              @input="password = $event.target.value"
            />
            <button
              class="auth__eye"
              type="button"
              :aria-label="showPassword ? t('common.hidePassword') : t('common.showPassword')"
              @click.prevent="showPassword = !showPassword"
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M3.5 12S6.6 6.8 12 6.8 20.5 12 20.5 12 17.4 17.2 12 17.2 3.5 12 3.5 12Z"
                  stroke="currentColor"
                  stroke-width="1.75"
                  stroke-linejoin="round"
                />
                <circle cx="12" cy="12" r="2.6" stroke="currentColor" stroke-width="1.75" />
                <!-- The slash only appears when the password is visible. -->
                <path
                  v-if="showPassword"
                  d="M5 19 19 5"
                  stroke="currentColor"
                  stroke-width="1.75"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          </span>
        </label>

        <template v-if="isRegister">
          <label class="auth__field">
            <span class="auth__label">{{ t('login.reg.confirmPlaceholder') }}</span>
            <span class="auth__control">
              <input
                class="auth__input"
                :type="showConfirm ? 'text' : 'password'"
                maxlength="20"
                autocomplete="off"
                :value="password1"
                :placeholder="t('login.reg.confirmPlaceholder')"
                @input="password1 = $event.target.value"
              />
              <button
                class="auth__eye"
                type="button"
                :aria-label="showConfirm ? t('common.hidePassword') : t('common.showPassword')"
                @click.prevent="showConfirm = !showConfirm"
              >
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M3.5 12S6.6 6.8 12 6.8 20.5 12 20.5 12 17.4 17.2 12 17.2 3.5 12 3.5 12Z"
                    stroke="currentColor"
                    stroke-width="1.75"
                    stroke-linejoin="round"
                  />
                  <circle cx="12" cy="12" r="2.6" stroke="currentColor" stroke-width="1.75" />
                  <path
                    v-if="showConfirm"
                    d="M5 19 19 5"
                    stroke="currentColor"
                    stroke-width="1.75"
                    stroke-linecap="round"
                  />
                </svg>
              </button>
            </span>
          </label>

          <label class="auth__field">
            <span class="auth__label">{{ t('login.reg.invitationPlaceholder') }}</span>
            <span class="auth__control">
              <svg class="auth__field-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4.5 9.5V8A1.5 1.5 0 0 1 6 6.5h12A1.5 1.5 0 0 1 19.5 8v1.5a2.5 2.5 0 0 0 0 5V16a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 16v-1.5a2.5 2.5 0 0 0 0-5Z"
                  stroke="currentColor"
                  stroke-width="1.75"
                  stroke-linejoin="round"
                />
                <path
                  d="M14.6 8.2v1.9M14.6 11.4v1.6M14.6 14.1v1.7"
                  stroke="currentColor"
                  stroke-width="1.75"
                  stroke-linecap="round"
                />
              </svg>
              <!-- maxlength comes from the site rule: the backend may generate
                   4–12 characters, so a hard-coded 6 would truncate valid codes. -->
              <input
                class="auth__input"
                type="text"
                autocapitalize="off"
                autocomplete="off"
                :value="invitation"
                :maxlength="inviteRule.length"
                :readonly="invitationReadonly"
                :placeholder="t('login.reg.invitationPlaceholder')"
                @input="onInvitationInput"
              />
            </span>
          </label>
        </template>

        <div v-else class="auth__remember">
          <button
            class="auth__check"
            :class="{ 'auth__check--on': rememberPassword }"
            type="button"
            role="checkbox"
            :aria-checked="rememberPassword"
            @click.prevent="rememberPassword = !rememberPassword"
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="m6.5 12.5 3.5 3.5 7.5-8"
                stroke="currentColor"
                stroke-width="2.6"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
          <span class="auth__remember-label" @click="rememberPassword = !rememberPassword">
            {{ t('login.login.rememberPassword') }}
          </span>
          <button class="auth__forgot" type="button" @click="goForgotPassword">
            {{ t('login.login.forgotPassword') }}
          </button>
        </div>
      </form>

      <div v-if="isRegister" class="auth__welcome">
        <span class="auth__welcome-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path
              d="M4.8 8.6h14.4v10.6a1.6 1.6 0 0 1-1.6 1.6H6.4a1.6 1.6 0 0 1-1.6-1.6V8.6ZM3.6 8.6h16.8M12 8.6v12.2"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <path
              d="M12 8.4C12 5.9 10.2 4 8.2 4 6.4 4 5.2 5 5.2 6.3c0 1.4 1.4 2.1 3.3 2.1H12Zm0 0c0-2.5 1.8-4.4 3.8-4.4 1.8 0 3 1 3 2.3 0 1.4-1.4 2.1-3.3 2.1H12Z"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linejoin="round"
            />
          </svg>
        </span>
        <span class="auth__welcome-text">
          <span class="auth__welcome-kicker">{{ t('login.reg.welcomeKicker') }}</span>
          <span class="auth__welcome-line">{{ t('login.reg.welcomeText') }}</span>
        </span>
      </div>

      <div class="auth__actions">
        <WwPillButton block :loading="submitting" @click="handleSubmit">
          {{ submitLabel }}
        </WwPillButton>
      </div>

      <div class="auth__footer">
        <span class="auth__footer-text">{{ footerText }}</span>
        <button class="auth__switch" type="button" @click="handleSwitch">
          {{ footerLink }}
        </button>
      </div>
    </WwCard>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import WwCard from '@/components/base/WwCard.vue'
import WwPillButton from '@/components/base/WwPillButton.vue'
import WwSectionHead from '@/components/base/WwSectionHead.vue'
import { assetUrl } from '@/utils/asset'
import { resolveBrandMark } from '@/theme/skinContext'
import { useLogin } from '@/composables/useLogin'
import { useRegister } from '@/composables/useRegister'

/**
 * Login / register page (same component for both routes).
 *
 * Layout follows the brand reference: a full-bleed brand image behind a
 * centred white card, a gold outlined wordmark at the top and a brand-coloured
 * primary action. Business behaviour is unchanged: route meta decides login vs
 * register, and the invite-code / remember-password rules live in their
 * composables.
 */
const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const isRegister = computed(() => route.meta.authMode === 'register' || route.name === 'Register')

// Skin-level wordmark (skins.js brandMark), e.g. "ab-inbev" / "ROLEX".
const brandMark = resolveBrandMark()
// Brand hero: shared by login and register.
const heroSrc = assetUrl('auth/photo-hero-lobby.jpg')

const login = useLogin()
const register = useRegister()

// Fields shared by both modes, switched by the current route meta.
const pickField = (loginRef, registerRef) =>
  computed({
    get: () => (isRegister.value ? registerRef.value : loginRef.value),
    set: (value) => {
      if (isRegister.value) registerRef.value = value
      else loginRef.value = value
    },
  })

const moblie = pickField(login.moblie, register.moblie)
const password = pickField(login.password, register.password)
const submitting = computed(() =>
  isRegister.value ? register.submitting.value : login.submitting.value,
)
const dialCodeLabel = computed(() =>
  isRegister.value ? register.dialCodeLabel.value : login.dialCodeLabel.value,
)

const showPassword = ref(false)
const showConfirm = ref(false)
const rememberPassword = login.rememberPassword
const password1 = register.password1
const invitation = register.invitation
const invitationReadonly = register.invitationReadonly
const inviteRule = register.inviteRule
const onInvitationInput = register.onInvitationInput

const onMobileInput = (event) => {
  if (isRegister.value) register.onMobileInput(event)
  else login.onMobileInput(event)
}

const headTitle = computed(() => (isRegister.value ? t('login.reg.title') : t('login.login.title')))
const headAccent = computed(() =>
  isRegister.value ? t('login.reg.titleAccent') : t('login.login.titleAccent'),
)
const headSub = computed(() =>
  isRegister.value ? t('login.reg.subtitle') : t('login.login.subtitle'),
)
const passwordPlaceholder = computed(() =>
  isRegister.value ? t('login.reg.passwordPlaceholder') : t('login.login.passwordPlaceholder'),
)
const submitLabel = computed(() =>
  isRegister.value ? t('login.reg.submit') : t('login.login.submit'),
)
const footerText = computed(() =>
  isRegister.value ? t('login.reg.alreadyRegistered') : t('login.login.noAccount'),
)
const footerLink = computed(() =>
  isRegister.value ? t('login.reg.logIn') : t('login.login.signUp'),
)

const handleSubmit = () => {
  if (isRegister.value) register.handleRegister()
  else login.handleLogin()
}

const handleSwitch = () => {
  if (isRegister.value) register.goLogin()
  else login.goRegister()
}

/** Forgot password is a static support page (the backend has no reset API). */
const goForgotPassword = () => {
  router.push('/forgot-password')
}
</script>

<style scoped lang="scss">
.auth {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 100vh;
  padding: 92px 16px calc(32px + env(safe-area-inset-bottom, 0px));
  background: var(--auth-bg, #0b2136);
}

/* ---- Full-bleed brand background ---- */
.auth__bg {
  position: fixed;
  inset: 0;
  z-index: 0;
  background: var(--auth-bg-gradient, linear-gradient(160deg, #102f4c 0%, #0b2136 100%));
}

.auth__bg-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

/* Skin-specific scrim: keeps the image visible while making white cards readable. */
.auth__bg-scrim {
  position: absolute;
  inset: 0;
  background: var(
    --auth-scrim,
    linear-gradient(180deg, rgba(4, 20, 36, 0.12) 0%, rgba(4, 20, 36, 0.64) 100%),
    radial-gradient(80% 60% at 50% 30%, rgba(4, 20, 36, 0) 0%, rgba(4, 20, 36, 0.16) 100%)
  );
}

.auth__brand {
  position: absolute;
  z-index: 2;
  top: calc(24px + env(safe-area-inset-top, 0px));
  left: 20px;
  display: inline-flex;
  align-items: center;
  height: 38px;
  padding: 0 18px;
  border: 1.5px solid var(--brand-yellow);
  border-radius: var(--radius-full);
  background: var(--auth-brand-bg, rgba(4, 20, 36, 0.28));
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  color: var(--brand-yellow);
  font-size: 17px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

/* ---- Form card ---- */
.auth__card {
  position: relative;
  z-index: 1;
  width: 100%;
  box-shadow: 0 24px 70px -20px rgba(0, 0, 0, 0.55);
}

.auth__head :deep(.ww-head__title) {
  font-family: var(--font-sans);
  font-size: 26px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--color-accent);
}

.auth__head :deep(.ww-em) {
  font-style: normal;
}

.auth__sub {
  margin-top: 8px;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--color-text-muted);
}

.auth__form {
  display: flex;
  flex-direction: column;
  gap: 13px;
  margin-top: 18px;
}

.auth__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.auth__label {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--color-text);
}

.auth__control {
  display: flex;
  align-items: center;
  height: 48px;
  overflow: hidden;
  border: 1px solid var(--color-divider);
  border-radius: 10px;
  background: var(--color-card-bg);
  transition: border-color var(--duration-fast) var(--ease-standard);
}

.auth__control:focus-within {
  border-color: var(--color-primary);
}

.auth__prefix {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  align-self: stretch;
  padding: 0 12px;
  border-right: 1px solid var(--color-divider);
  color: var(--color-accent);
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
}

.auth__field-icon {
  flex: none;
  width: 20px;
  height: 20px;
  margin-left: 12px;
  color: var(--color-placeholder);
}

.auth__input {
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0 12px;
  color: var(--color-text);
  font-size: 15px;

  &:read-only {
    color: var(--color-text-muted);
  }
}

.auth__field-icon + .auth__input {
  padding-left: 8px;
}

.auth__eye {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 100%;
  color: var(--color-text-muted);

  svg {
    width: 21px;
    height: 21px;
  }
}

/* ---- Remember me / forgot password ---- */
.auth__remember {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 2px;
}

.auth__check {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border: 1.5px solid var(--color-divider);
  border-radius: 5px;
  background: var(--color-card-bg);
  color: var(--color-primary-foreground);

  svg {
    width: 14px;
    height: 14px;
    opacity: 0;
  }
}

.auth__check--on {
  border-color: var(--color-primary);
  background: var(--color-primary);

  svg {
    opacity: 1;
  }
}

.auth__remember-label {
  font-size: 14px;
  color: var(--color-text);
}

.auth__forgot {
  margin-left: auto;
  font-size: 14px;
  font-weight: 600;
  color: var(--color-accent);
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* ---- Welcome strip (register only; no amount, see plan §4.4.2) ---- */
.auth__welcome {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
  padding: 12px;
  border: 1px solid var(--color-accent-surface);
  border-radius: var(--radius-sm);
  background: var(--color-accent-50);
}

.auth__welcome-icon {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--color-accent);
  color: var(--color-primary-foreground);

  svg {
    width: 22px;
    height: 22px;
  }
}

.auth__welcome-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.auth__welcome-kicker {
  @include mono-label;

  color: var(--color-text-muted);
}

.auth__welcome-line {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.35;
  color: var(--color-text);
}

/* ---- Primary action / footer ---- */
.auth__actions {
  margin-top: 18px;
}

.auth__footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  margin-top: 16px;
  font-size: 13.5px;
}

.auth__footer-text {
  color: var(--color-text-muted);
}

.auth__switch {
  font-weight: 600;
  color: var(--color-accent);
}

@media (max-height: 720px) {
  .auth {
    justify-content: flex-start;
  }
}
</style>
