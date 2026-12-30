<script setup lang="ts">
import { menu, PHONE } from './data/menu'

const KEY = 'breakfast-munch:cart'
const items = menu.flatMap(s => s.items)
const cart = ref<Record<string, number>>({})
const open = ref(false)
const customer = reactive({ name: '', phone: '', email: '', address: '', note: '' })
const method = ref<'paystack' | 'bank' | 'whatsapp'>('paystack')
const busy = ref(false)
const error = ref('')
const paid = ref<any>(null)
const { public: cfg } = useRuntimeConfig()

const title = 'The Breakfast Munch | Breakfast delivery, food boxes and office catering'
const description = 'Order English and African breakfast, food boxes, party jollof and fresh juice. Pay online, by transfer or on WhatsApp. Bulk and corporate orders welcome.'
useSeoMeta({ title, description, ogTitle: title, ogDescription: description, ogType: 'website', ogUrl: cfg.siteUrl, ogImage: `${cfg.siteUrl}/og.png`, twitterCard: 'summary_large_image' })
useHead({
  link: [{ rel: 'canonical', href: `${cfg.siteUrl}/` }],
  script: [{ type: 'application/ld+json', innerHTML: JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Restaurant', name: 'The Breakfast Munch', url: cfg.siteUrl, telephone: '+' + PHONE,
    image: `${cfg.siteUrl}/og.png`, servesCuisine: ['Nigerian', 'English breakfast'],
    hasMenu: { '@type': 'Menu', hasMenuSection: menu.map(m => ({ '@type': 'MenuSection', name: m.title, hasMenuItem: m.items.map(i => ({ '@type': 'MenuItem', name: i.name, offers: { '@type': 'Offer', price: i.price, priceCurrency: 'NGN' } })) })) }
  }) }]
})
// Add photos to public/menu and list them here
const PHOTOS: Record<string, string> = {
  'Pancakes/Crepes': 'pancakes', 'Sandwich': 'sandwich', 'Fluffy vanilla waffles': 'waffles',
  'Muffins': 'muffins', 'Mini cake loafs': 'cake', 'Party Jollof + Dodo & Protein': 'jollof'
}
const BANNERS: Record<string, string> = {
  'English breakfast': 'english', 'African food box': 'african-box', 'English combo box': 'english', 'Party combos': 'jollof'
}
const THEME = 'breakfast-munch:theme'
const dark = ref(false)
// Apply a saved theme before first paint to avoid a flash
useHead({ script: [{ innerHTML: `try{var t=localStorage.getItem('${THEME}');if(t)document.documentElement.dataset.theme=t}catch(e){}` }] })
function toggleTheme() {
  dark.value = !dark.value
  const theme = dark.value ? 'dark' : 'light'
  document.documentElement.dataset.theme = theme
  try { localStorage.setItem(THEME, theme) } catch {}
}
// Capture the browser's install event early, before the app has loaded
useHead({ script: [{ innerHTML: "addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__install=e;dispatchEvent(new Event('install-ready'))})" }] })
const canInstall = ref(false)
const isIos = ref(false)
const iosHelp = ref(false)
async function install() {
  if (isIos.value) { iosHelp.value = !iosHelp.value; return }
  const e = (window as any).__install
  if (!e) return
  await e.prompt()
  ;(window as any).__install = null
  canInstall.value = false
}
const bulk = reactive({ type: 'Office and team breakfast', people: 10, date: '', repeat: 'One-off' })

