import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { spacing, radius, typography } from '../lib/theme';

export default function RecentFoodsScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { user } = useAuth();
  const c = theme.colors;
  const insets = useSafeAreaInsets();

  const [recentFoods, setRecentFoods] = useState([]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadRecentFoods();
    });
    return unsubscribe;
  }, [navigation]);

  const loadRecentFoods = async () => {
    try {
      const stored = await AsyncStorage.getItem(`calo_recent_foods_${user.id}`);
      setRecentFoods(stored ? JSON.parse(stored) : []);
    } catch (e) {
      console.error('Failed to load recent foods', e);
    }
  };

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
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top, paddingBottom: insets.bottom, paddingHorizontal: spacing.lg }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg, paddingTop: spacing.md }}>
        <Text style={{ color: c.textPrimary, fontSize: typography.sizes.h2, fontWeight: typography.weights.bold }}>Recent Foods</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: spacing.xs }}>
          <Text style={{ color: c.textSecondary, fontWeight: typography.weights.bold, fontSize: typography.sizes.md }}>Close</Text>
        </TouchableOpacity>
      </View>
      
      <FlatList
        data={recentFoods}
        keyExtractor={(item, index) => item.id + '_' + index}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: spacing.xl, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={{ padding: spacing.xl, alignItems: 'center', flex: 1, justifyContent: 'center' }}>
            <Text style={{ color: c.textMuted, fontSize: typography.sizes.body, textAlign: 'center' }}>No recent foods yet.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  foodItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: 1 },
  foodName: { fontSize: typography.sizes.body, fontWeight: typography.weights.medium },
  foodMeta: { fontSize: typography.sizes.xs, marginTop: 4 },
  foodCal: { fontSize: typography.sizes.sm, fontVariant: ['tabular-nums'], marginLeft: spacing.sm },
});
