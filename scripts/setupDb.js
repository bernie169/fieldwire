// Run once to create the subscribers table in Supabase.
// Make sure .env.local exists with SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY set.
require('dotenv').config({ path: '.env.local' })
const { createClient } = require('@supabase/supabase-js')

async function setup() {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local')
    process.exit(1)
  }

  const supabase = createClient(url, key)
  console.log('Setting up Fieldwire database...')

  // Create table using Supabase's SQL editor API
  const { error } = await supabase.rpc('exec_sql', {
    sql: `
      CREATE TABLE IF NOT EXISTS subscribers (
        id         SERIAL PRIMARY KEY,
        sport      VARCHAR(20) NOT NULL CHECK (sport IN ('rugby', 'football')),
        email      VARCHAR(255) NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(sport, email)
      );
      CREATE INDEX IF NOT EXISTS idx_subscribers_sport ON subscribers(sport);
    `
  })

  if (error) {
    // Table likely already exists or RPC not available — create via dashboard instead
    console.log('Note: Could not auto-create table via RPC.')
    console.log('Please create it manually in Supabase — see instructions below.')
    console.log('')
    console.log('Go to: Supabase Dashboard → SQL Editor → paste and run this:')
    console.log('')
    console.log(`CREATE TABLE IF NOT EXISTS subscribers (
  id         SERIAL PRIMARY KEY,
  sport      VARCHAR(20) NOT NULL CHECK (sport IN ('rugby', 'football')),
  email      VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(sport, email)
);
CREATE INDEX IF NOT EXISTS idx_subscribers_sport ON subscribers(sport);`)
    console.log('')
  } else {
    console.log('✓ subscribers table ready')
  }

  console.log('Done.')
  process.exit(0)
}

setup().catch(err => {
  console.error('Setup failed:', err.message)
  process.exit(1)
})
