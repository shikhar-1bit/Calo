import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, KeyboardAvoidingView, Platform, Alert
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useCustomAlert } from '../contexts/AlertContext';
import { spacing, radius, typography } from '../lib/theme';

export default function CustomFoodScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { showAlert } = useCustomAlert();
  const c = theme.colors;
  const insets = useSafeAreaInsets();

  const [cfName, setCfName] = useState('');
  const [cfServing, setCfServing] = useState('100');
  const [cfLabel, setCfLabel] = useState('');
  const [cfCal, setCfCal] = useState('');
  const [cfPro, setCfPro] = useState('');
  const [cfCarb, setCfCarb] = useState('');
  const [cfFat, setCfFat] = useState('');
  const [cfFib, setCfFib] = useState('');
  const [cfSug, setCfSug] = useState('');
  const [cfSod, setCfSod] = useState('');

  const handleSaveCustomFood = async () => {
    if (!cfName.trim() || !cfCal.trim()) {
      showAlert('Error', 'Food name and calories are required.');
      return;
    }
    const newFood = {
      id: 'custom_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
      name: cfName.trim(),
      calories: parseFloat(cfCal) || 0,
      protein: parseFloat(cfPro) || 0,
      carbs: parseFloat(cfCarb) || 0,
      fat: parseFloat(cfFat) || 0,
      fiber: parseFloat(cfFib) || 0,
      sugar: parseFloat(cfSug) || 0,
      sodium: parseFloat(cfSod) || 0,
      default_serving_g: parseFloat(cfServing) || 100,
      default_serving_label: cfLabel.trim() || '1 serving',
      is_custom: true,
      created_at: new Date().toISOString()
    };

    try {
      const stored = await AsyncStorage.getItem(`calo_foods_${user.id}`);
      let foods = stored ? JSON.parse(stored) : [];
      foods = foods.filter(f => f.is_custom);
      foods.unshift(newFood);
      await AsyncStorage.setItem(`calo_foods_${user.id}`, JSON.stringify(foods));
      
      if (route.params?.onFoodCreated) {
        route.params.onFoodCreated(newFood);
      }
      navigation.goBack();
    } catch (e) {
      console.error('Failed to save custom food', e);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={{ flex: 1, backgroundColor: c.bg }} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom, paddingHorizontal: spacing.lg }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg, paddingTop: spacing.md }}>
          <Text style={{ color: c.textPrimary, fontSize: typography.sizes.h2, fontWeight: typography.weights.bold }}>Add Custom Food</Text>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: spacing.xs }}>
            <Text style={{ color: c.textSecondary, fontWeight: typography.weights.bold, fontSize: typography.sizes.md }}>Cancel</Text>
          </TouchableOpacity>
        </View>
        
        <ScrollView 
          contentContainerStyle={{ paddingBottom: spacing.xl }} 
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.label, { color: c.textSecondary }]}>Food Name *</Text>
          <TextInput style={[styles.input, { backgroundColor: c.inputBg, borderColor: c.border, color: c.textPrimary, marginBottom: spacing.md }]} placeholder="e.g. Masala Dosa" placeholderTextColor={c.textMuted} value={cfName} onChangeText={setCfName} />
          
          <Text style={[styles.label, { color: c.textSecondary }]}>Default Serving (g)</Text>
          <TextInput style={[styles.input, { backgroundColor: c.inputBg, borderColor: c.border, color: c.textPrimary, marginBottom: spacing.md }]} placeholder="100" placeholderTextColor={c.textMuted} keyboardType="numeric" value={cfServing} onChangeText={setCfServing} />
          
          <Text style={[styles.label, { color: c.textSecondary }]}>Serving Label</Text>
          <TextInput style={[styles.input, { backgroundColor: c.inputBg, borderColor: c.border, color: c.textPrimary, marginBottom: spacing.lg }]} placeholder="e.g. 1 serving, 1 bowl" placeholderTextColor={c.textMuted} value={cfLabel} onChangeText={setCfLabel} />
          
          <Text style={[styles.sectionLabel, { color: c.textMuted }]}>Nutrition per 100g</Text>
          
          <Text style={[styles.label, { color: c.textSecondary }]}>Calories (kcal) *</Text>
          <TextInput style={[styles.input, { backgroundColor: c.inputBg, borderColor: c.border, color: c.textPrimary, marginBottom: spacing.md }]} placeholder="0" placeholderTextColor={c.textMuted} keyboardType="numeric" value={cfCal} onChangeText={setCfCal} />
          
          <Text style={[styles.label, { color: c.textSecondary }]}>Protein (g)</Text>
          <TextInput style={[styles.input, { backgroundColor: c.inputBg, borderColor: c.border, color: c.textPrimary, marginBottom: spacing.md }]} placeholder="0" placeholderTextColor={c.textMuted} keyboardType="numeric" value={cfPro} onChangeText={setCfPro} />
          
          <Text style={[styles.label, { color: c.textSecondary }]}>Carbohydrates (g)</Text>
          <TextInput style={[styles.input, { backgroundColor: c.inputBg, borderColor: c.border, color: c.textPrimary, marginBottom: spacing.md }]} placeholder="0" placeholderTextColor={c.textMuted} keyboardType="numeric" value={cfCarb} onChangeText={setCfCarb} />
          
          <Text style={[styles.label, { color: c.textSecondary }]}>Fats (g)</Text>
          <TextInput style={[styles.input, { backgroundColor: c.inputBg, borderColor: c.border, color: c.textPrimary, marginBottom: spacing.md }]} placeholder="0" placeholderTextColor={c.textMuted} keyboardType="numeric" value={cfFat} onChangeText={setCfFat} />
          
          <Text style={[styles.label, { color: c.textSecondary }]}>Fiber (g)</Text>
          <TextInput style={[styles.input, { backgroundColor: c.inputBg, borderColor: c.border, color: c.textPrimary, marginBottom: spacing.md }]} placeholder="0" placeholderTextColor={c.textMuted} keyboardType="numeric" value={cfFib} onChangeText={setCfFib} />
          
          <Text style={[styles.label, { color: c.textSecondary }]}>Sugar (g)</Text>
          <TextInput style={[styles.input, { backgroundColor: c.inputBg, borderColor: c.border, color: c.textPrimary, marginBottom: spacing.md }]} placeholder="0" placeholderTextColor={c.textMuted} keyboardType="numeric" value={cfSug} onChangeText={setCfSug} />
          
          <Text style={[styles.label, { color: c.textSecondary }]}>Sodium (mg)</Text>
          <TextInput style={[styles.input, { backgroundColor: c.inputBg, borderColor: c.border, color: c.textPrimary, marginBottom: spacing.xl }]} placeholder="0" placeholderTextColor={c.textMuted} keyboardType="numeric" value={cfSod} onChangeText={setCfSod} />
          
          <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: theme.dark ? '#fff' : '#000', marginBottom: spacing.xl }]} onPress={handleSaveCustomFood}>
            <Text style={[styles.primaryBtnText, { color: theme.dark ? '#000' : '#fff' }]}>Save Food</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium, marginBottom: spacing.xs },
  sectionLabel: { fontSize: typography.sizes.xs, fontWeight: typography.weights.bold, textTransform: 'uppercase', marginBottom: spacing.md },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: typography.sizes.body,
  },
  primaryBtn: {
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: typography.sizes.body,
    fontWeight: typography.weights.semibold,
  },
});
