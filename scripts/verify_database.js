const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const envContent = fs.readFileSync('.env.local', 'utf-8');
const urlMatch = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.+)/);
const keyMatch = envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.+)/);

if (!urlMatch || !keyMatch) {
  console.error('Missing Supabase credentials in .env.local');
  process.exit(1);
}

const supabaseUrl = urlMatch[1].trim();
const supabaseKey = keyMatch[1].trim();
const supabase = createClient(supabaseUrl, supabaseKey);

const requiredTables = [
  'profiles',
  'addresses',
  'restaurants',
  'categories',
  'menu_items',
  'customization_groups',
  'customization_options',
  'coupons',
  'orders',
  'order_items'
];

async function verify() {
  console.log('\n========================================================');
  console.log('       FASOO SUPABASE DATABASE VERIFICATION AUDIT       ');
  console.log('========================================================');
  console.log('Supabase Endpoint:', supabaseUrl);
  console.log('Testing Table Health and Schema Cache...\n');

  let passed = 0;
  let missing = 0;

  for (const table of requiredTables) {
    const { data, error, count } = await supabase
      .from(table)
      .select('*', { count: 'exact' })
      .limit(1);

    if (error) {
      if (error.code === 'PGRST205') {
        console.log(`❌ Table [${table.padEnd(22)}]: NOT CREATED YET (PGRST205)`);
      } else {
        console.log(`⚠️  Table [${table.padEnd(22)}]: ACCESS RESTRICTED (${error.message})`);
      }
      missing++;
    } else {
      console.log(`✅ Table [${table.padEnd(22)}]: EXISTS | Rows: ${count ?? 0}`);
      passed++;
    }
  }

  console.log('--------------------------------------------------------');
  console.log(`Summary: ${passed}/${requiredTables.length} tables verified.`);
  if (missing > 0) {
    console.log(`Action Required: Please run the SQL migration in your Supabase Dashboard SQL Editor.`);
  } else {
    console.log(`All required tables exist and are accessible!`);
  }
  console.log('========================================================\n');
}

verify();

