import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

const getUserKeys = (userId) => [
  `calo_food_log_${userId}`,
  `calo_exercise_log_${userId}`,
  `calo_water_log_${userId}`,
  `calo_weight_log_${userId}`,
  `calo_foods_${userId}`,
  `calo_templates_${userId}`,
  `calo_user_${userId}`,
];

export const pushData = async (userId) => {
  if (!userId) return;
  try {
    const keys = getUserKeys(userId);
    const stores = await AsyncStorage.multiGet(keys);
    
    const appData = {};
    stores.forEach(([key, value]) => {
      if (value) {
        try {
          appData[key] = JSON.parse(value);
        } catch (e) {
          appData[key] = value;
        }
      }
    });

    if (Object.keys(appData).length === 0) return;

    const { error } = await supabase
      .from('user_data_sync')
      .upsert({ 
        user_id: userId, 
        app_data: appData,
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' });

    if (error) {
      console.error('Error pushing sync data to Supabase:', error);
    } else {
      console.log('Successfully pushed data to Supabase for user', userId);
    }
  } catch (err) {
    console.error('Failed to sync data to Supabase:', err);
  }
};

export const pullData = async (userId) => {
  if (!userId) return;
  try {
    const { data, error } = await supabase
      .from('user_data_sync')
      .select('app_data')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') { // no rows found = first-time user, totally fine
      console.error('Error pulling sync data from Supabase:', error);
      return;
    }

    if (data && data.app_data) {
      const { app_data } = data;
      const keysToSet = [];

      for (const [key, value] of Object.entries(app_data)) {
        if (getUserKeys(userId).includes(key)) {
          keysToSet.push([key, typeof value === 'string' ? value : JSON.stringify(value)]);
        }
      }

      if (keysToSet.length > 0) {
        await AsyncStorage.multiSet(keysToSet);
        console.log(`Successfully pulled and restored ${keysToSet.length} records from Supabase.`);
      }
    }
  } catch (err) {
    console.error('Failed to pull data from Supabase:', err);
  }
};
