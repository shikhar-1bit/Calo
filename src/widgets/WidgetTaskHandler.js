import React from 'react';
import { registerWidgetTaskHandler, requestWidgetUpdate } from 'react-native-android-widget';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CaloWidgetUI } from './CaloWidgetUI';
import { PRELOADED_FOODS } from '../data/foods';

export async function widgetTaskHandler() {
  try {
    const userId = await AsyncStorage.getItem('calo_current_user_id');
    if (!userId) {
      requestWidgetUpdate({
        widgetName: 'CaloWidget',
        renderWidget: () => <CaloWidgetUI data={{ remaining: 0, eatenPct: 0, carbsPct: 0, proteinPct: 0, isDark: true }} />,
      });
      return;
    }

    const [flStr, usrStr, emStr, fdStr, elStr] = await Promise.all([
      AsyncStorage.getItem(`calo_food_log_${userId}`),
      AsyncStorage.getItem(`calo_user_${userId}`),
      AsyncStorage.getItem('calo_exercise_mode'),
      AsyncStorage.getItem(`calo_foods_${userId}`),
      AsyncStorage.getItem(`calo_exercise_log_${userId}`),
    ]);

    const foodLog = flStr ? JSON.parse(flStr) : [];
    const profile = usrStr ? JSON.parse(usrStr) : {};
    const customFoods = fdStr ? JSON.parse(fdStr).filter(f => f.is_custom) : [];
    const allFoods = [...customFoods, ...PRELOADED_FOODS];
    const exerciseMode = emStr || 'net';

    const exerciseLog = elStr ? JSON.parse(elStr) : [];
    const todayStr = new Date().toISOString().split('T')[0];
    const dayFoodLog = foodLog.filter(e => e.date === todayStr);
    const dayExerciseLog = exerciseLog.filter(e => e.date === todayStr);

    const totals = dayFoodLog.reduce((acc, entry) => {
      const food = entry.customFoodData || allFoods.find(f => f.id === entry.foodId);
      if (!food) return acc;
      const mult = entry.qty / 100;
      acc.calories += food.calories * mult;
      acc.protein += food.protein * mult;
      acc.carbs += food.carbs * mult;
      acc.fat += food.fat * mult;
      return acc;
    }, { calories: 0, protein: 0, carbs: 0, fat: 0 });

    const goalCalories = profile.calories || 2000;
    const carbsGoal = profile.carbs || 250;
    const proteinGoal = profile.protein || 120;

    const eaten = totals.calories;
    const burned = dayExerciseLog.reduce((acc, entry) => acc + (entry.calories || 0), 0);
    const netCalories = exerciseMode === 'net' ? eaten - burned : eaten;

    const eatenPct = goalCalories > 0 ? eaten / (exerciseMode === 'net' ? (goalCalories + burned) : goalCalories) : 0;
    const carbsPct = carbsGoal > 0 ? totals.carbs / carbsGoal : 0;
    const proteinPct = proteinGoal > 0 ? totals.protein / proteinGoal : 0;
    const remaining = goalCalories - netCalories;

    const widgetData = {
      remaining,
      eatenPct,
      carbsPct,
      proteinPct,
      isDark: true
    };

    requestWidgetUpdate({
      widgetName: 'CaloWidget',
      renderWidget: () => <CaloWidgetUI data={widgetData} />,
    });
  } catch (e) {
    console.error('Widget update failed:', e);
  }
}

export function setupWidgetTaskHandler() {
  registerWidgetTaskHandler(widgetTaskHandler);
}

export function triggerWidgetUpdate() {
  widgetTaskHandler();
}
