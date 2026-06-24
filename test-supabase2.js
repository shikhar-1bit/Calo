const { createClient } = require('@supabase/supabase-js');
const supabaseUrl = 'https://gxetcetjdlrcwaflmaep.supabase.co';
const supabaseKey = 'sb_publishable_ifdei4ZXtdCXAVeZRb9iOA_mawEK1qW';
const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
  const { data, error } = await supabase.rpc('get_table_schema', { table_name: 'profiles' });
  console.log('rpc:', error ? error.message : data);
  const { data: d2 } = await supabase.from('profiles').select('*').limit(1);
  console.log('profiles keys:', d2 && d2[0] ? Object.keys(d2[0]) : 'no data');
}
check();
