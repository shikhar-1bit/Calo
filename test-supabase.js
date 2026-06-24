const { createClient } = require('@supabase/supabase-js');
const supabaseUrl = 'https://gxetcetjdlrcwaflmaep.supabase.co';
const supabaseKey = 'sb_publishable_ifdei4ZXtdCXAVeZRb9iOA_mawEK1qW';
const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
  const { data, error } = await supabase.from('profiles').select('*').limit(1);
  console.log('profiles table:', error ? error.message : 'exists');
  
  const { data2, error2 } = await supabase.from('user_data').select('*').limit(1);
  console.log('user_data table:', error2 ? error2.message : 'exists');
}
check();
