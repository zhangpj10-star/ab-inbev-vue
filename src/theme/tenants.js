/** Tenant configuration: business display data only, no colours or layout components. */
export const tenants = {
  /**
   * Bangladesh: +880 / BDT / Asia/Dhaka (UTC+6, no DST).
   *
   * `walletOnly` is intentionally not set: Bangladesh withdrawals use bank
   * accounts. The wallet-only validation is the Philippine e-wallet rule
   * (10 digits starting with 9) and would reject local 01-prefixed numbers.
   */
  bangladesh: {
    dialCode: '880',
    timezone: 'Asia/Dhaka',
    currencySymbol: '৳',
    currencyCode: 'BDT',
    currencySpace: true,
  },

  /**
   * Philippines: +63 / PHP / ₱ / Asia/Manila (UTC+8, no DST) /
   * ph-rolex.com / English.
   *
   * `walletOnly: true` keeps the e-wallet cash-out form (GCash / Maya style):
   * the account is a 10-digit mobile number starting with 9. Bank withdrawal
   * fields are hidden for this tenant, matching the inherited wework site.
   */
  philippines: {
    dialCode: '63',
    timezone: 'Asia/Manila',
    currencySymbol: '₱',
    currencyCode: 'PHP',
    currencySpace: true,
    walletOnly: true,
  },

  /**
   * Côte d'Ivoire: +225 / XOF / CFA / Africa/Abidjan (UTC+0, no DST) /
   * starbucks-ci.com / French.
   *
   * `walletOnly` is intentionally not set: that flag carries the Philippine
   * e-wallet rule (10 digits starting with 9), which would reject local
   * 0-prefixed mobile numbers. The payout channels themselves come from the
   * site's API configuration.
   */
  cotedivoire: {
    dialCode: '225',
    timezone: 'Africa/Abidjan',
    currencySymbol: 'CFA',
    currencyCode: 'XOF',
    currencySpace: true,
  },

  senegal: {
    dialCode: '221',
    timezone: 'Africa/Dakar',
    currencySymbol: 'CFA',
    currencyCode: 'XOF',
    currencySpace: true,
  },

  /**
   * Uganda: +256 / USh / UGX / Africa/Kampala (UTC+3, no DST) / English.
   * `walletOnly` is intentionally not set: that flag carries the Philippine
   * e-wallet rule (10 digits starting with 9), which would reject Ugandan
   * 0-prefixed 9-digit mobile numbers.
   */
  uganda: {
    dialCode: '256',
    timezone: 'Africa/Kampala',
    currencySymbol: 'USh',
    currencyCode: 'UGX',
    currencySpace: true,
  },

  /**
   * Rwanda: +250 / FRw / RWF / Africa/Kigali (UTC+2, no DST) / English.
   * `walletOnly` is intentionally not set: that flag carries the Philippine
   * e-wallet rule (10 digits starting with 9), which would reject Rwandan
   * 0-prefixed 9-digit mobile numbers.
   */
  rwanda: {
    dialCode: '250',
    timezone: 'Africa/Kigali',
    currencySymbol: 'FRw',
    currencyCode: 'RWF',
    currencySpace: true,
  },

  /**
   * Vietnam: +84 / ₫ / VND / Asia/Ho_Chi_Minh (UTC+7, no DST) / Vietnamese.
   * `walletOnly` is intentionally not set: that flag carries the Philippine
   * e-wallet rule (10 digits starting with 9), which does not match Vietnamese
   * bank accounts.
   */
  vietnam: {
    dialCode: '84',
    timezone: 'Asia/Ho_Chi_Minh',
    currencySymbol: '₫',
    currencyCode: 'VND',
    currencySpace: false,
  },
}
