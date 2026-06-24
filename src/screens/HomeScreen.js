import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  LayoutAnimation, UIManager, Platform, Animated, Easing, PanResponder, TextInput, ActivityIndicator,
  useWindowDimensions, Linking
} from 'react-native';

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CenterModal } from '../components/Modals';
import Svg, { Circle, Path, Line, G, Ellipse, Polyline } from 'react-native-svg';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PRELOADED_FOODS } from '../data/foods';
import { spacing, radius, typography } from '../lib/theme';

const MEALS = ['breakfast', 'lunch', 'dinner', 'snack'];
const MEAL_LABELS = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snacks' };

import { Sunrise, Sun, Moon, Sunset, Flame, Wheat, Droplets, Dna, Activity, ChevronLeft, ChevronRight, CalendarDays, Plus, Search, CheckCircle2, Camera, Box, FileText, ScanLine, Trash2 } from 'lucide-react-native';

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  const today = todayStr();
  const formatted = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  if (dateStr === today) return `Today, ${formatted}`;
  if (dateStr === addDays(today, -1)) return `Yesterday, ${formatted}`;
  return formatted;
}

function round(v, d = 1) {
  const m = Math.pow(10, d);
  return Math.round(v * m) / m;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning 👋';
  if (h < 17) return 'Good Afternoon 👋';
  return 'Good Evening 👋';
}

