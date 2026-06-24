import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, PanResponder, Animated,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Path, Circle, Line, Rect, G, Polyline } from 'react-native-svg';
import { Plus, BookMarked, LayoutGrid, Clock, Search, Camera, Box, FileText, ScanLine } from 'lucide-react-native';
import { CenterModal, BottomSheetModal } from '../components/Modals';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PRELOADED_FOODS } from '../data/foods';
import { spacing, radius, typography } from '../lib/theme';

const EXERCISE_PRESETS = [
  { name: 'Jump Rope', met: 11.8 },
  { name: 'Running', met: 9.8 },
  { name: 'Cycling', met: 7.5 },
  { name: 'Swimming', met: 5.8 },
  { name: 'Dancing', met: 5.0 },
  { name: 'Gym (Weights)', met: 3.5 },
  { name: 'Walking', met: 3.5 },
  { name: 'Yoga', met: 2.5 },
];

const LOG_ACTIONS = [
  {
    label: 'Add Custom',
    color: '#FF2D55',
    icon: <Plus color="#FF2D55" size={24} strokeWidth={2.5} />
  },
  {
    label: 'Library',
    color: '#34C759',
    icon: <BookMarked color="#34C759" size={24} strokeWidth={2.5} />
  },
  {
    label: 'Templates',
    color: '#32ADE6',
    icon: <LayoutGrid color="#32ADE6" size={24} strokeWidth={2.5} />
  },
  {
    label: 'Recent',
    color: '#FF9500',
    icon: <Clock color="#FF9500" size={24} strokeWidth={2.5} />
  }
];

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

function round(v, d = 1) {
  const m = Math.pow(10, d);
  return Math.round(v * m) / m;
}

