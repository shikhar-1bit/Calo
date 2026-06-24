import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { spacing, radius, typography } from '../lib/theme';

export default function TemplatesScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { user } = useAuth();
  const c = theme.colors;
  const insets = useSafeAreaInsets();

  const [templates, setTemplates] = useState([]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadTemplates();
    });
    return unsubscribe;
  }, [navigation]);

  const loadTemplates = async () => {
    try {
      const stored = await AsyncStorage.getItem(`calo_templates_${user.id}`);
      setTemplates(stored ? JSON.parse(stored) : []);
    } catch (e) {
      console.error('Failed to load templates', e);
    }
  };

  const handleSelectTemplate = (template) => {
    if (route.params?.onLogTemplate) {
      route.params.onLogTemplate(template);
    }
    navigation.goBack();
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity 
      style={[styles.templateItem, { backgroundColor: c.card, borderColor: c.border }]}
      onPress={() => handleSelectTemplate(item)}
    >
      <View style={styles.templateHeader}>
        <Text style={[styles.templateName, { color: c.textPrimary }]}>{item.name}</Text>
        <Text style={[styles.templateTotal, { color: c.textSecondary }]}>
          {Math.round(item.foods.reduce((acc, f) => acc + (f.calories * (f.logQty || f.default_serving_g) / 100), 0))} kcal
        </Text>
      </View>
      <Text style={[styles.templateCount, { color: c.textMuted }]}>{item.foods.length} items</Text>
      <View style={styles.templateFoodsPreview}>
        <Text style={{ color: c.textMuted, fontSize: typography.sizes.xs }} numberOfLines={1}>
          {item.foods.map(f => f.name).join(', ')}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top, paddingBottom: insets.bottom, paddingHorizontal: spacing.lg }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg, paddingTop: spacing.md }}>
        <Text style={{ color: c.textPrimary, fontSize: typography.sizes.h2, fontWeight: typography.weights.bold }}>Templates</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: spacing.xs }}>
          <Text style={{ color: c.textSecondary, fontWeight: typography.weights.bold, fontSize: typography.sizes.md }}>Close</Text>
        </TouchableOpacity>
      </View>
      
      <FlatList
        data={templates}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: spacing.xl, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={{ padding: spacing.xl, alignItems: 'center', flex: 1, justifyContent: 'center' }}>
            <Text style={{ color: c.textMuted, fontSize: typography.sizes.body, textAlign: 'center' }}>No templates yet.</Text>
          </View>
        }
      />
      
      <TouchableOpacity 
        style={[styles.createBtn, { backgroundColor: theme.dark ? '#fff' : '#000' }]} 
        onPress={() => navigation.navigate('CreateTemplate')}
      >
        <Text style={[styles.createBtnText, { color: theme.dark ? '#000' : '#fff' }]}>Create New Template</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  templateItem: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  templateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  templateName: {
    fontSize: typography.sizes.body,
    fontWeight: typography.weights.semibold,
  },
  templateTotal: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
  },
  templateCount: {
    fontSize: typography.sizes.xs,
    marginBottom: spacing.sm,
  },
  templateFoodsPreview: {
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(150,150,150,0.2)',
  },
  createBtn: {
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  createBtnText: {
    fontSize: typography.sizes.body,
    fontWeight: typography.weights.semibold,
  },
});