export default function HomeScreen({ navigation, route }) {
  const { theme, isDark } = useTheme();
  const { user, profile, authReady } = useAuth();
  const c = theme.colors;

  const [viewDate, setViewDate] = useState(todayStr());
  const [foodLog, setFoodLog] = useState([]);
  const [exerciseLog, setExerciseLog] = useState([]);
  const [waterLog, setWaterLog] = useState([]);
  const [foods, setFoods] = useState([]);
  const [exerciseMode, setExerciseMode] = useState('net');
  const [showScannerOptions, setShowScannerOptions] = useState(false);
  const scrollX = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (route.params?.action === 'scan') {
      setShowScannerOptions(true);
      navigation.setParams({ action: undefined });
    }

    // react-navigation sometimes swallows params when the screen is already mounted
    const handleDeepLink = (event) => {
      if (event.url && event.url.includes('calo://home/scan')) {
        setShowScannerOptions(true);
      }
    };
    const subscription = Linking.addEventListener('url', handleDeepLink);
    return () => subscription.remove();
  }, [route.params?.action]);

  const sliderRef = useRef(null);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const slideWidth = width - spacing.md * 2 - 2;

  const isToday = viewDate === todayStr();
  const isPast = viewDate < todayStr();

  if (!authReady) {
    return (
      <View style={[styles.container, { backgroundColor: c.bg, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={c.accent || '#000'} />
      </View>
    );
  }

  useFocusEffect(
    useCallback(() => {
      loadData();
      if (sliderRef.current) {
        sliderRef.current.scrollTo({ x: 0, animated: false });
        scrollX.setValue(0);
      }
    }, [viewDate])
  );

  const loadData = async () => {
    try {
      const [fl, el, wl, fd, em] = await Promise.all([
        AsyncStorage.getItem(`calo_food_log_${user.id}`),
        AsyncStorage.getItem(`calo_exercise_log_${user.id}`),
        AsyncStorage.getItem(`calo_water_log_${user.id}`),
        AsyncStorage.getItem(`calo_foods_${user.id}`),
        AsyncStorage.getItem('calo_exercise_mode'),
      ]);
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setFoodLog(fl ? JSON.parse(fl) : []);
      setExerciseLog(el ? JSON.parse(el) : []);
      setWaterLog(wl ? JSON.parse(wl) : []);
      const customFoods = fd ? JSON.parse(fd).filter(f => f.is_custom) : [];
      setFoods([...customFoods, ...PRELOADED_FOODS]);
      setExerciseMode(em || 'net');
    } catch (e) {}
  };

  const dayFoodLog = foodLog.filter(e => e.date === viewDate);
  const dayExerciseLog = exerciseLog.filter(e => e.date === viewDate);
  const dayWaterLog = waterLog.filter(e => e.date === viewDate);

  const totals = dayFoodLog.reduce((acc, entry) => {
    const food = entry.customFoodData || foods.find(f => f.id === entry.foodId);
    if (!food) return acc;
    const mult = entry.qty / 100;
    acc.calories += food.calories * mult;
    acc.protein += food.protein * mult;
    acc.carbs += food.carbs * mult;
    acc.fat += food.fat * mult;
    acc.fiber += (food.fiber || 0) * mult;
    acc.sugar += (food.sugar || 0) * mult;
    acc.sodium += (food.sodium || 0) * mult;
    return acc;
  }, { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0 });

  const deleteLogEntry = async (id) => {
    try {
      const fl = JSON.parse(await AsyncStorage.getItem(`calo_food_log_${user.id}`) || '[]');
      const newFl = fl.filter(e => e.id !== id);
      await AsyncStorage.setItem(`calo_food_log_${user.id}`, JSON.stringify(newFl));
      loadData();
    } catch(e) {}
  };

  const updateLogEntry = async (id, newQty) => {
    try {
      const fl = JSON.parse(await AsyncStorage.getItem(`calo_food_log_${user.id}`) || '[]');
      const newFl = fl.map(e => e.id === id ? { ...e, qty: parseInt(newQty) } : e);
      await AsyncStorage.setItem(`calo_food_log_${user.id}`, JSON.stringify(newFl));
      loadData();
    } catch(e) {}
  };

  const exerciseBurned = dayExerciseLog.reduce((acc, e) => acc + (e.calories || 0), 0);
  const waterTotal = dayWaterLog.reduce((acc, e) => acc + (e.amount || 0), 0);

  const waterGoal = user.water || 3000;
  const waterCups = Math.ceil(waterGoal / 250);
  const filledCups = Math.floor(waterTotal / 250);

  const usr = profile || {};
  const goalCalories = usr.calories || 2000;
  const eaten = Math.round(totals.calories);
  const remaining = exerciseMode === 'net' 
    ? goalCalories - eaten + exerciseBurned 
    : goalCalories - eaten;

  const eatenPct = goalCalories > 0 ? eaten / (exerciseMode === 'net' ? (goalCalories + exerciseBurned) : goalCalories) : 0;
  const carbsGoal = usr.carbs || 250;
  const carbsPct = carbsGoal > 0 ? totals.carbs / carbsGoal : 0;
  const proteinGoal = usr.protein || 120;
  const proteinPct = proteinGoal > 0 ? totals.protein / proteinGoal : 0;

  const renderMacroItem = (iconName, label, current, target, unit, color) => {
    const pctVal = target > 0 ? Math.min((current / target) * 100, 100) : 0;
    const isOver = target > 0 && current > target;
    
    let IconComponent;
    if (iconName === 'fire') IconComponent = Flame;
    else if (iconName === 'leaf') IconComponent = Wheat;
    else if (iconName === 'drop') IconComponent = Droplets;
    else if (iconName === 'molecule') IconComponent = Dna;
    else if (iconName === 'cube') IconComponent = Box;
    else if (iconName === 'fiber') IconComponent = Activity;
    else IconComponent = Droplets;

    return (
      <View key={label} style={{ width: '98%', marginBottom: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm }}>
          <View style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            borderWidth: 2,
            borderColor: color,
            backgroundColor: isDark ? '#000000' : '#FFFFFF',
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: spacing.sm
          }}>
            <IconComponent color={color} size={18} />
          </View>
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <Text style={{ fontSize: typography.sizes.xs, color: c.textSecondary, marginBottom: 2 }}>
              {label}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
              <Text style={{ fontSize: typography.sizes.bodyLg, fontWeight: typography.weights.bold, color: c.textPrimary }}>
                {unit === 'ml' && current >= 1000 ? round(current / 1000, 1) + 'L' : Math.round(current)}
              </Text>
              <Text style={{ fontSize: typography.sizes.sm, color: c.textSecondary, marginLeft: 4 }}>
                / {unit === 'ml' && target >= 1000 ? round(target / 1000, 1) + 'L' : Math.round(target) + (unit === 'kcal' ? '' : unit)}
              </Text>
            </View>
          </View>
        </View>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)', overflow: 'hidden' }}>
          <View style={{
            height: '100%',
            borderRadius: 3,
            width: `${isOver ? 100 : pctVal}%`,
            backgroundColor: isOver ? c.destructive : color,
          }} />
        </View>
      </View>
    );
  };

  const handleScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { x: scrollX } } }],
    { useNativeDriver: false }
  );

  const handleWaterTap = async (cupIndex) => {
    if (isPast) return;
    
    let newFilledCups;
    if (cupIndex >= filledCups) {
      newFilledCups = cupIndex + 1;
    } else if (cupIndex === filledCups - 1) {
      newFilledCups = cupIndex; // Deselect the last filled cup
    } else {
      newFilledCups = cupIndex + 1;
    }

    const newTotal = newFilledCups * 250;
    const diff = newTotal - waterTotal;
    
    if (diff === 0) return;

    const log = [...waterLog];
    log.push({ date: viewDate, amount: diff, time: new Date().toISOString() });
    
    setWaterLog(log);
    await AsyncStorage.setItem(`calo_water_log_${user.id}`, JSON.stringify(log));
  };

  const handleQuickWater = async (amount) => {
    if (isPast) return;
    const log = [...waterLog];
    log.push({ date: viewDate, amount: amount, time: new Date().toISOString() });
    setWaterLog(log);
    await AsyncStorage.setItem(`calo_water_log_${user.id}`, JSON.stringify(log));
  };

  const renderMealIcon = (meal) => {
    let bgColor, IconComponent;
    switch (meal) {
      case 'breakfast':
        bgColor = '#F92A57';
        IconComponent = Sunrise;
        break;
      case 'lunch':
        bgColor = '#34C759';
        IconComponent = Sun;
        break;
      case 'dinner':
        bgColor = '#13D5FF';
        IconComponent = Moon;
        break;
      case 'snack':
      default:
        bgColor = '#FF9500';
        IconComponent = Sunset;
        break;
    }
    
    return (
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: bgColor, justifyContent: 'center', alignItems: 'center', marginRight: spacing.md }}>
        <IconComponent color="#FFFFFF" size={18} />
      </View>
    );
  };

  const renderMealCard = (meal) => {
    const rawEntries = dayFoodLog.filter(e => e.meal === meal);
    const mealEntries = rawEntries.filter(e => e.customFoodData || foods.some(f => f.id === e.foodId));
    
    const mealCals = mealEntries.reduce((acc, entry) => {
      const food = entry.customFoodData || foods.find(f => f.id === entry.foodId);
      if (!food) return acc;
      return acc + food.calories * (entry.qty / 100);
    }, 0);

    return (
      <View key={meal} style={[styles.mealCardContainer, { backgroundColor: c.card, borderColor: c.border }]}>
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.mealCardHeader}
          onPress={() => navigation.navigate('LogTab', { meal })}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            {renderMealIcon(meal)}
            <Text style={{ fontSize: typography.sizes.bodyLg, fontWeight: typography.weights.bold, color: c.textPrimary }}>
              {MEAL_LABELS[meal]}
            </Text>
          </View>
          
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Text style={{ fontSize: typography.sizes.sm, color: c.textSecondary, fontVariant: ['tabular-nums'] }}>
              {Math.round(mealCals)} kcal
            </Text>
            {mealEntries.length === 0 ? (
              !isPast && (
                <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: c.border, justifyContent: 'center', alignItems: 'center' }}>
                  <Plus color={c.textSecondary} size={14} strokeWidth={2.5} />
                </View>
              )
            ) : (
              <ChevronRight color={c.textMuted} size={20} strokeWidth={2} />
            )}
          </View>
        </TouchableOpacity>
        
        {mealEntries.length === 0 ? (
          <View style={{ paddingHorizontal: spacing.md, paddingBottom: spacing.md, paddingTop: spacing.xs }}>
            <Text style={{ color: c.textMuted, fontSize: typography.sizes.sm, fontStyle: 'italic' }}>Nothing logged yet</Text>
          </View>
        ) : (
          <View style={{ paddingHorizontal: spacing.md, paddingBottom: spacing.sm }}>
            {mealEntries.map((entry, i) => {
              const food = entry.customFoodData || foods.find(f => f.id === entry.foodId);
              return (
                <SwipeableFoodItem 
                  key={entry.id || i}
                  entry={entry}
                  food={food}
                  c={c}
                  onDelete={deleteLogEntry}
                  onSave={updateLogEntry}
                />
              );
            })}
          </View>
        )}
      </View>
    );
  };

  const svgSize = 220;
  const center = svgSize / 2;
  const strokeW = 17;
  const ringRadius0 = 100;
  const ringRadius1 = 80;
  const ringRadius2 = 60;
  const ringRadius3 = 40;
  const circ0 = 2 * Math.PI * ringRadius0;
  const circ1 = 2 * Math.PI * ringRadius1;
  const circ2 = 2 * Math.PI * ringRadius2;
  const circ3 = 2 * Math.PI * ringRadius3;

  const renderConcentricRings = () => (
    <View style={{ width: svgSize, height: svgSize, justifyContent: 'center', alignItems: 'center', position: 'relative' }}>
      <Svg width={svgSize} height={svgSize} viewBox={`0 0 ${svgSize} ${svgSize}`}>
        {eatenPct > 1 && (
          <Circle cx={center} cy={center} r={ringRadius0} stroke="rgba(255, 149, 0, 0.25)" strokeWidth={strokeW} fill="none" />
        )}
        <Circle cx={center} cy={center} r={ringRadius1} stroke="rgba(249, 42, 87, 0.25)" strokeWidth={strokeW} fill="none" />
        <Circle cx={center} cy={center} r={ringRadius2} stroke="rgba(160, 245, 34, 0.25)" strokeWidth={strokeW} fill="none" />
        <Circle cx={center} cy={center} r={ringRadius3} stroke="rgba(19, 213, 255, 0.25)" strokeWidth={strokeW} fill="none" />

        {eatenPct > 0.01 && (
          <Circle
            cx={center} cy={center} r={ringRadius1}
            stroke="#F92A57" strokeWidth={strokeW} fill="none" strokeLinecap="round"
            strokeDasharray={circ1} strokeDashoffset={circ1 - Math.min(Math.max(eatenPct, 0), 1) * circ1}
            transform={`rotate(-90, ${center}, ${center})`}
          />
        )}

        {/* overflow ring — appears in orange when you go over your goal */}
        {eatenPct > 1 && (
          <Circle
            cx={center} cy={center} r={ringRadius0}
            stroke="#FF9500" strokeWidth={strokeW} fill="none" strokeLinecap="round"
            strokeDasharray={circ0}
            strokeDashoffset={circ0 - Math.min((eatenPct - 1), 1) * circ0}
            transform={`rotate(-90, ${center}, ${center})`}
          />
        )}
        
        {carbsPct > 0.01 && (
          <Circle
            cx={center} cy={center} r={ringRadius2}
            stroke="#A0F522" strokeWidth={strokeW} fill="none" strokeLinecap="round"
            strokeDasharray={circ2} strokeDashoffset={circ2 - Math.min(Math.max(carbsPct, 0), 1) * circ2}
            transform={`rotate(-90, ${center}, ${center})`}
          />
        )}

        {proteinPct > 0.01 && (
          <Circle
            cx={center} cy={center} r={ringRadius3}
            stroke="#13D5FF" strokeWidth={strokeW} fill="none" strokeLinecap="round"
            strokeDasharray={circ3} strokeDashoffset={circ3 - Math.min(Math.max(proteinPct, 0), 1) * circ3}
            transform={`rotate(-90, ${center}, ${center})`}
          />
        )}

        {eatenPct > 1 && (
          <Circle cx={center} cy={center - ringRadius0} r={8.5} fill={isDark ? '#000000' : '#FFFFFF'} />
        )}
        <Circle cx={center} cy={center - ringRadius1} r={8.5} fill={isDark ? '#000000' : '#FFFFFF'} />
        <Circle cx={center} cy={center - ringRadius2} r={8.5} fill={isDark ? '#000000' : '#FFFFFF'} />
        <Circle cx={center} cy={center - ringRadius3} r={8.5} fill={isDark ? '#000000' : '#FFFFFF'} />
      </Svg>
      {eatenPct > 1 && (
        <View style={{ position: 'absolute', top: center - ringRadius0 - 5, left: center - 5, width: 10, height: 10, justifyContent: 'center', alignItems: 'center' }}>
          <Flame color="#FF9500" size={10} strokeWidth={2.5} />
        </View>
      )}
      <View style={{ position: 'absolute', top: center - ringRadius1 - 5, left: center - 5, width: 10, height: 10, justifyContent: 'center', alignItems: 'center' }}>
        <Flame color="#F92A57" size={10} strokeWidth={2.5} />
      </View>
      <View style={{ position: 'absolute', top: center - ringRadius2 - 5, left: center - 5, width: 10, height: 10, justifyContent: 'center', alignItems: 'center' }}>
        <Wheat color="#A0F522" size={10} strokeWidth={2.5} />
      </View>
      <View style={{ position: 'absolute', top: center - ringRadius3 - 5, left: center - 5, width: 10, height: 10, justifyContent: 'center', alignItems: 'center' }}>
        <Dna color="#13D5FF" size={10} strokeWidth={2.5} />
      </View>
      <View style={{ position: 'absolute', justifyContent: 'center', alignItems: 'center', top: 0, left: 0, right: 0, bottom: 0 }}>
        <Text style={{ fontSize: typography.sizes.h3, fontWeight: '800', color: remaining < 0 ? c.destructive : c.textPrimary, fontVariant: ['tabular-nums'] }}>
          {Math.abs(Math.round(remaining))}
        </Text>
        <Text style={{ fontSize: typography.sizes.xs, fontWeight: '600', color: c.textSecondary, marginTop: -2 }}>
          {remaining < 0 ? 'kcal over' : 'kcal left'}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: c.bg, paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: -16 }}>
            <TouchableOpacity onPress={() => setViewDate(addDays(viewDate, -1))} style={styles.dateBtn}>
              <ChevronLeft color={c.textSecondary} size={20} strokeWidth={2.5} />
            </TouchableOpacity>
            <Text style={[styles.dateText, { color: c.textPrimary, width: 175, textAlign: 'center', marginHorizontal: 0 }]} numberOfLines={1}>{formatDate(viewDate)}</Text>
            <TouchableOpacity
              onPress={() => { if (viewDate < todayStr()) setViewDate(addDays(viewDate, 1)); }}
              style={styles.dateBtn}
              disabled={isToday}
            >
              <ChevronRight color={isToday ? c.textMuted : c.textSecondary} size={20} strokeWidth={2.5} />
            </TouchableOpacity>
          </View>
          <Text style={{ flex: 1, fontSize: typography.sizes.body, fontWeight: typography.weights.semibold, color: c.textSecondary, textAlign: 'right' }} numberOfLines={1}>
            {isToday ? getGreeting() : (isPast ? 'Past Day' : '')}
          </Text>
        </View>

        <View style={{ marginBottom: spacing.sm, overflow: 'hidden' }}>
          <Animated.ScrollView
            ref={sliderRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            decelerationRate="fast"
            snapToInterval={slideWidth}
            snapToAlignment="center"
            style={{ width: slideWidth }}
          >
            <View style={{ width: slideWidth, flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, paddingRight: 0, paddingLeft: spacing.xs }}>
              {renderConcentricRings()}
              <View style={{ flex: 1, paddingLeft: spacing.sm, justifyContent: 'center', gap: spacing.sm }}>
                {renderMacroItem('fire', 'Calories', eaten, goalCalories, 'kcal', '#F92A57')}
                {renderMacroItem('leaf', 'Carbs', totals.carbs, carbsGoal, 'g', '#A0F522')}
                {renderMacroItem('molecule', 'Protein', totals.protein, proteinGoal, 'g', '#13D5FF')}
              </View>
            </View>

            <View style={{ width: slideWidth, flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, paddingRight: 0, paddingLeft: spacing.xs }}>
              {renderConcentricRings()}
              <View style={{ flex: 1, paddingLeft: spacing.sm, justifyContent: 'center', gap: spacing.sm }}>
                {renderMacroItem('fiber', 'Fiber', totals.fiber, usr.fiber || 30, 'g', '#34C759')}
                {renderMacroItem('cube', 'Sugar', totals.sugar, usr.sugar || 50, 'g', '#FFE66D')}
                {renderMacroItem('drop', 'Fats', totals.fat, usr.fat || 70, 'g', '#A78BFA')}
              </View>
            </View>

            <View style={{ width: slideWidth, flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, paddingRight: 0, paddingLeft: spacing.xs }}>
              {renderConcentricRings()}
              <View style={{ flex: 1, paddingLeft: spacing.sm, justifyContent: 'center' }}>
                {renderMacroItem('drop', 'Water Intake', waterTotal, waterGoal, 'ml', '#13D5FF')}
                <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
                  <TouchableOpacity
                    style={{
                      flex: 1,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: isDark ? 'rgba(19, 213, 255, 0.15)' : 'rgba(19, 213, 255, 0.08)',
                      justifyContent: 'center',
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: 'rgba(19, 213, 255, 0.2)',
                    }}
                    onPress={() => handleQuickWater(250)}
                    disabled={isPast}
                  >
                    <Text style={{ color: '#13D5FF', fontSize: 12, fontWeight: '600' }}>+250 ml</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{
                      flex: 1,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: isDark ? 'rgba(19, 213, 255, 0.15)' : 'rgba(19, 213, 255, 0.08)',
                      justifyContent: 'center',
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: 'rgba(19, 213, 255, 0.2)',
                    }}
                    onPress={() => handleQuickWater(500)}
                    disabled={isPast}
                  >
                    <Text style={{ color: '#13D5FF', fontSize: 12, fontWeight: '600' }}>+500 ml</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Animated.ScrollView>

          <View style={styles.paginationDots}>
            {[0, 1, 2].map((i) => {
              const dotWidth = scrollX.interpolate({
                inputRange: [(i - 1) * slideWidth, i * slideWidth, (i + 1) * slideWidth],
                outputRange: [6, 14, 6],
                extrapolate: 'clamp',
              });

              const activeColor = '#F92A57';
              const inactiveColor = isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.1)';
              
              const dotColor = scrollX.interpolate({
                inputRange: [(i - 1) * slideWidth, i * slideWidth, (i + 1) * slideWidth],
                outputRange: [inactiveColor, activeColor, inactiveColor],
                extrapolate: 'clamp',
              });

              return (
                <Animated.View
                  key={i}
                  style={[
                    styles.pageDot,
                    {
                      backgroundColor: dotColor,
                      width: dotWidth,
                    }
                  ]}
                />
              );
            })}
          </View>
        </View>

        {MEALS.map(renderMealCard)}

        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: c.textPrimary }]}>Water</Text>
            <Text style={[styles.cardValue, { color: c.textSecondary }]}>
              {waterTotal} ml / {waterGoal} ml
            </Text>
          </View>
          <View style={styles.waterCups}>
            {Array.from({ length: Math.min(waterCups, 12) }).map((_, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.waterCup, {
                  backgroundColor: i < filledCups ? 'rgba(91, 141, 239, 0.3)' : c.inputBg,
                  borderColor: i < filledCups ? c.protein : c.border,
                }]}
                onPress={() => handleWaterTap(i)}
                disabled={isPast}
              >
                <Droplets size={16} color={i < filledCups ? c.protein : c.textMuted} strokeWidth={2} />
              </TouchableOpacity>
            ))}
          </View>
          {waterTotal >= waterGoal && (
            <Text style={[styles.waterComplete, { color: c.success }]}>Goal reached!</Text>
          )}
        </View>

        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: c.textPrimary }]}>Exercise</Text>
            <View style={styles.mealHeaderRight}>
              <Text style={[styles.cardValue, { color: c.textSecondary }]}>
                {exerciseBurned} kcal
              </Text>
              {!isPast && (
                <TouchableOpacity
                  style={styles.addBtn}
                  onPress={() => navigation.navigate('LogTab', { tab: 'exercise' })}
                >
                  <Plus color={c.textSecondary} size={24} strokeWidth={1.5} />
                </TouchableOpacity>
              )}
            </View>
          </View>
          {dayExerciseLog.map((entry, i) => (
            <View key={i} style={[styles.mealItem, { borderTopColor: c.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.mealItemName, { color: c.textPrimary }]}>{entry.name}</Text>
                <Text style={[styles.mealItemMeta, { color: c.textMuted }]}>{entry.duration} min</Text>
              </View>
              <Text style={[styles.mealItemCal, { color: c.textSecondary }]}>
                {entry.calories} kcal
              </Text>
            </View>
          ))}
        </View>

        <View style={{ height: 180 }} />
      </ScrollView>

      <TouchableOpacity 
        style={[styles.newFab, { backgroundColor: c.accent, shadowColor: '#000' }]} 
        onPress={() => setShowScannerOptions(true)}
        activeOpacity={0.8}
      >
        <Camera color={theme.dark ? '#000' : '#fff'} size={24} strokeWidth={2} />
      </TouchableOpacity>

      <CenterModal
        isVisible={showScannerOptions}
        onClose={() => setShowScannerOptions(false)}
      >
        <View style={{ backgroundColor: c.card, borderRadius: 24, padding: spacing.xl, alignItems: 'center', width: '90%', alignSelf: 'center' }}>
          <Text style={{ fontSize: typography.sizes.h3, fontWeight: typography.weights.bold, color: c.textPrimary, marginBottom: spacing.xs }}>Scan to Log</Text>
          <Text style={{ fontSize: typography.sizes.body, color: c.textSecondary, marginBottom: spacing.xl }}>Choose what you want to scan</Text>
          
          <TouchableOpacity 
            style={{ width: '100%', height: 56, borderRadius: radius.pill, justifyContent: 'center', alignItems: 'center', backgroundColor: c.textPrimary, marginBottom: spacing.md, flexDirection: 'row' }} 
            onPress={() => { setShowScannerOptions(false); navigation.navigate('AIScanner', { mode: 'food' }); }}
          >
            <Box color={c.bg} size={20} strokeWidth={2.5} style={{ marginRight: 8 }} />
            <Text style={{ color: c.bg, fontSize: typography.sizes.bodyLg, fontWeight: typography.weights.semibold }}>Scan Food (AI)</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={{ width: '100%', height: 56, borderRadius: radius.pill, justifyContent: 'center', alignItems: 'center', backgroundColor: 'transparent', borderWidth: 1, borderColor: c.border, marginBottom: spacing.md, flexDirection: 'row' }} 
            onPress={() => { setShowScannerOptions(false); navigation.navigate('AIScanner', { mode: 'label' }); }}
          >
            <FileText color={c.textPrimary} size={20} strokeWidth={2} style={{ marginRight: 8 }} />
            <Text style={{ color: c.textPrimary, fontSize: typography.sizes.bodyLg, fontWeight: typography.weights.semibold }}>Scan Nutrition Label (AI)</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={{ width: '100%', height: 56, borderRadius: radius.pill, justifyContent: 'center', alignItems: 'center', backgroundColor: 'transparent', borderWidth: 1, borderColor: c.border, marginBottom: spacing.lg, flexDirection: 'row' }} 
            onPress={() => { setShowScannerOptions(false); navigation.navigate('Scanner'); }}
          >
            <ScanLine color={c.textPrimary} size={20} strokeWidth={2} style={{ marginRight: 8 }} />
            <Text style={{ color: c.textPrimary, fontSize: typography.sizes.bodyLg, fontWeight: typography.weights.semibold }}>Scan Barcode</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={{ padding: spacing.md, alignItems: 'center' }} 
            onPress={() => setShowScannerOptions(false)}
          >
            <Text style={{ color: c.textSecondary, fontSize: typography.sizes.body, fontWeight: typography.weights.medium }}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </CenterModal>
    </View>
  );
}