export default function LogScreen({ route, navigation }) {
  const { theme } = useTheme();
  const { user, profile } = useAuth();
  const c = theme.colors;
  const insets = useSafeAreaInsets();

  const initialTab = route?.params?.tab || 'food';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [foods, setFoods] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showScannerOptions, setShowScannerOptions] = useState(false);
  
  const [tabWidth, setTabWidth] = useState(0);
  const tabSlide = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let updateParams = false;
    let newParams = {};

    if (route?.params?.tab) {
      setActiveTab(route.params.tab);
      newParams.tab = undefined;
      updateParams = true;
    }

    if (route?.params?.meal) {
      setLogMeal(route.params.meal);
      setActiveTab('food');
      newParams.meal = undefined;
      updateParams = true;
    }

    if (updateParams) {
      navigation.setParams(newParams);
    }
  }, [route?.params?.tab, route?.params?.meal, navigation]);

  const tabs = [
    { key: 'food', label: 'Food' },
    { key: 'exercise', label: 'Exercise' },
    { key: 'water', label: 'Water' },
  ];

  useEffect(() => {
    const idx = tabs.findIndex(t => t.key === activeTab);
    Animated.spring(tabSlide, {
      toValue: idx,
      useNativeDriver: true,
      stiffness: 300,
      damping: 25,
    }).start();
  }, [activeTab]);

  const [selectedFood, setSelectedFood] = useState(null);
  const [logQty, setLogQty] = useState('');
  const [logUnit, setLogUnit] = useState('g');
  const [logMeal, setLogMeal] = useState(route?.params?.meal || 'breakfast');

  const foodScrollY = useRef(0);
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (evt, gestureState) => {
        return foodScrollY.current <= 5 && gestureState.dy > 5 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx);
      },
      onPanResponderRelease: (evt, gestureState) => {
        if (gestureState.dy > 50 || gestureState.vy > 0.5) {
          setSelectedFood(null);
        }
      },
    })
  ).current;

  const [showCustomModal, setShowCustomModal] = useState(false);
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

  const customScrollY = useRef(0);
  const customPanResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (evt, gestureState) => {
        return customScrollY.current <= 5 && gestureState.dy > 5 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx);
      },
      onPanResponderRelease: (evt, gestureState) => {
        if (gestureState.dy > 50 || gestureState.vy > 0.5) {
          setShowCustomModal(false);
        }
      },
    })
  ).current;

  const [showLibraryModal, setShowLibraryModal] = useState(false);
    const [libSearchQuery, setLibSearchQuery] = useState('');

  const libraryScrollY = useRef(0);
  const libraryPanResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (evt, gestureState) => {
        return libraryScrollY.current <= 5 && gestureState.dy > 5 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx);
      },
      onPanResponderRelease: (evt, gestureState) => {
        if (gestureState.dy > 50 || gestureState.vy > 0.5) {
          setShowLibraryModal(false);
        }
      },
    })
  ).current;

  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [showCreateTemplateModal, setShowCreateTemplateModal] = useState(false);
  const [templates, setTemplates] = useState([]);
      const [modalFlow, setModalFlow] = useState('LOG');
  const [draftTemplateName, setDraftTemplateName] = useState('');
  const [draftTemplateFoods, setDraftTemplateFoods] = useState([]);

  const [showRecentModal, setShowRecentModal] = useState(false);
    const [recentFoods, setRecentFoods] = useState([]);

  const templatesScrollY = useRef(0);
  const templatesPanResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (evt, gestureState) => templatesScrollY.current <= 5 && gestureState.dy > 5 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx),
      onPanResponderRelease: (evt, gestureState) => {
        if (gestureState.dy > 50 || gestureState.vy > 0.5) setShowTemplatesModal(false);
      },
    })
  ).current;

  const createTemplateScrollY = useRef(0);
  const createTemplatePanResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (evt, gestureState) => createTemplateScrollY.current <= 5 && gestureState.dy > 5 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx),
      onPanResponderRelease: (evt, gestureState) => {
        if (gestureState.dy > 50 || gestureState.vy > 0.5) cancelTemplateCreation();
      },
    })
  ).current;

  const recentScrollY = useRef(0);
  const recentPanResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (evt, gestureState) => recentScrollY.current <= 5 && gestureState.dy > 5 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx),
      onPanResponderRelease: (evt, gestureState) => {
        if (gestureState.dy > 50 || gestureState.vy > 0.5) setShowRecentModal(false);
      },
    })
  ).current;

  const cancelTemplateCreation = () => {
    setDraftTemplateName('');
    setDraftTemplateFoods([]);
    setModalFlow('LOG');
    setShowCreateTemplateModal(false);
  };

  const saveTemplate = async () => {
    if (!draftTemplateName.trim() || draftTemplateFoods.length === 0) return;
    const newTemplate = {
      id: 'tpl_' + genId(),
      name: draftTemplateName.trim(),
      foods: draftTemplateFoods,
    };
    const updated = [newTemplate, ...templates];
    setTemplates(updated);
    await AsyncStorage.setItem(`calo_templates_${user.id}`, JSON.stringify(updated));
    setDraftTemplateName('');
    setDraftTemplateFoods([]);
    setModalFlow('LOG');
    setShowCreateTemplateModal(false);
    setTimeout(() => setShowTemplatesModal(true), 300);
  };

  const logTemplate = async (template) => {
    const log = JSON.parse(await AsyncStorage.getItem(`calo_food_log_${user.id}`) || '[]');
    const now = new Date().toISOString();
    template.foods.forEach(f => {
      log.push({
        id: genId(),
        foodId: f.id,
        qty: Math.round(f.logQty),
        meal: route?.params?.meal || 'breakfast',
        date: todayStr(),
        time: now,
      });
    });
    await AsyncStorage.setItem(`calo_food_log_${user.id}`, JSON.stringify(log));
    setShowTemplatesModal(false);
    navigation.goBack();
  };

  const libFilteredFoods = foods.filter(f =>
    f.name.toLowerCase().includes(libSearchQuery.toLowerCase()) ||
    (f.aliases && f.aliases.some(alias => alias.toLowerCase().includes(libSearchQuery.toLowerCase())))
  );

  const handleSaveCustomFood = async () => {
    if (!cfName.trim() || !cfCal) return;
    const newFood = {
      id: 'custom_' + genId(),
      name: cfName.trim(),
      default_serving_g: parseFloat(cfServing) || 100,
      default_serving_label: cfLabel.trim() || '100g',
      calories: parseFloat(cfCal) || 0,
      protein: parseFloat(cfPro) || 0,
      carbs: parseFloat(cfCarb) || 0,
      fat: parseFloat(cfFat) || 0,
      fiber: parseFloat(cfFib) || 0,
      sugar: parseFloat(cfSug) || 0,
      sodium: parseFloat(cfSod) || 0,
    };
    
    const updatedFoods = [newFood, ...foods];
    setFoods(updatedFoods);
    
    const customOnly = updatedFoods.filter(f => f.is_custom);
    await AsyncStorage.setItem(`calo_foods_${user.id}`, JSON.stringify(customOnly));
    
    setCfName('');
    setCfServing('100');
    setCfLabel('');
    setCfCal('');
    setCfPro('');
    setCfCarb('');
    setCfFat('');
    setCfFib('');
    setCfSug('');
    setCfSod('');
    setShowCustomModal(false);
  };

  const [exName, setExName] = useState('');
  const [exDuration, setExDuration] = useState('');
  const [exCalories, setExCalories] = useState('');
  const [exMet, setExMet] = useState(0);
  const [exIntensity, setExIntensity] = useState(1);

  const [waterLog, setWaterLog] = useState([]);
  const [waterManual, setWaterManual] = useState('');

  useEffect(() => {
    loadFoods();
    loadWater();
    loadTemplates();
  }, []);

  const loadRecentFoods = async (allFoods) => {
    const logStr = await AsyncStorage.getItem(`calo_food_log_${user.id}`);
    const log = logStr ? JSON.parse(logStr) : [];
    
    log.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));

    const uniqueIds = [];
    log.forEach(entry => {
      if (!uniqueIds.includes(entry.foodId)) uniqueIds.push(entry.foodId);
    });
    
    const recent = uniqueIds.map(id => {
      const entry = log.find(e => e.foodId === id);
      return allFoods.find(f => f.id === id) || (entry && entry.customFoodData);
    }).filter(Boolean);
    setRecentFoods(recent);
  };

  const loadTemplates = async () => {
    const stored = await AsyncStorage.getItem(`calo_templates_${user.id}`);
    setTemplates(stored ? JSON.parse(stored) : []);
  };

  const loadFoods = async () => {
    const stored = await AsyncStorage.getItem(`calo_foods_${user.id}`);
    const customFoods = stored ? JSON.parse(stored).filter(f => f.is_custom) : [];
    const allFoods = [...customFoods, ...PRELOADED_FOODS];
    setFoods(allFoods);
    loadRecentFoods(allFoods);
  };

  const loadWater = async () => {
    const stored = await AsyncStorage.getItem(`calo_water_log_${user.id}`);
    setWaterLog(stored ? JSON.parse(stored) : []);
  };

  const filteredFoods = foods.filter(f =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (f.aliases && f.aliases.some(alias => alias.toLowerCase().includes(searchQuery.toLowerCase())))
  );

  const openFoodModal = (food) => {
    setSelectedFood(food);
    const hasCustomUnit = food.default_serving_label && !['g', 'ml', '100g', '100 ml', '100ml'].includes(food.default_serving_label.toLowerCase());
    
    if (hasCustomUnit) {
      setLogUnit(food.default_serving_label);
      setLogQty('1');
    } else {
      setLogUnit(food.is_liquid ? 'ml' : 'g');
      setLogQty(String(food.default_serving_g || 100));
    }
  };

  const getMultiplier = () => {
    if (!selectedFood) return 0;
    const val = parseFloat(logQty) || 0;
    if (logUnit === 'g' || logUnit === 'ml') {
      return val / 100;
    }
    return (val * (selectedFood.default_serving_g || 100)) / 100;
  };

  const confirmLogFood = async () => {
    if (!selectedFood || !logQty || parseFloat(logQty) <= 0) return;
    
    const qtyGrams = getMultiplier() * 100;
    
    if (modalFlow === 'TEMPLATE') {
      const addedFood = { ...selectedFood, logQty: qtyGrams };
      setDraftTemplateFoods([...draftTemplateFoods, addedFood]);
      setSelectedFood(null);
      setTimeout(() => setShowCreateTemplateModal(true), 300);
      return;
    }

    const log = JSON.parse(await AsyncStorage.getItem(`calo_food_log_${user.id}`) || '[]');
    log.push({
      id: genId(),
      foodId: selectedFood.id,
      qty: Math.round(qtyGrams),
      meal: logMeal,
      date: todayStr(),
      time: new Date().toISOString(),
    });
    await AsyncStorage.setItem(`calo_food_log_${user.id}`, JSON.stringify(log));
    setSelectedFood(null);
    navigation.goBack();
  };

  const calculateCalories = (met, duration, intensity) => {
    if (!met || !duration) return '';
    const wt = profile?.weight || 70;
    return String(Math.round(met * intensity * wt * (parseFloat(duration) / 60)));
  };

  const selectExercisePreset = (preset) => {
    setExName(preset.name);
    setExMet(preset.met);
    setExCalories(calculateCalories(preset.met, exDuration, exIntensity));
  };

  const calcExerciseCalories = (duration) => {
    setExDuration(duration);
    setExCalories(calculateCalories(exMet, duration, exIntensity));
  };

  const updateIntensity = (intensity) => {
    setExIntensity(intensity);
    setExCalories(calculateCalories(exMet, exDuration, intensity));
  };

  const logExercise = async () => {
    if (!exName.trim() || !exDuration || !exCalories) return;
    const log = JSON.parse(await AsyncStorage.getItem(`calo_exercise_log_${user.id}`) || '[]');
    log.push({
      id: genId(),
      name: exName.trim(),
      duration: parseInt(exDuration),
      calories: parseInt(exCalories),
      date: todayStr(),
      time: new Date().toISOString(),
    });
    await AsyncStorage.setItem(`calo_exercise_log_${user.id}`, JSON.stringify(log));
    setExName('');
    setExDuration('');
    setExCalories('');
    setExMet(0);
    setExIntensity(1);
    navigation.goBack();
  };

  const addWater = async (amount) => {
    const log = [...waterLog];
    log.push({ date: todayStr(), amount, time: new Date().toISOString() });
    setWaterLog(log);
    await AsyncStorage.setItem(`calo_water_log_${user.id}`, JSON.stringify(log));
  };

  const todayWater = waterLog.filter(e => e.date === todayStr()).reduce((a, e) => a + e.amount, 0);



  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: c.bg, paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={[styles.screenTitle, { color: c.textPrimary }]}>Log Entry</Text>

        <View 
          style={[styles.pillTabs, { backgroundColor: theme.dark ? '#1a1a1a' : '#f0f0f0', borderColor: c.border }]}
          onLayout={(e) => setTabWidth((e.nativeEvent.layout.width - 10) / tabs.length)}
        >
          {tabWidth > 0 && (
            <Animated.View style={{
              position: 'absolute',
              width: tabWidth,
              top: 4, bottom: 4, left: 4,
              borderRadius: 26,
              backgroundColor: theme.dark ? '#fff' : '#fff',
              shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2,
              transform: [{ 
                translateX: tabSlide.interpolate({
                  inputRange: [0, 1, 2],
                  outputRange: [0, tabWidth, tabWidth * 2]
                }) 
              }]
            }} />
          )}
          {tabs.map(tab => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.pillTab, { backgroundColor: 'transparent' }]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={[styles.pillTabText, {
                color: activeTab === tab.key ? '#000' : c.textSecondary,
                fontWeight: activeTab === tab.key ? typography.weights.semibold : typography.weights.medium
              }]}>{tab.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {activeTab === 'food' && (
          <View style={styles.tabContent}>
            <View style={[styles.searchWrap, { backgroundColor: c.inputBg, borderColor: c.border }]}>
              <Search color={c.textMuted} size={18} strokeWidth={2} />
              <TextInput
                style={[styles.searchInput, { color: c.textPrimary }]}
                placeholder="Search foods..."
                placeholderTextColor={c.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            <View style={styles.actionRow}>
              {LOG_ACTIONS.map(action => (
                <TouchableOpacity
                  key={action.label}
                  style={[styles.actionBtn, { backgroundColor: c.card }]}
                  onPress={() => {
                    if (action.label === 'Add Custom') navigation.navigate('CustomFood', { onFoodCreated: openFoodModal });
                    if (action.label === 'Library') navigation.navigate('Library', { onSelectFood: openFoodModal });
                    if (action.label === 'Templates') navigation.navigate('Templates', { onLogTemplate: logTemplate });
                    if (action.label === 'Recent') {
                      navigation.navigate('RecentFoods', { onSelectFood: openFoodModal });
                    }
                  }}
                >
                  <View style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: action.color, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm }}>
                    {action.icon}
                  </View>
                  <Text style={[styles.actionBtnText, { color: c.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>{action.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {filteredFoods.slice(0, 20).map(food => (
              <TouchableOpacity
                key={food.id}
                style={[styles.foodItem, { borderBottomColor: c.border }]}
                onPress={() => openFoodModal(food)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.foodName, { color: c.textPrimary }]}>{food.name}</Text>
                  <Text style={[styles.foodMeta, { color: c.textMuted }]}>
                    {food.default_serving_label} · P:{food.protein}g C:{food.carbs}g F:{food.fat}g
                  </Text>
                </View>
                <Text style={[styles.foodCal, { color: c.textSecondary }]}>
                  {Math.round(food.calories * (food.default_serving_g || 100) / 100)} kcal
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {activeTab === 'exercise' && (
          <View style={styles.tabContent}>
            <Text style={[styles.sectionLabel, { color: c.textSecondary }]}>Common</Text>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false} 
              contentContainerStyle={{ flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.xs, paddingHorizontal: 2 }}
              style={{ marginBottom: spacing.sm, marginHorizontal: -2 }}
            >
              {EXERCISE_PRESETS.map(preset => (
                <TouchableOpacity
                  key={preset.name}
                  style={[styles.exerciseBtn, {
                    backgroundColor: exName === preset.name ? c.accent : c.card,
                    borderColor: exName === preset.name ? c.accent : c.border,
                  }]}
                  onPress={() => selectExercisePreset(preset)}
                >
                  <Text 
                    style={[styles.actionBtnText, { color: exName === preset.name ? (theme.dark ? '#000' : '#fff') : c.textPrimary }]}
                    numberOfLines={2}
                  >
                    {preset.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: c.textSecondary }]}>Exercise Name</Text>
              <TextInput
                style={[styles.input, { backgroundColor: c.inputBg, color: c.textPrimary, borderColor: c.border }]}
                placeholder="e.g. Running, Gym, Yoga"
                placeholderTextColor={c.textMuted}
                value={exName}
                onChangeText={setExName}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: c.textSecondary }]}>Duration (minutes)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: c.inputBg, color: c.textPrimary, borderColor: c.border }]}
                placeholder="30"
                placeholderTextColor={c.textMuted}
                value={exDuration}
                onChangeText={calcExerciseCalories}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: c.textSecondary }]}>Intensity</Text>
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                {[
                  { label: 'Light', value: 0.8 },
                  { label: 'Moderate', value: 1.0 },
                  { label: 'Vigorous', value: 1.2 }
                ].map(opt => (
                  <TouchableOpacity
                    key={opt.label}
                    style={{ flex: 1, paddingVertical: spacing.md, borderRadius: radius.pill, borderWidth: 1, borderColor: exIntensity === opt.value ? c.accent : c.border, backgroundColor: exIntensity === opt.value ? c.accent : c.card, alignItems: 'center' }}
                    onPress={() => updateIntensity(opt.value)}
                  >
                    <Text style={{ fontSize: typography.sizes.sm, fontWeight: typography.weights.medium, color: exIntensity === opt.value ? (theme.dark ? '#000' : '#fff') : c.textPrimary }}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: c.textSecondary }]}>Calories Burned</Text>
              <TextInput
                style={[styles.input, { backgroundColor: c.inputBg, color: c.textPrimary, borderColor: c.border }]}
                placeholder="200"
                placeholderTextColor={c.textMuted}
                value={exCalories}
                onChangeText={setExCalories}
                keyboardType="numeric"
              />
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: c.accent }]}
              onPress={logExercise}
            >
              <Text style={[styles.primaryBtnText, { color: theme.dark ? '#000' : '#fff' }]}>
                Log Exercise
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {activeTab === 'water' && (
          <View style={styles.tabContent}>
            <Text style={[styles.waterTotal, { color: c.textSecondary }]}>
              {(todayWater / 1000).toFixed(2)} L logged today
            </Text>

            <View style={styles.quickAddGrid}>
              {[250, 500, 750, 1000].map(amt => (
                <TouchableOpacity
                  key={amt}
                  style={[styles.quickAddBtn, { backgroundColor: c.card, borderColor: c.border }]}
                  onPress={() => addWater(amt)}
                >
                  <Text style={[styles.quickAddText, { color: c.textPrimary }]}>
                    +{amt / 1000} L
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: c.textSecondary }]}>Custom Amount (L)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: c.inputBg, color: c.textPrimary, borderColor: c.border }]}
                placeholder="0.35"
                placeholderTextColor={c.textMuted}
                value={waterManual}
                onChangeText={setWaterManual}
                keyboardType="decimal-pad"
              />
            </View>
            <TouchableOpacity
              style={[styles.secondaryBtn, { backgroundColor: c.card, borderColor: c.border }]}
              onPress={() => {
                if (waterManual) {
                  addWater(Math.round(parseFloat(waterManual) * 1000));
                  setWaterManual('');
                }
              }}
            >
              <Text style={[styles.secondaryBtnText, { color: c.textPrimary }]}>Add</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      <TouchableOpacity
        style={[styles.fab, { backgroundColor: c.accent }]}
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

      <BottomSheetModal 
        isVisible={!!selectedFood} 
        onClose={() => setSelectedFood(null)}
      >
        <View style={[styles.bottomSheet, { backgroundColor: c.card, paddingBottom: insets.bottom }]}>
          <View {...panResponder.panHandlers} style={{ paddingVertical: spacing.md, marginBottom: spacing.sm }}>
            <View style={styles.sheetHandle} />
          </View>
          
        <ScrollView 
              contentContainerStyle={{ paddingBottom: spacing.xl }} 
              showsVerticalScrollIndicator={false}
              onScroll={(e) => { foodScrollY.current = e.nativeEvent.contentOffset.y; }}
              scrollEventThrottle={16}
            >
              <Text style={[styles.sheetTitle, { color: c.textPrimary }]}>{selectedFood?.name}</Text>
              
              <Text style={[styles.label, { color: c.textSecondary, marginBottom: spacing.sm }]}>Quantity</Text>
              <View style={[styles.input, { backgroundColor: c.inputBg, borderColor: c.border, flexDirection: 'row', alignItems: 'center', paddingHorizontal: logUnit !== 'g' && logUnit !== 'ml' ? spacing.xs : spacing.md }]}>
                {logUnit !== 'g' && logUnit !== 'ml' && (
                  <TouchableOpacity 
                    style={{ width: 40, height: 40, justifyContent: 'center', alignItems: 'center', borderRadius: radius.sm, backgroundColor: c.card }}
                    onPress={() => {
                      const v = parseFloat(logQty) || 0;
                      if (v > 0.5) setLogQty(String(v - 1 > 0 ? v - 1 : 0.5));
                    }}
                  >
                    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={c.textPrimary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M5 12h14" />
                    </Svg>
                  </TouchableOpacity>
                )}
                
                <TextInput
                  style={{ flex: 1, color: c.textPrimary, fontSize: typography.sizes.body, textAlign: logUnit !== 'g' && logUnit !== 'ml' ? 'center' : 'left' }}
                  keyboardType="numeric"
                  value={logQty}
                  onChangeText={setLogQty}
                />

                {logUnit !== 'g' && logUnit !== 'ml' && (
                  <TouchableOpacity 
                    style={{ width: 40, height: 40, justifyContent: 'center', alignItems: 'center', borderRadius: radius.sm, backgroundColor: c.card }}
                    onPress={() => {
                      const v = parseFloat(logQty) || 0;
                      setLogQty(String(v + 1));
                    }}
                  >
                    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={c.textPrimary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M12 5v14m-7-7h14" />
                    </Svg>
                  </TouchableOpacity>
                )}
              </View>

              <Text style={[styles.label, { color: c.textSecondary, marginTop: spacing.md, marginBottom: spacing.sm }]}>Unit</Text>
              <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
                {[selectedFood?.is_liquid ? 'ml' : 'g', selectedFood?.default_serving_label && !['g', 'ml', '100g', '100 ml', '100ml'].includes(selectedFood.default_serving_label.toLowerCase()) ? selectedFood.default_serving_label : null].filter(Boolean).map(unit => {
                  const isSelected = logUnit === unit;
                  return (
                    <TouchableOpacity 
                      key={unit} 
                      onPress={() => setLogUnit(unit)} 
                      style={[styles.pillBtn, { backgroundColor: isSelected ? c.inputBg : 'transparent', borderColor: isSelected ? c.textSecondary : c.border }]}
                    >
                      <Text style={[styles.pillBtnText, { color: isSelected ? c.textPrimary : c.textSecondary }]}>{unit}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={[styles.macroBox, { borderColor: c.border }]}>
                <View style={{ alignItems: 'center' }}>
                  <Text style={[styles.macroVal, { color: c.textPrimary, fontSize: typography.sizes.h3 }]}>{Math.round(selectedFood?.calories * getMultiplier() || 0)}</Text>
                  <Text style={[styles.macroLab, { color: c.textSecondary }]}>kcal</Text>
                </View>
                <View style={{ alignItems: 'center' }}>
                  <Text style={[styles.macroVal, { color: c.textPrimary, fontSize: typography.sizes.bodyLg }]}>{round(selectedFood?.protein * getMultiplier() || 0)}g</Text>
                  <Text style={[styles.macroLab, { color: c.textSecondary }]}>Protein</Text>
                </View>
                <View style={{ alignItems: 'center' }}>
                  <Text style={[styles.macroVal, { color: c.textPrimary, fontSize: typography.sizes.bodyLg }]}>{round(selectedFood?.carbs * getMultiplier() || 0)}g</Text>
                  <Text style={[styles.macroLab, { color: c.textSecondary }]}>Carbs</Text>
                </View>
                <View style={{ alignItems: 'center' }}>
                  <Text style={[styles.macroVal, { color: c.textPrimary, fontSize: typography.sizes.bodyLg }]}>{round(selectedFood?.fat * getMultiplier() || 0)}g</Text>
                  <Text style={[styles.macroLab, { color: c.textSecondary }]}>Fat</Text>
                </View>
              </View>

              <Text style={[styles.label, { color: c.textSecondary, marginTop: spacing.md, marginBottom: spacing.sm }]}>Meal</Text>
              <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
                {['breakfast', 'lunch', 'dinner', 'snack'].map(meal => {
                  const isSelected = logMeal === meal;
                  return (
                    <TouchableOpacity 
                      key={meal} 
                      onPress={() => setLogMeal(meal)} 
                      style={[styles.pillBtn, { backgroundColor: isSelected ? c.inputBg : 'transparent', borderColor: isSelected ? c.textSecondary : c.border }]}
                    >
                      <Text style={[styles.pillBtnText, { color: isSelected ? c.textPrimary : c.textSecondary }]}>
                        {meal === 'snack' ? 'Snacks' : meal.charAt(0).toUpperCase() + meal.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: theme.dark ? '#fff' : '#000', marginTop: spacing.xl }]} onPress={confirmLogFood}>
                <Text style={[styles.primaryBtnText, { color: theme.dark ? '#000' : '#fff' }]}>{modalFlow === 'TEMPLATE' ? 'Add to Template' : 'Log Food'}</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={{ padding: spacing.md, alignItems: 'center', marginTop: spacing.sm }} onPress={() => setSelectedFood(null)}>
                <Text style={{ color: c.textSecondary, fontWeight: typography.weights.medium }}>Cancel</Text>
              </TouchableOpacity>
            </ScrollView>
        </View>
      </BottomSheetModal>

      </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.md },
  screenTitle: { fontSize: typography.sizes.h3, fontWeight: typography.weights.bold, marginBottom: spacing.md },
  pillTabs: { flexDirection: 'row', borderRadius: radius.pill, borderWidth: 1, marginBottom: spacing.md, padding: 4 },
  pillTab: { flex: 1, paddingVertical: 14, alignItems: 'center', borderRadius: radius.pill },
  pillTabText: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium },
  tabContent: { gap: spacing.md },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center', borderRadius: radius.pill,
    borderWidth: 1, paddingHorizontal: spacing.md, height: 44, gap: spacing.sm,
  },
  searchInput: { flex: 1, fontSize: typography.sizes.body },
  actionRow: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'space-between', marginBottom: spacing.sm },
  actionBtn: { flex: 1, aspectRatio: 0.85, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2, paddingVertical: spacing.sm },
  exerciseBtn: { width: 72, height: 72, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  actionBtnText: { fontSize: typography.sizes.xs, fontWeight: typography.weights.medium, textAlign: 'center' },
  foodItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: 1 },
  foodName: { fontSize: typography.sizes.body, fontWeight: typography.weights.medium },
  foodMeta: { fontSize: typography.sizes.xs, marginTop: 2 },
  foodCal: { fontSize: typography.sizes.sm, fontVariant: ['tabular-nums'], marginLeft: spacing.sm },
  sectionLabel: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium },
  inputGroup: { gap: spacing.xs },
  label: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium },
  input: { height: 50, borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: spacing.md, fontSize: typography.sizes.body },
  primaryBtn: { height: 50, borderRadius: radius.pill, justifyContent: 'center', alignItems: 'center' },
  primaryBtnText: { fontSize: typography.sizes.body, fontWeight: typography.weights.semibold },
  secondaryBtn: { height: 50, borderRadius: radius.pill, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  secondaryBtnText: { fontSize: typography.sizes.body, fontWeight: typography.weights.medium },
  waterTotal: { fontSize: typography.sizes.body, marginBottom: spacing.sm },
  quickAddGrid: { flexDirection: 'row', gap: spacing.sm },
  quickAddBtn: { flex: 1, paddingVertical: spacing.md, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center' },
  quickAddText: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject },
  bottomSheet: { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, maxHeight: '90%' },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(150,150,150,0.3)', alignSelf: 'center' },
  fab: {
    position: 'absolute', right: spacing.lg, bottom: spacing.lg,
    width: 56, height: 56, borderRadius: 28,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 8,
  },
  sheetTitle: { fontSize: typography.sizes.h3, fontWeight: typography.weights.bold, marginBottom: spacing.lg },
  pillBtn: { paddingHorizontal: spacing.md, paddingVertical: 10, borderRadius: radius.pill, borderWidth: 1 },
  pillBtnText: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium },
  macroBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, marginTop: spacing.xl, marginBottom: spacing.md },
  macroVal: { fontWeight: typography.weights.semibold },
  macroLab: { fontSize: typography.sizes.xs, marginTop: 4 },
});
