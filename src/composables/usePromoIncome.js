import { computed, reactive } from 'vue'
import { getApiData, mapTeamInfo, queryMyTeam } from '@/api/myteam'

/**
 * Promotion income shown on the reference-style balance card.
 *
 * The reference site shows "Promotion income" next to the balance on Products,
 * My Products and Account. The backend exposes it as `totalCommission` from
 * `queryMyTeam`; this composable keeps one in-memory value and deduplicates
 * concurrent loads. It is member-scoped, so it is never written to
 * localStorage (same rule as the balance/summary caches).
 */
const state = reactive({ income: '0', loaded: false })

let inFlight = null
/** Invalidates an in-flight response after logout / account switch. */
let version = 0

export function usePromoIncome() {
  const load = () => {
    if (inFlight) return inFlight
    const seq = version
    let request
    request = queryMyTeam()
      .then((res) => {
        const data = getApiData(res)
        if (!data || seq !== version) return
        state.income = mapTeamInfo(data).all_team_income
        state.loaded = true
      })
      .catch(() => {
        /* Interceptor already toasted; keep the previous value. */
      })
      .finally(() => {
        if (inFlight === request) inFlight = null
      })
    inFlight = request
    return request
  }

  return {
    promoIncome: computed(() => state.income),
    loadPromoIncome: load,
  }
}

/**
 * Clear the member-scoped promotion income on logout. Module state survives
 * route/component teardown, so without this the next account could briefly see
 * the previous member's value until the first query returns.
 */
export function resetPromoIncome() {
  version += 1
  state.income = '0'
  state.loaded = false
  inFlight = null
}