const SwipeableFoodItem = ({ entry, food, onDelete, onSave, c }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editQty, setEditQty] = useState(String(entry.qty));
  const pan = useRef(new Animated.Value(0)).current;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (evt, gestureState) => {
        return Math.abs(gestureState.dx) > 10 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy);
      },
      onPanResponderMove: (evt, gestureState) => {
        if (gestureState.dx < 0) {
          pan.setValue(gestureState.dx);
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        if (gestureState.dx < -50) {
          Animated.spring(pan, { toValue: -85, useNativeDriver: true }).start();
        } else {
          Animated.spring(pan, { toValue: 0, useNativeDriver: true }).start();
        }
      }
    })
  ).current;

  const handleSave = () => {
    onSave(entry.id, editQty);
    setIsEditing(false);
    Animated.spring(pan, { toValue: 0, useNativeDriver: true }).start();
  };

  const handleDelete = () => {
    onDelete(entry.id);
  };

  return (
    <View style={{ position: 'relative', borderTopColor: c.border, borderTopWidth: 1, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', right: 0, top: 8, bottom: 8, width: 64, backgroundColor: c.destructive, borderRadius: radius.md, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>
        <TouchableOpacity onPress={handleDelete} style={{ flex: 1, width: '100%', justifyContent: 'center', alignItems: 'center' }}>
          <Trash2 color="#fff" size={24} strokeWidth={2} />
        </TouchableOpacity>
      </View>

      <Animated.View style={{ 
        backgroundColor: c.card, 
        transform: [{ translateX: pan }],
        marginHorizontal: -spacing.md,
        paddingHorizontal: spacing.md,
        borderRadius: radius.md,
      }} {...panResponder.panHandlers}>
        <TouchableOpacity onPress={() => setIsEditing(!isEditing)} activeOpacity={0.8} style={[styles.mealItem, { borderTopWidth: 0 }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.mealItemName, { color: c.textPrimary }]}>{food.name}</Text>
            <Text style={[styles.mealItemMeta, { color: c.textMuted }]}>{entry.qty}g</Text>
          </View>
          <Text style={[styles.mealItemCal, { color: c.textSecondary }]}>
            {Math.round(food.calories * entry.qty / 100)} kcal
          </Text>
        </TouchableOpacity>

        {isEditing && (
          <View style={{ padding: spacing.md, backgroundColor: c.inputBg, borderRadius: radius.md, marginHorizontal: spacing.xs, marginBottom: spacing.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.textSecondary, fontSize: typography.sizes.sm }}>Quantity (g)</Text>
              </View>
              <View style={{ flex: 1, flexDirection: 'row', backgroundColor: c.card, borderRadius: radius.sm, borderColor: c.border, borderWidth: 1, height: 44, alignItems: 'center', paddingHorizontal: spacing.sm }}>
                <TextInput
                  style={{ flex: 1, color: c.textPrimary, fontSize: typography.sizes.body }}
                  keyboardType="numeric"
                  value={editQty}
                  onChangeText={setEditQty}
                />
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <TouchableOpacity onPress={handleDelete} style={{ flex: 1, paddingVertical: 12, borderRadius: radius.sm, backgroundColor: c.card, alignItems: 'center', borderColor: c.destructive, borderWidth: 1 }}>
                <Text style={{ color: c.destructive, fontWeight: typography.weights.semibold }}>Delete</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleSave} style={{ flex: 1, paddingVertical: 12, borderRadius: radius.sm, backgroundColor: c.accent, alignItems: 'center' }}>
                <Text style={{ color: c.bg, fontWeight: typography.weights.semibold }}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { padding: spacing.md },
  dateNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  dateBtn: { padding: spacing.sm },
  dateArrow: { fontSize: 28, fontWeight: '300' },
  dateText: { fontSize: typography.sizes.bodyLg, fontWeight: typography.weights.semibold, marginHorizontal: spacing.md },
  greeting: { fontSize: typography.sizes.sm, textAlign: 'center', marginBottom: spacing.xs },
  pastLabel: { fontSize: typography.sizes.xs, textAlign: 'center', marginBottom: spacing.sm },
  
  card: {
    borderRadius: radius.lg, borderWidth: 1, padding: spacing.md,
    marginBottom: spacing.sm,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  cardTitle: { fontSize: typography.sizes.body, fontWeight: typography.weights.semibold },
  cardValue: { fontSize: typography.sizes.sm, fontVariant: ['tabular-nums'] },
  sectionTitle: { fontSize: typography.sizes.body, fontWeight: typography.weights.semibold, marginBottom: spacing.md },
  mealHeaderRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  addBtn: { width: 28, height: 28, justifyContent: 'center', alignItems: 'center' },
  addBtnText: { fontSize: 20 },

  mainCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  paginationDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: spacing.md,
    gap: 6,
  },
  pageDot: {
    height: 6,
    borderRadius: 3,
  },

  mealCardContainer: {
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  mealCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
  },

  mealItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderTopWidth: 1 },
  mealItemName: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium },
  mealItemMeta: { fontSize: typography.sizes.xs, marginTop: 2 },
  mealItemCal: { fontSize: typography.sizes.sm, fontVariant: ['tabular-nums'] },

  waterCups: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  waterCup: {
    width: 40, height: 40, borderRadius: radius.sm, borderWidth: 1,
    justifyContent: 'center', alignItems: 'center',
  },
  waterComplete: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium, marginTop: spacing.sm, textAlign: 'center' },

  newFab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
  },
});
