import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg from 'react-native-svg';
import { Plus, Search, X } from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { PRELOADED_FOODS } from '../data/foods';
import { spacing, radius, typography } from '../lib/theme';

export default function LibraryScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { user } = useAuth();
  const c = theme.colors;
  const insets = useSafeAreaInsets();

  const [foods, setFoods] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadFoods();
    });
    return unsubscribe;
  }, [navigation]);

  const loadFoods = async () => {
    try {
      const stored = await AsyncStorage.getItem(`calo_foods_${user.id}`);
      const customFoods = stored ? JSON.parse(stored) : [];
      setFoods([...customFoods, ...PRELOADED_FOODS]);
    } catch (e) {
      console.error('Failed to load foods', e);
      setFoods(PRELOADED_FOODS);
    }
  };

  const filteredFoods = foods.filter(f =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (f.aliases && f.aliases.some(alias => alias.toLowerCase().includes(searchQuery.toLowerCase())))
  );

  const handleSelectFood = (food) => {
    if (route.params?.onSelectFood) {
      route.params.onSelectFood(food);
    }
    navigation.goBack();
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity 
      style={[styles.foodItem, { borderBottomColor: c.border }]}
      onPress={() => handleSelectFood(item)}
    >
      <View style={{ flex: 1 }}>
        <Text style={[styles.foodName, { color: c.textPrimary }]}>
          {item.name} {item.is_custom && <Text style={{ color: c.accent, fontSize: 10 }}>★</Text>}
        </Text>
        <Text style={[styles.foodMeta, { color: c.textMuted }]}>
          {item.default_serving_label} · P:{item.protein}g C:{item.carbs}g F:{item.fat}g
        </Text>
      </View>
      <Text style={[styles.foodCal, { color: c.textSecondary }]}>
        {Math.round(item.calories * (item.default_serving_g || 100) / 100)} kcal
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: c.bg, paddingTop: insets.top, paddingBottom: insets.bottom, paddingHorizontal: spacing.lg }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg, paddingTop: spacing.md }}>
        <Text style={{ color: c.textPrimary, fontSize: typography.sizes.h2, fontWeight: typography.weights.bold }}>Food Library</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <TouchableOpacity 
            style={{ width: 44, height: 44, borderRadius: radius.md, borderWidth: 1, borderColor: c.border, justifyContent: 'center', alignItems: 'center' }} 
            onPress={() => {
               navigation.navigate('CustomFood', { 
                 onFoodCreated: (newFood) => {
                   loadFoods();
                 }
               });
            }}
          >
            <Plus color={c.textPrimary} size={20} strokeWidth={2} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: spacing.xs }}>
            <Text style={{ color: c.textSecondary, fontWeight: typography.weights.bold, fontSize: typography.sizes.md }}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={{ marginBottom: spacing.md }}>
        <View style={[styles.searchWrap, { backgroundColor: c.inputBg, borderColor: c.border }]}>
          <Search color={c.textMuted} size={18} strokeWidth={2} />
          <TextInput 
            style={[styles.searchInput, { color: c.textPrimary }]} 
            placeholder="Search library..." 
            placeholderTextColor={c.textMuted} 
            value={searchQuery} 
            onChangeText={setSearchQuery} 
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={{ padding: spacing.xs }}>
              <X color={c.textMuted} size={16} strokeWidth={2} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FlatList
        data={filteredFoods}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: spacing.xl }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={{ padding: spacing.xl, alignItems: 'center' }}>
            <Text style={{ color: c.textMuted, fontSize: typography.sizes.body, textAlign: 'center' }}>No foods found. Tap the + icon to add custom food.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, paddingHorizontal: spacing.md, height: 50, gap: spacing.sm,
    borderRadius: radius.pill,
  },
  searchInput: { flex: 1, fontSize: typography.sizes.body, height: '100%' },
  foodItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: 1 },
  foodName: { fontSize: typography.sizes.body, fontWeight: typography.weights.medium },
  foodMeta: { fontSize: typography.sizes.xs, marginTop: 4 },
  foodCal: { fontSize: typography.sizes.sm, fontVariant: ['tabular-nums'], marginLeft: spacing.sm },
});