onMounted(async () => {
  // Reveal content as it scrolls into view; only hide what is still below the screen
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => entries.filter(e => e.isIntersecting).forEach((e, n) => {
      const el = e.target as HTMLElement
      el.style.animationDelay = `${n * 80}ms`
      el.classList.replace('wait', 'show')
      observer.unobserve(el)
    }), { rootMargin: '0px 0px -40px' })
    document.querySelectorAll<HTMLElement>('main h2, .banner, main li, #bulk form').forEach(el => {
      if (el.getBoundingClientRect().top < innerHeight) return
      el.classList.add('wait')
      observer.observe(el)
    })
  }
  if (!matchMedia('(display-mode: standalone)').matches && !(navigator as any).standalone) {
    isIos.value = /iphone|ipad|ipod/i.test(navigator.userAgent)
    canInstall.value = isIos.value || !!(window as any).__install
    addEventListener('install-ready', () => { canInstall.value = true })
    addEventListener('appinstalled', () => { canInstall.value = false })
  }
  const saved = document.documentElement.dataset.theme
  dark.value = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  if ('serviceWorker' in navigator && !import.meta.dev) navigator.serviceWorker.register('/sw.js')
  try { cart.value = JSON.parse(localStorage.getItem(KEY) || '{}') || {} } catch {}
  watch(cart, v => { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch {} }, { deep: true })

  const reference = new URLSearchParams(location.search).get('reference')
  if (!reference) return
  try {
    paid.value = await $fetch('/api/pay/verify', { query: { reference } })
    if (paid.value.paid) cart.value = {}
  } catch { paid.value = { paid: false, reference } }
})

const lines = computed(() => items.filter(i => cart.value[i.id]).map(i => ({ ...i, qty: cart.value[i.id]! })))
const count = computed(() => lines.value.reduce((n, l) => n + l.qty, 0))
const total = computed(() => lines.value.reduce((n, l) => n + l.qty * l.price, 0))
const naira = (n: number) => '₦' + n.toLocaleString('en-NG')

