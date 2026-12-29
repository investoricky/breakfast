export default defineEventHandler(async (event) => {
  const reference = String(getQuery(event).reference || '')
  if (!/^[\w.=-]+$/.test(reference)) throw createError({ statusCode: 400 })
  const { paystackSecretKey } = useRuntimeConfig(event)
  const { data } = await $fetch<any>(`https://api.paystack.co/transaction/verify/${reference}`, {
    headers: { Authorization: `Bearer ${paystackSecretKey}` }
  })
  return { paid: data.status === 'success', amount: data.amount / 100, reference, order: data.metadata }
})
