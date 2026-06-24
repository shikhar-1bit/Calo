import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, Animated,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useUnits } from '../contexts/UnitContext';
import { useAuth } from '../contexts/AuthContext';
import { spacing, radius, typography } from '../lib/theme';

const ACTIVITY_LEVELS = [
  { value: 'sedentary', title: 'Sedentary', desc: 'Desk job, little movement' },
  { value: 'lightly_active', title: 'Lightly Active', desc: 'Light exercise 1–3 days/week' },
  { value: 'moderately_active', title: 'Moderately Active', desc: 'Moderate exercise 3–5 days/week' },
  { value: 'very_active', title: 'Very Active', desc: 'Hard exercise 6–7 days/week' },
  { value: 'extremely_active', title: 'Extremely Active', desc: 'Physical job + training daily' },
];

const GOALS = [
  { value: 'lose_weight', title: 'Lose Weight', desc: 'Calorie deficit to shed fat' },
  { value: 'maintain', title: 'Maintain Weight', desc: 'Stay at your current weight' },
  { value: 'gain_muscle', title: 'Gain Muscle', desc: 'Calorie surplus for muscle growth' },
];

const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
  extremely_active: 1.9,
};

export default function OnboardingScreen() {
  const { theme } = useTheme();
  const { isMetric, setUnits, convert } = useUnits();
  const { saveProfile } = useAuth();
  const c = theme.colors;

  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [height, setHeight] = useState('');
  const [heightFt, setHeightFt] = useState('');
  const [heightIn, setHeightIn] = useState('');
  const [weight, setWeight] = useState('');
  const [goalWeight, setGoalWeight] = useState('');
  const [sex, setSex] = useState('male');
  const [activity, setActivity] = useState('');
  const [goal, setGoal] = useState('');
  const [errors, setErrors] = useState({});

  const [unitTabWidth, setUnitTabWidth] = useState(0);
  const unitSlide = useRef(new Animated.Value(isMetric ? 0 : 1)).current;

  useEffect(() => {
    Animated.spring(unitSlide, {
      toValue: isMetric ? 0 : 1,
      useNativeDriver: true,
      stiffness: 300, damping: 25,
    }).start();
  }, [isMetric]);

  const [sexTabWidth, setSexTabWidth] = useState(0);
  const sexSlide = useRef(new Animated.Value(sex === 'male' ? 0 : 1)).current;

  useEffect(() => {
    Animated.spring(sexSlide, {
      toValue: sex === 'male' ? 0 : 1,
      useNativeDriver: true,
      stiffness: 300, damping: 25,
    }).start();
  }, [sex]);

  const calculateTargets = () => {
    const ageNum = parseInt(age);
    const heightCm = isMetric ? parseFloat(height) : convert.ftInToCm(parseInt(heightFt) || 0, parseInt(heightIn) || 0);
    const weightKg = isMetric ? parseFloat(weight) : convert.lbsToKg(parseFloat(weight));

    // Mifflin-St Jeor formula for BMR
    let bmr;
    if (sex === 'male') {
      bmr = 10 * weightKg + 6.25 * heightCm - 5 * ageNum + 5;
    } else {
      bmr = 10 * weightKg + 6.25 * heightCm - 5 * ageNum - 161;
    }

    const tdee = Math.round(bmr * (ACTIVITY_MULTIPLIERS[activity] || 1.2));
    let calories = tdee;
    let proteinMultiplier = 1.8;

    if (goal === 'lose_weight') {
      calories = Math.round(tdee - 500);
      proteinMultiplier = 1.6;
    } else if (goal === 'gain_muscle') {
      calories = Math.round(tdee + 300);
      proteinMultiplier = 2.0;
    } else if (goal === 'maintain') {
      proteinMultiplier = 1.8;
    }

    const protein = Math.round(weightKg * proteinMultiplier);
    const fat = Math.round((calories * 0.25) / 9);
    const carbs = Math.round((calories - protein * 4 - fat * 9) / 4);

    return { calories, protein, carbs, fat, tdee };
  };

  const validateStep1 = () => {
    const errs = {};
    if (!name.trim()) errs.name = 'Name is required';
    if (!age || parseInt(age) < 1 || parseInt(age) > 120) errs.age = 'Enter a valid age';
    if (isMetric) {
      if (!height || parseFloat(height) < 50 || parseFloat(height) > 300) errs.height = 'Enter a valid height';
    } else {
      if (!heightFt || parseInt(heightFt) < 1 || parseInt(heightFt) > 9) errs.height = 'Enter valid height';
    }
    if (!weight || parseFloat(weight) < 10) errs.weight = 'Enter a valid weight';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const nextStep = () => {
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !activity) return;
    if (step === 3 && !goal) return;
    setStep(step + 1);
  };

  const finish = async () => {
    const heightCm = isMetric ? parseFloat(height) : convert.ftInToCm(parseInt(heightFt) || 0, parseInt(heightIn) || 0);
    const weightKg = isMetric ? parseFloat(weight) : convert.lbsToKg(parseFloat(weight));
    const targets = calculateTargets();

    const profile = {
      name: name.trim(),
      age: parseInt(age),
      height: heightCm,
      weight: weightKg,
      goalWeight: goalWeight ? (isMetric ? parseFloat(goalWeight) : convert.lbsToKg(parseFloat(goalWeight))) : null,
      sex,
      activity,
      goal,
      calories: targets.calories,
      protein: targets.protein,
      carbs: targets.carbs,
      fat: targets.fat,
      water: 3000,
      onboarded: true,
    };

    await saveProfile(profile);
  };

  const renderProgressDots = () => (
    <View style={styles.progressRow}>
      {[1, 2, 3, 4].map(i => (
        <View
          key={i}
          style={[styles.progressDot, {
            backgroundColor: i <= step ? c.accent : c.border,
            width: i === step ? 24 : 8,
          }]}
        />
      ))}
    </View>
  );

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <Text style={[styles.stepTitle, { color: c.textPrimary }]}>Welcome to CALO</Text>
      <Text style={[styles.stepSubtitle, { color: c.textSecondary }]}>
        Let's set up your profile to calculate your daily targets.
      </Text>

         <View style={styles.inputGroup}>
        <Text style={[styles.label, { color: c.textSecondary }]}>Unit System</Text>
        <View 
          style={[styles.pillTabs, { backgroundColor: theme.dark ? '#1a1a1a' : '#f0f0f0', borderColor: c.border }]}
          onLayout={(e) => setUnitTabWidth((e.nativeEvent.layout.width - 10) / 2)}
        >
          {unitTabWidth > 0 && (
            <Animated.View style={{
              position: 'absolute', width: unitTabWidth, top: 4, bottom: 4, left: 4,
              borderRadius: 26, backgroundColor: theme.dark ? '#fff' : '#fff',
              shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2,
              transform: [{ translateX: unitSlide.interpolate({ inputRange: [0, 1], outputRange: [0, unitTabWidth] }) }]
            }} />
          )}
          <TouchableOpacity
            style={[styles.pillTab, { backgroundColor: 'transparent' }]}
            onPress={() => setUnits('metric')}
          >
            <Text style={[styles.pillTabText, {
              color: isMetric ? '#000' : c.textSecondary,
              fontWeight: isMetric ? typography.weights.semibold : typography.weights.medium
            }]}>
              Metric (kg, cm)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.pillTab, { backgroundColor: 'transparent' }]}
            onPress={() => setUnits('imperial')}
          >
            <Text style={[styles.pillTabText, {
              color: !isMetric ? '#000' : c.textSecondary,
              fontWeight: !isMetric ? typography.weights.semibold : typography.weights.medium
            }]}>
              Imperial (lbs, ft)
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={[styles.label, { color: c.textSecondary }]}>Name</Text>
        <TextInput
          style={[styles.input, { backgroundColor: c.inputBg, color: c.textPrimary, borderColor: errors.name ? c.destructive : c.border }]}
          placeholder="Your name"
          placeholderTextColor={c.textMuted}
          value={name}
          onChangeText={setName}
        />
        {errors.name && <Text style={[styles.errorText, { color: c.destructive }]}>{errors.name}</Text>}
      </View>

      <View style={styles.inputGroup}>
        <Text style={[styles.label, { color: c.textSecondary }]}>Age</Text>
        <TextInput
          style={[styles.input, { backgroundColor: c.inputBg, color: c.textPrimary, borderColor: errors.age ? c.destructive : c.border }]}
          placeholder="25"
          placeholderTextColor={c.textMuted}
          value={age}
          onChangeText={setAge}
          keyboardType="numeric"
        />
        {errors.age && <Text style={[styles.errorText, { color: c.destructive }]}>{errors.age}</Text>}
      </View>

      {isMetric ? (
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: c.textSecondary }]}>Height (cm)</Text>
          <TextInput
            style={[styles.input, { backgroundColor: c.inputBg, color: c.textPrimary, borderColor: errors.height ? c.destructive : c.border }]}
            placeholder="170"
            placeholderTextColor={c.textMuted}
            value={height}
            onChangeText={setHeight}
            keyboardType="numeric"
          />
          {errors.height && <Text style={[styles.errorText, { color: c.destructive }]}>{errors.height}</Text>}
        </View>
      ) : (
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: c.textSecondary }]}>Height</Text>
          <View style={styles.heightRow}>
            <View style={{ flex: 1 }}>
              <TextInput
                style={[styles.input, { backgroundColor: c.inputBg, color: c.textPrimary, borderColor: errors.height ? c.destructive : c.border }]}
                placeholder="5"
                placeholderTextColor={c.textMuted}
                value={heightFt}
                onChangeText={setHeightFt}
                keyboardType="numeric"
              />
              <Text style={[styles.unitLabel, { color: c.textMuted }]}>ft</Text>
            </View>
            <View style={{ flex: 1 }}>
              <TextInput
                style={[styles.input, { backgroundColor: c.inputBg, color: c.textPrimary, borderColor: errors.height ? c.destructive : c.border }]}
                placeholder="8"
                placeholderTextColor={c.textMuted}
                value={heightIn}
                onChangeText={setHeightIn}
                keyboardType="numeric"
              />
              <Text style={[styles.unitLabel, { color: c.textMuted }]}>in</Text>
            </View>
          </View>
          {errors.height && <Text style={[styles.errorText, { color: c.destructive }]}>{errors.height}</Text>}
        </View>
      )}

      <View style={styles.inputGroup}>
        <Text style={[styles.label, { color: c.textSecondary }]}>
          Current Weight ({isMetric ? 'kg' : 'lbs'})
        </Text>
        <TextInput
          style={[styles.input, { backgroundColor: c.inputBg, color: c.textPrimary, borderColor: errors.weight ? c.destructive : c.border }]}
          placeholder={isMetric ? '70' : '154'}
          placeholderTextColor={c.textMuted}
          value={weight}
          onChangeText={setWeight}
          keyboardType="decimal-pad"
        />
        {errors.weight && <Text style={[styles.errorText, { color: c.destructive }]}>{errors.weight}</Text>}
      </View>

      <View style={styles.inputGroup}>
        <Text style={[styles.label, { color: c.textSecondary }]}>
          Goal Weight ({isMetric ? 'kg' : 'lbs'}){' '}
          <Text style={{ fontWeight: '400', color: c.textMuted }}>— optional</Text>
        </Text>
        <TextInput
          style={[styles.input, { backgroundColor: c.inputBg, color: c.textPrimary, borderColor: c.border }]}
          placeholder={isMetric ? '65' : '143'}
          placeholderTextColor={c.textMuted}
          value={goalWeight}
          onChangeText={setGoalWeight}
          keyboardType="decimal-pad"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={[styles.label, { color: c.textSecondary }]}>Sex</Text>
        <View 
          style={[styles.pillTabs, { backgroundColor: theme.dark ? '#1a1a1a' : '#f0f0f0', borderColor: c.border }]}
          onLayout={(e) => setSexTabWidth((e.nativeEvent.layout.width - 10) / 2)}
        >
          {sexTabWidth > 0 && (
            <Animated.View style={{
              position: 'absolute', width: sexTabWidth, top: 4, bottom: 4, left: 4,
              borderRadius: 26, backgroundColor: theme.dark ? '#fff' : '#fff',
              shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2,
              transform: [{ translateX: sexSlide.interpolate({ inputRange: [0, 1], outputRange: [0, sexTabWidth] }) }]
            }} />
          )}
          <TouchableOpacity
            style={[styles.pillTab, { backgroundColor: 'transparent' }]}
            onPress={() => setSex('male')}
          >
            <Text style={[styles.pillTabText, {
              color: sex === 'male' ? '#000' : c.textSecondary,
              fontWeight: sex === 'male' ? typography.weights.semibold : typography.weights.medium
            }]}>
              Male
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.pillTab, { backgroundColor: 'transparent' }]}
            onPress={() => setSex('female')}
          >
            <Text style={[styles.pillTabText, {
              color: sex === 'female' ? '#000' : c.textSecondary,
              fontWeight: sex === 'female' ? typography.weights.semibold : typography.weights.medium
            }]}>
              Female
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
      <Text style={[styles.stepTitle, { color: c.textPrimary }]}>Activity Level</Text>
      <Text style={[styles.stepSubtitle, { color: c.textSecondary }]}>
        How active are you on a typical week?
      </Text>
      {ACTIVITY_LEVELS.map(item => (
        <TouchableOpacity
          key={item.value}
          style={[styles.optionCard, {
            backgroundColor: activity === item.value ? c.accent : c.card,
            borderColor: activity === item.value ? c.accent : c.border,
          }]}
          onPress={() => setActivity(item.value)}
          activeOpacity={0.7}
        >
          <Text style={[styles.optionTitle, {
            color: activity === item.value ? (theme.dark ? '#000' : '#fff') : c.textPrimary,
          }]}>{item.title}</Text>
          <Text style={[styles.optionDesc, {
            color: activity === item.value ? (theme.dark ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.7)') : c.textSecondary,
          }]}>{item.desc}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <Text style={[styles.stepTitle, { color: c.textPrimary }]}>Your Goal</Text>
      <Text style={[styles.stepSubtitle, { color: c.textSecondary }]}>
        What do you want to achieve?
      </Text>
      {GOALS.map(item => (
        <TouchableOpacity
          key={item.value}
          style={[styles.optionCard, {
            backgroundColor: goal === item.value ? c.accent : c.card,
            borderColor: goal === item.value ? c.accent : c.border,
          }]}
          onPress={() => setGoal(item.value)}
          activeOpacity={0.7}
        >
          <Text style={[styles.optionTitle, {
            color: goal === item.value ? (theme.dark ? '#000' : '#fff') : c.textPrimary,
          }]}>{item.title}</Text>
          <Text style={[styles.optionDesc, {
            color: goal === item.value ? (theme.dark ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.7)') : c.textSecondary,
          }]}>{item.desc}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderStep4 = () => {
    const targets = calculateTargets();
    return (
      <View style={styles.stepContent}>
        <Text style={[styles.stepTitle, { color: c.textPrimary }]}>Your Targets</Text>
        <Text style={[styles.stepSubtitle, { color: c.textSecondary }]}>
          These are calculated from your profile. You can adjust them in settings.
        </Text>
        <View style={[styles.summaryCard, { backgroundColor: c.card, borderColor: c.border }]}>
          {[
            { label: 'Daily Calories', value: `${targets.calories} kcal` },
            { label: 'Protein', value: `${targets.protein}g` },
            { label: 'Carbs', value: `${targets.carbs}g` },
            { label: 'Fat', value: `${targets.fat}g` },
          ].map((item, i) => (
            <View key={i} style={[styles.summaryRow, i > 0 && { borderTopWidth: 1, borderTopColor: c.border }]}>
              <Text style={[styles.summaryLabel, { color: c.textSecondary }]}>{item.label}</Text>
              <Text style={[styles.summaryValue, { color: c.textPrimary }]}>{item.value}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: c.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {renderProgressDots()}
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStep4()}
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: c.border }]}>
        {step > 1 && (
          <TouchableOpacity
            style={[styles.secondaryBtn, { backgroundColor: c.card, borderColor: c.border }]}
            onPress={() => setStep(step - 1)}
          >
            <Text style={[styles.secondaryBtnText, { color: c.textPrimary }]}>Back</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: c.accent, flex: step > 1 ? 2 : 1 }]}
          onPress={step === 4 ? finish : nextStep}
          activeOpacity={0.8}
        >
          <Text style={[styles.primaryBtnText, { color: theme.dark ? '#000' : '#fff' }]}>
            {step === 4 ? 'Start Tracking' : 'Continue'}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.xxl, paddingBottom: spacing.xl },
  progressRow: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm, marginBottom: spacing.xl },
  progressDot: { height: 8, borderRadius: 4 },
  stepContent: { gap: spacing.md },
  stepTitle: { fontSize: typography.sizes.h2, fontWeight: typography.weights.bold },
  stepSubtitle: { fontSize: typography.sizes.body, marginBottom: spacing.sm },
  inputGroup: { gap: spacing.xs },
  label: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium },
  input: {
    height: 56, borderRadius: radius.pill, borderWidth: 1,
    paddingHorizontal: spacing.md, fontSize: typography.sizes.body,
  },
  heightRow: { flexDirection: 'row', gap: spacing.md },
  unitLabel: { fontSize: typography.sizes.xs, marginTop: 4, textAlign: 'center' },
  errorText: { fontSize: typography.sizes.xs },
  pillTabs: {
    flexDirection: 'row', borderRadius: radius.pill, borderWidth: 1,
    overflow: 'hidden',
  },
  pillTab: {
    flex: 1, paddingVertical: 16, alignItems: 'center', justifyContent: 'center',
  },
  pillTabText: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium },
  optionCard: {
    padding: spacing.md, borderRadius: radius.md, borderWidth: 1,
  },
  optionTitle: { fontSize: typography.sizes.bodyLg, fontWeight: typography.weights.semibold },
  optionDesc: { fontSize: typography.sizes.sm, marginTop: 2 },
  summaryCard: { borderRadius: radius.md, borderWidth: 1, overflow: 'hidden' },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', padding: spacing.md },
  summaryLabel: { fontSize: typography.sizes.body },
  summaryValue: { fontSize: typography.sizes.body, fontWeight: typography.weights.semibold },
  footer: {
    flexDirection: 'row', gap: spacing.sm, padding: spacing.md,
    paddingBottom: spacing.lg, borderTopWidth: 1,
  },
  secondaryBtn: {
    flex: 1, height: 56, borderRadius: radius.pill, borderWidth: 1,
    justifyContent: 'center', alignItems: 'center',
  },
  secondaryBtnText: { fontSize: typography.sizes.body, fontWeight: typography.weights.medium },
  primaryBtn: {
    height: 56, borderRadius: radius.pill,
    justifyContent: 'center', alignItems: 'center',
  },
  primaryBtnText: { fontSize: typography.sizes.body, fontWeight: typography.weights.semibold },
});
