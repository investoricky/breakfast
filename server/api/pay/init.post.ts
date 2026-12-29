import { menu } from '../../../data/menu'

// Prices are recalculated here so a customer cannot edit the amount in the browser
export default defineEventHandler(async (event) => {
  const { cart, email, name, phone, address, note } = await readBody(event)
  const lines = menu.flatMap(s => s.items)
    .map(i => ({ ...i, qty: Number(cart?.[i.id]) || 0 }))
    .filter(i => Number.isInteger(i.qty) && i.qty > 0 && i.qty <= 200)
  if (!lines.length || !email || !name || !phone || !address)
    throw createError({ statusCode: 400, statusMessage: 'Order details are incomplete' })

  const { paystackSecretKey, public: { siteUrl } } = useRuntimeConfig(event)
  const res = await $fetch<{ data: { authorization_url: string } }>('https://api.paystack.co/transaction/initialize', {
    method: 'POST',
    headers: { Authorization: `Bearer ${paystackSecretKey}` },
    body: {
      email,
      amount: lines.reduce((n, l) => n + l.qty * l.price, 0) * 100,
      currency: 'NGN',
      callback_url: `${siteUrl}/`,
      metadata: { name, phone, address, note, items: lines.map(l => `${l.qty} x ${l.name} (${l.section})`) }
    }
  })
  return { url: res.data.authorization_url }
})
