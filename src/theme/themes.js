/**
 * Pure colour themes: colours and gradients only. Layout components and tenant
 * information live elsewhere (planning doc §3.4).
 */
export const themes = {
  abinbev: {
    name: 'abinbev',
    // AB InBev Bangladesh (ab-inbev.my): deep Budweiser red as the action colour,
    // navy for text, and a cool off-white page background. The reference site
    // uses #A22424 for primary buttons and #102F4C for copy, so both are kept
    // here instead of the inherited warm cream palette.
    colors: {
      // Vant primary colour and the base of pill buttons / selected chips.
      primary: '#a22424',
      // Darker red used for pressed states and the footer.
      primaryDark: '#7a1717',
      // Page background: cool light grey (reference body background).
      pageBg: '#f4f6f7',
      // Card background: clean white.
      cardBg: '#ffffff',
      // Navy ink from the reference header / body copy.
      text: '#102f4c',
      // Secondary copy: readable on white (4.56:1) without looking black.
      textMuted: '#6b7785',
      // Functional highlight: the same Budweiser red as the primary action,
      // so prices, selected states and emphatic words stay on-brand.
      accent: '#a22424',
      // Status colours follow the inherited semantic palette.
      statusSuccess: '#13734a',
    },
    gradient: {
      // A subtle top-to-bottom lift on the red pill button.
      btn: 'linear-gradient(180deg, #b22a2a 0%, #a22424 100%)',
    },
  },

  philips: {
    name: 'philips',
    // Bangladesh Philips site (philips-bd.com): the palette mirrors the
    // java01-vue `philips` theme so both H5 builds look like the same site.
    // Philips blue #0079C2 is the action colour, #005A93 the pressed state,
    // #003A66 the navy surface and #00A0E1 the decorative cyan. Prices use the
    // AA-safe blue (4.65:1 on white); cyan stays on dark/decorative surfaces.
    colors: {
      // Philips blue (white text contrast 4.65:1).
      primary: '#0079c2',
      // Darker blue for pressed states and the footer.
      primaryDark: '#005a93',
      // Page background: ice blue-white.
      pageBg: '#f2f8fc',
      // Card background: clean white.
      cardBg: '#ffffff',
      // Navy ink (14.64:1 on white).
      text: '#102a43',
      // Secondary copy: 5.17:1 on white (a touch darker than java01-vue's
      // #7B8794 so small labels stay AA-readable).
      textMuted: '#5f6f7e',
      // The primary blue doubles as the price/emphasis colour (4.65:1).
      accent: '#0079c2',
      // Status colours follow the inherited semantic palette.
      statusSuccess: '#13734a',
    },
    gradient: {
      // Blue -> navy lift on the primary pill button (white text stays AA).
      btn: 'linear-gradient(135deg, #0079c2 0%, #005a93 55%, #003a66 100%)',
    },
  },

  rolex: {
    name: 'rolex',
    // Philippines Rolex site (ph-rolex.com): Rolex green as the primary action,
    // warm ivory surfaces, deep green ink and a functional antique-gold accent.
    // Gold is kept for emphasis and decoration; body copy stays deep green so
    // every white-card combination keeps AA contrast.
    colors: {
      // Rolex green (white text contrast 8.62:1).
      primary: '#00573f',
      // Darker forest green for pressed states and the footer.
      primaryDark: '#003d2c',
      // Page background: warm ivory.
      pageBg: '#f6f3ec',
      // Card background: warm white.
      cardBg: '#fffdf8',
      // Deep green-black ink (15.77:1 on the card).
      text: '#12251f',
      // Secondary copy: 5.38:1 on the card, still soft.
      textMuted: '#646b66',
      // Antique gold for prices / emphatic words (5.11:1 on the card).
      // The brighter #C9A227 is reserved for decorative brand-yellow rules.
      accent: '#8a671f',
      // Status colours follow the inherited semantic palette.
      statusSuccess: '#13734a',
    },
    gradient: {
      // A subtle top-to-bottom lift on the green pill button.
      btn: 'linear-gradient(180deg, #006a4b 0%, #00573f 100%)',
    },
  },

  starbucks: {
    name: 'starbucks',
    // Côte d'Ivoire Starbucks site (starbucks-ci.com): Starbucks green as the
    // primary action, deep espresso green as ink, champagne gold as the
    // decorative accent and a cream page background. The palette mirrors the
    // java01-vue `starbucks` theme; the darker gold #8A6D3B is used for prices
    // so white-card text keeps AA contrast (4.85:1).
    colors: {
      // Starbucks green (white text contrast 6.15:1).
      primary: '#00704a',
      // Deep espresso green for pressed states and the footer.
      primaryDark: '#1e3932',
      // Page background: warm cream.
      pageBg: '#f2f0eb',
      // Card background: clean white.
      cardBg: '#ffffff',
      // Espresso-green ink (12.45:1 on white).
      text: '#1e3932',
      // Secondary copy: 5.33:1 on white (java01-vue uses #8A8A8A, which is
      // too light for small labels).
      textMuted: '#6b6b6b',
      // Antique gold for prices / emphatic words (4.85:1 on white).
      // The brighter #C8A96A is reserved for decorative brand-yellow rules.
      accent: '#8a6d3b',
      // Status colours follow the inherited semantic palette.
      statusSuccess: '#13734a',
    },
    gradient: {
      // Green -> espresso lift on the primary pill button.
      btn: 'linear-gradient(135deg, #00704a 0%, #1e3932 100%)',
    },
  },

  rolexsn: {
    name: 'rolexsn',
    colors: {
      primary: '#00573f',
      primaryDark: '#003d2c',
      pageBg: '#f6f3ec',
      cardBg: '#fffdf8',
      text: '#12251f',
      textMuted: '#646b66',
      accent: '#8a671f',
      statusSuccess: '#13734a',
    },
    gradient: {
      btn: 'linear-gradient(180deg, #00573f 0%, #003d2c 100%)',
    },
  },

  dove: {
    name: 'dove',
    colors: {
      primary: '#4A2318',
      primaryDark: '#33160E',
      pageBg: '#FBF6F0',
      cardBg: '#FFFFFF',
      text: '#3A1E15',
      textMuted: '#6E5A50',
      accent: '#8A5A2B',
      statusSuccess: '#13734a',
    },
    gradient: {
      btn: 'linear-gradient(180deg, #4A2318 0%, #33160E 100%)',
    },
  },
}
