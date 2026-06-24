import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Switch, Alert, Animated, LayoutAnimation, TextInput, Image
} from 'react-native';
import { CenterModal } from '../components/Modals';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useUnits } from '../contexts/UnitContext';
import { spacing, radius, typography } from '../lib/theme';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCustomAlert } from '../contexts/AlertContext';

const AnimatedSegmentedControl = ({ label, options, selectedValue, onSelect, helperText, isLast }) => {
  const { theme } = useTheme();
  const c = theme.colors;
  const [tabWidth, setTabWidth] = React.useState(0);
  
  const initialIdx = React.useMemo(() => Math.max(0, options.findIndex(o => o.value === selectedValue)), []);
  const slideAnim = React.useRef(new Animated.Value(initialIdx)).current;
  const isInitialMount = React.useRef(true);

  React.useEffect(() => {
    const idx = options.findIndex(o => o.value === selectedValue);
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    Animated.spring(slideAnim, {
      toValue: idx,
      useNativeDriver: false,
      tension: 60,
      friction: 8,
    }).start();
  }, [selectedValue]);

  return (
    <View style={[{ padding: spacing.md, borderBottomColor: c.border }, !isLast && { borderBottomWidth: 1 }]}>
      <Text style={[styles.rowLabel, { color: c.textPrimary, marginBottom: spacing.md }]}>{label}</Text>
      <View 
        style={[styles.segmentedWrap, { backgroundColor: theme.dark ? '#1a1a1a' : '#f0f0f0', borderColor: c.border }]}
        onLayout={(e) => setTabWidth((e.nativeEvent.layout.width - 10) / options.length)}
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
              translateX: slideAnim.interpolate({
                inputRange: options.map((_, i) => i),
                outputRange: options.map((_, i) => tabWidth * i)
              }) 
            }]
          }} />
        )}
        {options.map((opt) => {
          const isActive = selectedValue === opt.value;
          return (
            <TouchableOpacity
              key={opt.value}
              style={[styles.segmentedBtn, { backgroundColor: 'transparent' }]}
              onPress={() => onSelect(opt.value)}
            >
              <Text style={[styles.segmentedText, { 
                color: isActive ? '#000' : c.textSecondary,
                fontWeight: isActive ? typography.weights.semibold : typography.weights.medium
              }]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {helperText && (
        <Text style={{ color: c.textSecondary, fontSize: typography.sizes.sm, marginTop: spacing.sm }}>{helperText}</Text>
      )}
    </View>
  );
};

export default function SettingsScreen({ navigation }) {
  const { theme, isDark, toggleTheme } = useTheme();
  const { user, profile, signOut, saveProfile } = useAuth();
  const { isMetric, setUnits, convert } = useUnits();
  const { showAlert } = useCustomAlert();
  const insets = useSafeAreaInsets();
  const c = theme.colors;
  
  const [exerciseMode, setExerciseMode] = React.useState('net');
  const [editingField, setEditingField] = React.useState(null);
  const [editValue, setEditValue] = React.useState('');

  const handleEditPress = (key, label, currentValue, keyboardType = 'numeric') => {
    setEditingField({ key, label, keyboardType });
    setEditValue(String(currentValue || ''));
  };

  const handleSaveField = async () => {
    if (!editingField) return;
    
    let newValue = editValue;
    if (editingField.keyboardType === 'numeric') {
      newValue = parseFloat(editValue) || 0;
      if (editingField.key === 'weight' && !isMetric) {
        newValue = convert.lbsToKg(newValue);
      }
    }

    const updatedProfile = { ...profile, [editingField.key]: newValue };
    await saveProfile(updatedProfile);
    setEditingField(null);
  };

  React.useEffect(() => {
    AsyncStorage.getItem('calo_exercise_mode').then(mode => {
      if (mode) setExerciseMode(mode);
    });
  }, []);

  const handleSetExerciseMode = async (mode) => {
    setExerciseMode(mode);
    await AsyncStorage.setItem('calo_exercise_mode', mode);
  };

  const handleLogout = () => {
    showAlert('Log Out', 'Are you sure you want to log out?', [
      { text: 'CANCEL', style: 'cancel' },
      { text: 'LOG OUT', style: 'destructive', onPress: signOut }
    ]);
  };

  const handleClearToday = () => {
    showAlert('Clear Today', "Are you sure? This will delete all food, exercise, and water logged today.", [
      { text: 'CANCEL', style: 'cancel' },
      { 
        text: 'CLEAR', 
        style: 'destructive',
        onPress: async () => {
        const today = new Date().toISOString().split('T')[0];
        
        const fl = JSON.parse(await AsyncStorage.getItem(`calo_food_log_${user.id}`) || '[]');
        await AsyncStorage.setItem(`calo_food_log_${user.id}`, JSON.stringify(fl.filter(f => f.date !== today)));
        
        const el = JSON.parse(await AsyncStorage.getItem(`calo_exercise_log_${user.id}`) || '[]');
        await AsyncStorage.setItem(`calo_exercise_log_${user.id}`, JSON.stringify(el.filter(e => e.date !== today)));

        const wl = JSON.parse(await AsyncStorage.getItem(`calo_water_log_${user.id}`) || '[]');
        await AsyncStorage.setItem(`calo_water_log_${user.id}`, JSON.stringify(wl.filter(w => w.date !== today)));

        showAlert('Success', "Today's log has been cleared.");
      }},
    ]);
  };

  const handleResetAll = () => {
    showAlert('Reset All Data', "WARNING: This will permanently delete ALL your logs and custom foods. Your profile will be kept. Are you sure?", [
      { text: 'CANCEL', style: 'cancel' },
      {
        text: 'RESET ALL',
        style: 'destructive',
        onPress: async () => {
        await AsyncStorage.removeItem(`calo_food_log_${user.id}`);
        await AsyncStorage.removeItem(`calo_exercise_log_${user.id}`);
        await AsyncStorage.removeItem(`calo_water_log_${user.id}`);
        await AsyncStorage.removeItem(`calo_foods_${user.id}`);
        await AsyncStorage.removeItem(`calo_templates_${user.id}`);
        await AsyncStorage.removeItem(`calo_recent_foods_${user.id}`);
        await AsyncStorage.removeItem(`calo_weight_log_${user.id}`);
        showAlert("Success", "All your data has been deleted.");
      }},
    ]);
  };

  const renderRow = (label, value, onPress, isDestructive = false) => (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: c.border }]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.7}
    >
      <Text style={[styles.rowLabel, { color: isDestructive ? c.destructive : c.textPrimary }]}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={[styles.rowValue, { color: c.textSecondary, marginRight: onPress && !isDestructive ? spacing.xs : 0 }]}>{value}</Text>
        {onPress && !isDestructive && <Text style={{ color: c.textMuted, fontSize: 16 }}>›</Text>}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: c.bg, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md }}>
          <Text style={[styles.screenTitle, { color: c.textPrimary, marginBottom: 0 }]}>Settings</Text>
          {user?.user_metadata?.avatar_url ? (
            <Image 
              source={{ uri: user.user_metadata.avatar_url }} 
              style={{ width: 44, height: 44, borderRadius: 22 }} 
            />
          ) : (
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.border, justifyContent: 'center', alignItems: 'center' }}>
              <Ionicons name="person" size={24} color={c.textSecondary} />
            </View>
          )}
        </View>

         <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: c.textSecondary }]}>Profile</Text>
          <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
            {renderRow('Name', profile?.name || '', () => handleEditPress('name', 'Name', profile?.name, 'default'))}
            {renderRow('Age', String(profile?.age || ''), () => handleEditPress('age', 'Age', profile?.age, 'numeric'))}
            {renderRow('Height', convert.displayHeight(profile?.height || 0), () => handleEditPress('height', 'Height (cm)', profile?.height, 'numeric'))}
            {renderRow('Weight', `${convert.displayWeight(profile?.weight || 0)} ${convert.weightLabel}`, () => handleEditPress('weight', `Weight (${convert.weightLabel})`, convert.displayWeight(profile?.weight || 0), 'numeric'))}
            {renderRow('Sex', profile?.sex ? (profile.sex.charAt(0).toUpperCase() + profile.sex.slice(1)) : '', () => handleEditPress('sex', 'Sex (Male/Female)', profile?.sex, 'default'))}
        </View>
      </View>

       <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: c.textSecondary }]}>Targets</Text>
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          {renderRow('Daily Calories', `${profile?.calories || 0} kcal`, () => handleEditPress('calories', 'Daily Calories (kcal)', profile?.calories, 'numeric'))}
          {renderRow('Protein', `${profile?.protein || 0}g`, () => handleEditPress('protein', 'Protein (g)', profile?.protein, 'numeric'))}
          {renderRow('Carbs', `${profile?.carbs || 0}g`, () => handleEditPress('carbs', 'Carbs (g)', profile?.carbs, 'numeric'))}
          {renderRow('Fat', `${profile?.fat || 0}g`, () => handleEditPress('fat', 'Fat (g)', profile?.fat, 'numeric'))}
          {renderRow('Fiber', `${profile?.fiber || 30}g`, () => handleEditPress('fiber', 'Fiber (g)', profile?.fiber || 30, 'numeric'))}
          {renderRow('Sugar', `${profile?.sugar || 50}g`, () => handleEditPress('sugar', 'Sugar (g)', profile?.sugar || 50, 'numeric'))}

          {renderRow('Water', `${(profile?.water || 3000)/1000} L`, () => handleEditPress('water', 'Water Goal (ml)', profile?.water || 3000, 'numeric'))}
        </View>
      </View>

       <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: c.textSecondary }]}>Preferences</Text>
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={[styles.row, { borderBottomColor: c.border }]}>
            <Text style={[styles.rowLabel, { color: c.textPrimary }]}>Dark Mode</Text>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: '#767577', true: c.accent }}
              thumbColor={isDark ? '#fff' : '#f4f3f4'}
            />
          </View>

          <AnimatedSegmentedControl
            label="Unit System"
            options={[{ label: 'Metric', value: 'metric' }, { label: 'Imperial', value: 'imperial' }]}
            selectedValue={isMetric ? 'metric' : 'imperial'}
            onSelect={(val) => setUnits(val)}
            isLast={false}
          />
          
          <AnimatedSegmentedControl
            label="Exercise Calories Mode"
            options={[{ label: 'Net mode', value: 'net' }, { label: 'Gross mode', value: 'gross' }]}
            selectedValue={exerciseMode}
            onSelect={handleSetExerciseMode}
            helperText={exerciseMode === 'net' ? 'Burned calories are added to your daily goal' : 'Burned calories do not affect your daily goal'}
            isLast={true}
          />
        </View>
      </View>

       <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: c.textSecondary }]}>Data</Text>
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          {renderRow('Clear Today\'s Log', '›', handleClearToday, true)}
          {renderRow('Reset All Data', '›', handleResetAll, true)}
        </View>
      </View>

      <TouchableOpacity
        style={[styles.logoutBtn, { backgroundColor: c.card, borderColor: c.border }]}
        onPress={handleLogout}
      >
        <Text style={[styles.logoutText, { color: c.destructive }]}>Log Out</Text>
      </TouchableOpacity>

      <Text style={[styles.version, { color: c.textMuted }]}>CALO Native v1.0</Text>
      
      <View style={{ height: 100 }} />
      </ScrollView>

       <CenterModal
        isVisible={!!editingField}
        onClose={() => setEditingField(null)}
      >
        <View style={{ backgroundColor: c.card, borderRadius: 24, padding: spacing.xl, paddingTop: spacing.xl * 1.5, width: '90%', alignSelf: 'center', position: 'relative' }}>
          <TouchableOpacity 
            onPress={() => setEditingField(null)} 
            style={{ position: 'absolute', top: 16, right: 16, zIndex: 10, padding: 4 }}
          >
            <Ionicons name="close" size={24} color={c.textSecondary} />
          </TouchableOpacity>
          
          <Text style={{ fontSize: typography.sizes.h3, fontWeight: typography.weights.bold, color: c.textPrimary, marginBottom: spacing.md, textAlign: 'center' }}>
            Edit {editingField?.label}
          </Text>
          
          <TextInput
            style={[styles.input, { backgroundColor: c.inputBg, color: c.textPrimary, borderColor: c.border, marginBottom: spacing.xl }]}
            value={editValue}
            onChangeText={setEditValue}
            keyboardType={editingField?.keyboardType || 'default'}
            autoFocus
            selectTextOnFocus
          />
          
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: c.accent, width: '100%' }]}
            onPress={handleSaveField}
          >
            <Text style={[styles.primaryBtnText, { color: isDark ? '#000' : '#fff' }]}>Save</Text>
          </TouchableOpacity>
        </View>
      </CenterModal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.md },
  screenTitle: { fontSize: typography.sizes.h3, fontWeight: typography.weights.bold, marginBottom: spacing.md },
  section: { marginBottom: spacing.lg },
  sectionTitle: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium, marginBottom: spacing.xs, marginLeft: spacing.sm },
  card: { borderRadius: radius.md, borderWidth: 1, overflow: 'hidden' },
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: spacing.md, paddingVertical: spacing.md, borderBottomWidth: 1,
  },
  rowLabel: { fontSize: typography.sizes.body },
  rowValue: { fontSize: typography.sizes.body },
  logoutBtn: {
    padding: spacing.md, borderRadius: radius.md, borderWidth: 1,
    alignItems: 'center', marginBottom: spacing.xl,
  },
  logoutText: { fontSize: typography.sizes.body, fontWeight: typography.weights.semibold },
  version: { textAlign: 'center', fontSize: typography.sizes.xs },
  segmentedWrap: { flexDirection: 'row', borderRadius: 30, padding: 4, borderWidth: 1 },
  segmentedBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 26 },
  segmentedText: { fontSize: typography.sizes.body },
  input: {
    borderWidth: 1, borderRadius: radius.md, padding: spacing.md,
    fontSize: typography.sizes.body,
  },
  primaryBtn: {
    padding: spacing.md, borderRadius: radius.pill,
    alignItems: 'center', justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: typography.sizes.body, fontWeight: typography.weights.bold,
  },
});
