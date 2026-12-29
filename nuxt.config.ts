const siteUrl = (process.env.NUXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')

export default defineNuxtConfig({
  compatibilityDate: '2026-01-01',
  runtimeConfig: {
    paystackSecretKey: '', // NUXT_PAYSTACK_SECRET_KEY (server only)
    public: { siteUrl, bankName: '', accountName: '', accountNumber: '' }
  },
  app: {
    head: {
      htmlAttrs: { lang: 'en-NG' },
      meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' }, { name: 'theme-color', content: '#7a0c12' }],
      link: [
        { rel: 'manifest', href: '/manifest.webmanifest' },
        { rel: 'apple-touch-icon', href: '/icon-192.png' },
        { rel: 'icon', href: '/icon-192.png' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=DM+Sans:wght@400;500;700&display=swap' }
      ]
    }
  }
})
