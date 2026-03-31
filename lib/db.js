import { createClient } from '@supabase/supabase-js'

function getClient() {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY env vars')
  return createClient(url, key)
}

export async function getSubscribers(sport) {
  const supabase = getClient()
  const { data, error } = await supabase
    .from('subscribers')
    .select('email')
    .eq('sport', sport)
    .order('created_at', { ascending: true })
  if (error) throw new Error(error.message)
  return (data || []).map(r => r.email)
}

export async function addSubscriber(sport, email) {
  const supabase = getClient()
  const { error } = await supabase
    .from('subscribers')
    .insert({ sport, email: email.toLowerCase().trim() })
  if (error) {
    if (error.code === '23505') return { success: false, reason: 'already_subscribed' }
    throw new Error(error.message)
  }
  return { success: true }
}

export async function removeSubscriber(sport, email) {
  const supabase = getClient()
  const { data, error } = await supabase
    .from('subscribers')
    .delete()
    .eq('sport', sport)
    .eq('email', email.toLowerCase().trim())
    .select()
  if (error) throw new Error(error.message)
  return (data || []).length > 0
}