function change(id: string, by: number) {
  const qty = (cart.value[id] || 0) + by
  if (qty > 0) cart.value[id] = qty
  else delete cart.value[id]
}
const send = (text: string) => window.open(`https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

async function checkout() {
  error.value = ''
  if (method.value === 'paystack') {
    busy.value = true
    try {
      const { url } = await $fetch<{ url: string }>('/api/pay/init', { method: 'POST', body: { cart: cart.value, ...customer } })
      location.href = url
    } catch { error.value = 'Online payment could not start. Try again, or choose another option.' }
    busy.value = false
    return
  }
  send([
    'Hello Breakfast Munch, I would like to order:',
    ...lines.value.map(l => `${l.qty} x ${l.name} (${l.section}): ${naira(l.qty * l.price)}`),
    `Total: ${naira(total.value)} (before delivery)`,
    method.value === 'bank' && 'Paying by bank transfer. I will attach my receipt.',
    `Name: ${customer.name}`, `Phone: ${customer.phone}`, `Address: ${customer.address}`,
    customer.note && `Note: ${customer.note}`
  ].filter(Boolean).join('\n'))
}
const sendPaid = () => send(`Hello, I have paid ${naira(paid.value.amount)} on Paystack.\nReference: ${paid.value.reference}\n${paid.value.order?.items?.join('\n')}\nName: ${paid.value.order?.name}\nPhone: ${paid.value.order?.phone}\nAddress: ${paid.value.order?.address}\nNote: ${paid.value.order?.note || 'None'}`)
function sendBulk() {
  send(`Hello Breakfast Munch, I have a bulk order enquiry.\nOccasion: ${bulk.type}\nPeople: ${bulk.people}\nDate: ${bulk.date || 'To be agreed'}\nFrequency: ${bulk.repeat}`)
}
</script>

<template>
  <header class="hero">
    <button class="theme" :class="{ on: dark }" type="button" :aria-label="dark ? 'Switch to light mode' : 'Switch to dark mode'" @click="toggleTheme">
      <svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" /></svg>
      <svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z" /></svg>
    </button>
    <img class="logo" src="/logo.png" alt="The Breakfast Munch" width="640" height="480">
    <h1>Running late for work? Breakfast is sorted.</h1>
    <p>English and African meals, small chops, desserts and fresh juice, ordered in a few taps.</p>
    <button class="gold" @click="jump(menu[0]!.slug)">See the menu</button>
  </header>

  <nav aria-label="Menu sections">
    <button v-for="s in menu" :key="s.slug" @click="jump(s.slug)">{{ s.title }}</button>
    <button @click="jump('bulk')">Bulk orders</button>
  </nav>

  <main>
    <div v-if="paid" class="notice" role="status">
      <template v-if="paid.paid"><strong>Payment received.</strong> Send us your order so we can start preparing it.
        <button class="primary" @click="sendPaid">Send paid order on WhatsApp</button></template>
      <template v-else>We could not confirm payment {{ paid.reference }}. If you were charged, message us with that reference.</template>
    </div>
    <section v-for="s in menu" :id="s.slug" :key="s.slug">
      <h2>{{ s.title }}</h2>
      <img v-if="BANNERS[s.title]" class="banner" :src="`/menu/${BANNERS[s.title]}.jpg`" :alt="`${s.title} from The Breakfast Munch`" loading="lazy">
      <ul>
        <li v-for="i in s.items" :key="i.id">
          <img v-if="PHOTOS[i.name]" class="thumb" :src="`/menu/${PHOTOS[i.name]}.jpg`" :alt="i.name" loading="lazy">
          <img v-else class="thumb empty" src="/logo.png" alt="">
          <div><strong>{{ i.name }}</strong><small v-if="i.note">{{ i.note }}</small><span class="price">{{ naira(i.price) }}</span></div>
          
          <div v-if="cart[i.id]" class="step">
            <button :aria-label="`Remove one ${i.name}`" @click="change(i.id, -1)">−</button>
            <b>{{ cart[i.id] }}</b>
            <button :aria-label="`Add one ${i.name}`" @click="change(i.id, 1)">+</button>
          </div>
          <button v-else class="add" :aria-label="`Add ${i.name}`" @click="change(i.id, 1)">Add</button>
        </li>
      </ul>
    </section>

    <section id="bulk">
      <h2>Corporate and bulk orders</h2>
      <p>Meetings, trainings, church programmes, schools and events. Weekly or monthly breakfast subscriptions too.</p>
      <form @submit.prevent="sendBulk">
        <label>Occasion
          <select v-model="bulk.type">
            <option v-for="o in ['Office and team breakfast', 'Meeting or training', 'Event or gathering', 'Church or community programme', 'School or institution']" :key="o">{{ o }}</option>
          </select>
        </label>
        <label>Number of people<input v-model.number="bulk.people" type="number" min="1" required></label>
        <label>Date<input v-model="bulk.date" type="date"></label>
        <label>How often<select v-model="bulk.repeat"><option>One-off</option><option>Weekly</option><option>Monthly</option></select></label>
        <button class="primary">Ask on WhatsApp</button>
      </form>
    </section>
  </main>

  <div v-if="canInstall && !open" class="fab" :class="{ raised: count }">
    <p v-if="iosHelp" class="tip" role="status">In Safari, tap Share, then “Add to Home Screen”.</p>
    <button type="button" aria-label="Download app" @click="install">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>
      <span aria-hidden="true">Download app</span>
    </button>
  </div>

  <Transition name="pop">
  <button v-if="count && !open" class="bar primary" @click="open = true">
    <span>View order ({{ count }})</span><span>{{ naira(total) }}</span>
  </button>
  </Transition>

  <div v-if="open" class="overlay" @click.self="open = false" @keydown.esc="open = false">
    <div class="sheet" role="dialog" aria-modal="true" aria-label="Your order">
      <div class="row"><h2>Your order</h2><button class="add" @click="open = false">Close</button></div>
      <p v-if="!lines.length">Your order is empty. Close this and add a meal.</p>
      <form v-else @submit.prevent="checkout">
        <div v-for="l in lines" :key="l.id" class="row">
          <span>{{ l.name }} <small>{{ l.section }}</small></span>
          <div class="step">
            <button type="button" :aria-label="`Remove one ${l.name}`" @click="change(l.id, -1)">−</button>
            <b>{{ l.qty }}</b>
            <button type="button" :aria-label="`Add one ${l.name}`" @click="change(l.id, 1)">+</button>
          </div>
        </div>
        <p class="row"><strong>Total before delivery</strong><strong>{{ naira(total) }}</strong></p>
        <label>Your name<input v-model.trim="customer.name" required autocomplete="name"></label>
        <label>Phone number<input v-model.trim="customer.phone" type="tel" required autocomplete="tel"></label>
        <label v-if="method === 'paystack'">Email for your receipt<input v-model.trim="customer.email" type="email" required autocomplete="email"></label>
        <label>Delivery address<input v-model.trim="customer.address" required autocomplete="street-address"></label>
        <label>Note (optional)<input v-model.trim="customer.note"></label>
        <fieldset>
          <legend>How would you like to pay?</legend>
          <label><input v-model="method" type="radio" value="paystack"> Card, transfer or USSD (Paystack)</label>
          <label v-if="cfg.accountNumber"><input v-model="method" type="radio" value="bank"> Direct bank transfer</label>
          <label><input v-model="method" type="radio" value="whatsapp"> Arrange on WhatsApp</label>
        </fieldset>
        <p v-if="method === 'bank'" class="notice">{{ cfg.bankName }}<br><strong>{{ cfg.accountNumber }}</strong><br>{{ cfg.accountName }}</p>
        <p v-if="error" role="alert">{{ error }}</p>
        <button class="primary" :disabled="busy">{{ busy ? 'Opening Paystack…' : method === 'paystack' ? `Pay ${naira(total)}` : 'Send order on WhatsApp' }}</button>
      </form>
    </div>
  </div>
</template>

<style>
:root { --bg:#fff; --card:#fff; --ink:#231512; --line:#eadfdc; --red:#8f0e15; --hero:#fffaf0; --btn:#8f0e15; --gold:#e2a712; --r:16px; color-scheme:light; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg:#171110; --card:#221a18; --ink:#f6eeea; --line:#3d302c; --red:#ff8a80; --hero:#1f1715; color-scheme:dark; } }
:root[data-theme="dark"] { --bg:#171110; --card:#221a18; --ink:#f6eeea; --line:#3d302c; --red:#ff8a80; --hero:#1f1715; color-scheme:dark; }
* { box-sizing: border-box; margin: 0; }
body { font: 16px/1.5 'DM Sans', sans-serif; color: var(--ink); background: var(--bg); padding-bottom: 96px; }
h1, h2 { font-family: Fraunces, serif; font-weight: 500; line-height: 1.15; }
button, input, select { font: inherit; color: inherit; }
button { cursor: pointer; border: 0; background: none; border-radius: 99px; }
button:disabled { opacity: .6; }
:focus-visible { outline: 3px solid var(--gold); outline-offset: 2px; }
.hero { position: relative; text-align: center; background: var(--hero); margin: 12px; padding: calc(64px + env(safe-area-inset-top)) 20px 48px; border: 1px solid var(--line); border-radius: 32px; }
.theme { position: absolute; top: calc(14px + env(safe-area-inset-top)); right: 14px; padding: 6px 14px; border: 1px solid var(--line); }
.logo { width: min(320px, 80%); height: auto; background: #fff; border-radius: 32px; margin-bottom: 24px; }
h1 { font-size: clamp(2rem, 8vw, 3.2rem); max-width: 16ch; margin: 0 auto 12px; }
.hero p { max-width: 44ch; margin: 0 auto; opacity: .85; }
.gold { background: var(--gold); color: #231512; font-weight: 700; padding: 12px 24px; margin-top: 24px; }
nav { position: sticky; top: 8px; z-index: 2; display: flex; gap: 8px; overflow-x: auto; margin: 0 12px; padding: 10px; background: var(--card); border: 1px solid var(--line); border-radius: 99px; }
nav button { white-space: nowrap; padding: 6px 14px; border: 1px solid var(--line); }
main { max-width: 960px; margin: auto; padding: 0 16px; }
section { padding-top: 56px; scroll-margin-top: 72px; }
h2 { font-size: 1.8rem; color: var(--red); margin-bottom: 14px; }
ul { list-style: none; padding: 0; display: grid; gap: 10px; }
@media (min-width: 800px) { section ul { grid-template-columns: 1fr 1fr; } }
li { display: grid; grid-template-columns: 1fr auto 96px; gap: 12px; align-items: center; padding: 14px; background: var(--card); border: 1px solid var(--line); border-radius: var(--r); }
small { display: block; opacity: .7; }
.price { font-weight: 700; }
.add, .step { justify-self: end; border: 1.5px solid var(--red); color: var(--red); border-radius: 99px; }
.add { padding: 6px 18px; font-weight: 700; }
.step { display: flex; align-items: center; }
.step button { width: 34px; height: 34px; }
form { display: grid; gap: 12px; margin-top: 16px; }
label { display: grid; gap: 4px; font-weight: 500; }
input, select { width: 100%; padding: 10px 14px; background: var(--card); border: 1px solid var(--line); border-radius: 12px; }
input[type=radio] { width: auto; accent-color: var(--btn); }
fieldset { border: 1px solid var(--line); border-radius: var(--r); padding: 12px; display: grid; gap: 8px; }
fieldset label { display: flex; gap: 8px; align-items: center; }
.primary { background: var(--btn); color: #fff; font-weight: 700; padding: 14px; }
.notice { margin-top: 20px; padding: 16px; border: 1px solid var(--gold); border-radius: var(--r); }
.notice button { display: block; margin-top: 12px; padding-inline: 20px; }
.bar { position: fixed; z-index: 3; left: 16px; right: 16px; bottom: calc(16px + env(safe-area-inset-bottom)); max-width: 680px; margin: auto; display: flex; justify-content: space-between; padding-inline: 24px; }
.overlay { position: fixed; inset: 0; z-index: 4; background: #0009; display: flex; align-items: flex-end; justify-content: center; }
.sheet { width: 100%; max-width: 560px; max-height: 90vh; overflow-y: auto; background: var(--bg); padding: 20px; border: 1px solid var(--line); border-radius: 28px 28px 0 0; }
.row { display: flex; justify-content: space-between; align-items: center; gap: 12px; }

.theme { width: 44px; height: 44px; padding: 0; background: var(--card); }
.theme svg { position: absolute; inset: 10px; width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; transition: transform .5s, opacity .3s; }
.theme .moon, .theme.on .sun { opacity: 0; transform: rotate(-90deg) scale(.4); }
.theme.on .moon { opacity: 1; transform: none; }
.banner { display: block; width: 100%; height: clamp(180px, 36vw, 300px); object-fit: cover; border-radius: var(--r); margin-bottom: 12px; }
li { grid-template-columns: 84px 1fr auto; }
.thumb { width: 84px; height: 84px; object-fit: cover; border-radius: 12px; }
.thumb.empty { object-fit: contain; background: #fff; padding: 6px; opacity: .55; }
.price { display: block; margin-top: 4px; }
body, li, nav, input, select, .hero { transition: background-color .3s, color .3s, border-color .3s; }
@media (prefers-reduced-motion: no-preference) {
  .logo { animation: rise .7s both; }
  .hero h1, .hero p, .gold { animation: rise .7s .15s both; }
  li { transition: transform .25s, box-shadow .25s, background-color .3s; }
  li:hover { transform: translateY(-3px); box-shadow: 0 10px 24px #0002; }
  .thumb { transition: transform .35s; }
  li:hover .thumb:not(.empty) { transform: scale(1.08) rotate(-2deg); }
  button:active { transform: scale(.95); }
  .sheet { animation: up .3s ease-out; }
  .pop-enter-active, .pop-leave-active { transition: transform .3s, opacity .3s; }
  .pop-enter-from, .pop-leave-to { transform: translateY(80px); opacity: 0; }
}
@keyframes rise { from { opacity: 0; transform: translateY(24px); } }
@keyframes up { from { transform: translateY(100%); } }
.fab { position: fixed; z-index: 3; right: 16px; bottom: calc(16px + env(safe-area-inset-bottom)); transition: bottom .3s; }
.fab.raised { bottom: calc(88px + env(safe-area-inset-bottom)); }
.fab button { position: relative; display: grid; place-items: center; width: 56px; height: 56px; border-radius: 50%; background: var(--btn); color: #fff; border: 2px solid var(--gold); box-shadow: 0 8px 20px #0004; }
.fab svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.fab span { position: absolute; right: 68px; white-space: nowrap; padding: 6px 12px; border-radius: 99px; background: var(--ink); color: var(--bg); font-size: .85rem; font-weight: 700; opacity: 0; transform: translateX(8px); pointer-events: none; transition: opacity .2s, transform .2s; }
.fab button:hover span, .fab button:focus-visible span { opacity: 1; transform: none; }
.tip { position: absolute; right: 0; bottom: 68px; width: 220px; padding: 12px; border-radius: var(--r); background: var(--card); border: 1px solid var(--gold); }
.wait { opacity: 0; }
.show { animation: rise .6s ease-out backwards; }
</style>