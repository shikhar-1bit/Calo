import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, KeyboardAvoidingView, Platform, Alert
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Trash2 } from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useCustomAlert } from '../contexts/AlertContext';
import { spacing, radius, typography } from '../lib/theme';

export default function CreateTemplateScreen({ navigation }) {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { showAlert } = useCustomAlert();
  const c = theme.colors;
  const insets = useSafeAreaInsets();

  const [draftTemplateName, setDraftTemplateName] = useState('');
  const [draftTemplateFoods, setDraftTemplateFoods] = useState([]);

  const handleAddFood = (food) => {
    setDraftTemplateFoods(prev => [...prev, { ...food, logQty: food.default_serving_g || 100 }]);
  };

  const updateDraftQty = (index, text) => {
    const updated = [...draftTemplateFoods];
    updated[index].logQty = text;
    setDraftTemplateFoods(updated);
  };

  const removeDraftFood = (index) => {
    const updated = [...draftTemplateFoods];
    updated.splice(index, 1);
    setDraftTemplateFoods(updated);
  };

  const handleSaveTemplate = async () => {
    if (!draftTemplateName.trim()) {
      showAlert('Error', 'Template name is required.');
      return;
    }
    if (draftTemplateFoods.length === 0) {
      showAlert('Error', 'Add at least one food to the template.');
      return;
    }
    
    const cleanedFoods = draftTemplateFoods.map(f => ({
      ...f,
      logQty: parseFloat(f.logQty) || (f.default_serving_g || 100)
    }));

    const newTemplate = {
      id: 'tpl_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
      name: draftTemplateName.trim(),
      foods: cleanedFoods,
      created_at: new Date().toISOString()
    };

    try {
      const stored = await AsyncStorage.getItem(`calo_templates_${user.id}`);
      const templates = stored ? JSON.parse(stored) : [];
      templates.unshift(newTemplate);
      await AsyncStorage.setItem(`calo_templates_${user.id}`, JSON.stringify(templates));
      navigation.goBack();
    } catch (e) {
      console.error('Failed to save template', e);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={{ flex: 1, backgroundColor: c.bg }} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom, paddingHorizontal: spacing.lg }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg, paddingTop: spacing.md }}>
          <Text style={{ color: c.textPrimary, fontSize: typography.sizes.h2, fontWeight: typography.weights.bold }}>Create Template</Text>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: spacing.xs }}>
            <Text style={{ color: c.textSecondary, fontWeight: typography.weights.bold, fontSize: typography.sizes.md }}>Cancel</Text>
          </TouchableOpacity>
        </View>

        <ScrollView 
          contentContainerStyle={{ paddingBottom: spacing.xl }} 
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.label, { color: c.textSecondary, marginBottom: spacing.xs }]}>Template Name *</Text>
          <TextInput 
            style={[styles.input, { backgroundColor: c.inputBg, borderColor: c.border, color: c.textPrimary, marginBottom: spacing.md }]} 
            placeholder="e.g. My Perfect Breakfast" 
            placeholderTextColor={c.textMuted} 
            value={draftTemplateName} 
            onChangeText={setDraftTemplateName} 
          />

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.md, marginBottom: spacing.sm }}>
            <Text style={[styles.sectionLabel, { color: c.textMuted, marginBottom: 0 }]}>Foods in Template</Text>
            <TouchableOpacity 
              onPress={() => navigation.navigate('Library', { onSelectFood: handleAddFood })}
              style={{ flexDirection: 'row', alignItems: 'center' }}
            >
              <Text style={{ color: c.accent, fontWeight: typography.weights.medium, marginRight: 4 }}>+ Add Food</Text>
            </TouchableOpacity>
          </View>

          {draftTemplateFoods.length === 0 ? (
            <View style={{ padding: spacing.lg, alignItems: 'center', borderWidth: 1, borderColor: c.border, borderRadius: radius.md, borderStyle: 'dashed', marginBottom: spacing.lg }}>
              <Text style={{ color: c.textMuted, fontSize: typography.sizes.body }}>No foods added yet.</Text>
            </View>
          ) : (
            <View style={{ marginBottom: spacing.lg }}>
              {draftTemplateFoods.map((item, idx) => (
                <View key={idx} style={[styles.draftItem, { backgroundColor: c.card, borderColor: c.border }]}>
                  <View style={{ flex: 1, marginRight: spacing.sm }}>
                    <Text style={[styles.draftName, { color: c.textPrimary }]} numberOfLines={1}>{item.name}</Text>
                    <Text style={[styles.draftCal, { color: c.textSecondary }]}>
                      {Math.round(item.calories * (parseFloat(item.logQty) || 0) / 100)} kcal
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <TextInput 
                      style={[styles.draftQtyInput, { backgroundColor: c.inputBg, borderColor: c.border, color: c.textPrimary }]}
                      keyboardType="numeric"
                      value={item.logQty.toString()}
                      onChangeText={(val) => updateDraftQty(idx, val)}
                    />
                    <Text style={{ color: c.textMuted, marginLeft: 4, marginRight: spacing.sm, fontSize: typography.sizes.sm }}>g</Text>
                    
                    <TouchableOpacity onPress={() => removeDraftFood(idx)} style={{ padding: spacing.xs }}>
                      <Trash2 color="#FF3B30" size={18} strokeWidth={2} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}

          <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: theme.dark ? '#fff' : '#000', marginBottom: spacing.xl }]} onPress={handleSaveTemplate}>
            <Text style={[styles.primaryBtnText, { color: theme.dark ? '#000' : '#fff' }]}>Save Template</Text>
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
  draftItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
    marginBottom: spacing.xs,
  },
  draftName: {
    fontSize: typography.sizes.body,
    fontWeight: typography.weights.medium,
  },
  draftCal: {
    fontSize: typography.sizes.sm,
  },
  draftQtyInput: {
    width: 60,
    height: 36,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xs,
    textAlign: 'center',
    fontSize: typography.sizes.body,
  },
  primaryBtn: {
    height: 50,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: typography.sizes.body,
    fontWeight: typography.weights.semibold,
  },
});
