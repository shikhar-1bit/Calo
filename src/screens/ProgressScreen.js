import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, TextInput, Platform, LayoutAnimation
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Polyline, Circle as SvgCircle, Line, Text as SvgText, Rect, Path, G } from 'react-native-svg';
import DateTimePicker from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Modal } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { spacing, radius, typography } from '../lib/theme';

export default function ProgressScreen() {
  const { theme } = useTheme();
  const { user, profile, saveProfile } = useAuth();
  const c = theme.colors;
  const insets = useSafeAreaInsets();

  const [streak, setStreak] = useState({ current: 0, longest: 0 });

  const [weightLogs, setWeightLogs] = useState([]);
  const [showWeightModal, setShowWeightModal] = useState(false);
  
  const todayStr = () => new Date().toISOString().split('T')[0];
  const formatDisplayDate = (dStr) => {
    const parts = dStr.split('-');
    if (parts.length !== 3) return dStr;
    return `${parts[1]} / ${parts[2]} / ${parts[0]}`;
  };

  const [weightInput, setWeightInput] = useState('');
  const [weightDate, setWeightDate] = useState(todayStr());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      const dStr = selectedDate.toISOString().split('T')[0];
      setWeightDate(dStr);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      calculateStreak();
    }, [])
  );

  const [weeklyData, setWeeklyData] = useState([]);

  const calculateStreak = async () => {
    try {
      const fl = JSON.parse(await AsyncStorage.getItem(`calo_food_log_${user.id}`) || '[]');
      const wl = JSON.parse(await AsyncStorage.getItem(`calo_weight_log_${user.id}`) || '[]');
      const fdStr = await AsyncStorage.getItem(`calo_foods_${user.id}`);
      const customFd = fdStr ? JSON.parse(fdStr).filter(f => f.is_custom) : [];
      const fd = [...customFd, ...require('../data/foods').PRELOADED_FOODS];
      
      setWeightLogs(wl);

      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dStr = d.toISOString().split('T')[0];
        
        const dayLogs = fl.filter(e => e.date === dStr);
        let cal = 0, p = 0, c = 0, f = 0;
        dayLogs.forEach(entry => {
           const food = entry.customFoodData || fd.find(x => x.id === entry.foodId);
           if(food) {
             const mult = entry.qty / 100;
             cal += food.calories * mult;
             p += food.protein * mult;
             c += food.carbs * mult;
             f += food.fat * mult;
           }
        });
        
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        days.push({
          dateStr: dStr,
          dayName: dayNames[d.getDay()],
          calories: Math.round(cal),
          protein: Math.round(p),
          carbs: Math.round(c),
          fat: Math.round(f),
        });
      }
      setWeeklyData(days);

      if (fl.length === 0) return;
      
      // streak tracking is a stub for now, will do properly later
      setStreak({ current: 1, longest: 1 });
    } catch (e) {}
  };

  const saveWeight = async () => {
    if (!weightInput || isNaN(parseFloat(weightInput))) return;
    try {
      const newLogs = [...weightLogs.filter(w => w.date !== weightDate), { date: weightDate, weight: parseFloat(weightInput) }];
      newLogs.sort((a, b) => new Date(a.date) - new Date(b.date));
      await AsyncStorage.setItem(`calo_weight_log_${user.id}`, JSON.stringify(newLogs));
      if (profile && saveProfile) {
        await saveProfile({ ...profile, weight: parseFloat(weightInput) });
      }
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setWeightLogs(newLogs);
      setShowWeightModal(false);
      setWeightInput('');
    } catch (e) {}
  };

  const renderWeightChart = () => {
    if (weightLogs.length === 0) {
      return (
        <View style={[styles.chartPlaceholder, { backgroundColor: c.card }]}>
          <Text style={{ color: c.textMuted, textAlign: 'center', maxWidth: '80%' }}>
            No weight logged yet. Tap 'Log Weight' to start.
          </Text>
        </View>
      );
    }
    
    const recent = weightLogs.slice(-7);
    const minW = Math.max(0, Math.min(...recent.map(w => w.weight)) - 2);
    const maxW = Math.max(...recent.map(w => w.weight)) + 2;
    
    const chartHeight = 160;
    const chartWidth = 300;
    const padding = 20;
    
    const points = recent.map((w, i) => {
      const x = padding + (i * ((chartWidth - padding * 2) / Math.max(1, recent.length - 1)));
      const y = chartHeight - padding - ((w.weight - minW) / (maxW - minW) * (chartHeight - padding * 2));
      return { x, y, val: w.weight, date: w.date };
    });

    const pathStr = points.map((p, i) => `${i===0?'M':'L'}${p.x},${p.y}`).join(' ');

    return (
      <View style={{ height: 200, width: '100%', alignItems: 'center', justifyContent: 'center' }}>
        <Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
          <Path d={pathStr} fill="none" stroke={c.accent} strokeWidth={3} strokeLinejoin="round" />
          {points.map((p, i) => (
             <SvgCircle key={i} cx={p.x} cy={p.y} r={4} fill={c.accent} />
          ))}
          {points.map((p, i) => {
             const parts = p.date.split('-');
             return <SvgText key={'t'+i} x={p.x} y={chartHeight - 2} fill={c.textMuted} fontSize={10} textAnchor="middle">{`${parts[1]}/${parts[2]}`}</SvgText>
          })}
        </Svg>
      </View>
    );
  };

  const renderCaloriesChart = () => {
    if (weeklyData.length === 0) return null;
    const chartHeight = 200;
    const chartWidth = 320;
    const paddingBottom = 40;
    const paddingTop = 20;
    const maxCal = Math.max(2500, ...weeklyData.map(d => d.calories)) + 200;
    const goal = 2000;
    
    const usableHeight = chartHeight - paddingBottom - paddingTop;
    const barWidth = 14;
    const spacing = (chartWidth - 40) / 7;

    const avg = Math.round(weeklyData.reduce((a,b)=>a+b.calories, 0)/7);

    return (
      <View style={{ alignItems: 'center', width: '100%' }}>
        <Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
          {[0, 0.25, 0.5, 0.75, 1].map(r => {
             const y = paddingTop + usableHeight * r;
             const val = Math.round(maxCal * (1 - r));
             return (
               <G key={r}>
                 <Line x1={40} y1={y} x2={chartWidth} y2={y} stroke={c.border} strokeWidth={1} />
                 <SvgText x={35} y={y + 4} fill={c.textMuted} fontSize={10} textAnchor="end">{val}</SvgText>
               </G>
             );
          })}
          
          <Line 
            x1={40} y1={paddingTop + usableHeight * (1 - goal/maxCal)} 
            x2={chartWidth} y2={paddingTop + usableHeight * (1 - goal/maxCal)} 
            stroke={c.accent} strokeWidth={2} strokeDasharray="5,5" 
          />

          {weeklyData.map((d, i) => {
             const h = (d.calories / maxCal) * usableHeight;
             const x = 50 + i * spacing;
             const y = paddingTop + usableHeight - h;
             return (
               <G key={i}>
                 <Rect x={x - barWidth/2} y={y} width={barWidth} height={h} fill={c.accent} rx={3} />
                 <SvgText x={x} y={chartHeight - 20} fill={c.textMuted} fontSize={10} textAnchor="middle">{d.dayName}</SvgText>
               </G>
             );
          })}
        </Svg>
        <Text style={{ color: c.textSecondary, fontSize: typography.sizes.sm, marginTop: 8 }}>7-day average: {avg} kcal</Text>
      </View>
    );
  };

  const renderMacrosChart = () => {
    if (weeklyData.length === 0) return null;
    const chartHeight = 200;
    const chartWidth = 320;
    const paddingBottom = 30;
    const paddingTop = 20;
    const maxMacro = Math.max(100, ...weeklyData.flatMap(d => [d.protein, d.carbs, d.fat])) + 20;
    
    const usableHeight = chartHeight - paddingBottom - paddingTop;
    const barWidth = 6;
    const groupSpacing = (chartWidth - 40) / 7;

    return (
      <View style={{ alignItems: 'center', width: '100%' }}>
        <Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
          {[0, 0.25, 0.5, 0.75, 1].map(r => {
             const y = paddingTop + usableHeight * r;
             const val = Math.round(maxMacro * (1 - r));
             return (
               <G key={r}>
                 <Line x1={40} y1={y} x2={chartWidth} y2={y} stroke={c.border} strokeWidth={1} />
                 <SvgText x={35} y={y + 4} fill={c.textMuted} fontSize={10} textAnchor="end">{val}</SvgText>
               </G>
             );
          })}

          {weeklyData.map((d, i) => {
             const xCenter = 50 + i * groupSpacing;
             const hp = (d.protein / maxMacro) * usableHeight;
             const hc = (d.carbs / maxMacro) * usableHeight;
             const hf = (d.fat / maxMacro) * usableHeight;

             return (
               <G key={i}>
                 <Rect x={xCenter - barWidth * 1.5} y={paddingTop + usableHeight - hp} width={barWidth} height={hp} fill={c.protein} rx={2} />
                 <Rect x={xCenter - barWidth/2} y={paddingTop + usableHeight - hc} width={barWidth} height={hc} fill={c.carbs} rx={2} />
                 <Rect x={xCenter + barWidth/2} y={paddingTop + usableHeight - hf} width={barWidth} height={hf} fill={c.fat} rx={2} />
                 <SvgText x={xCenter} y={chartHeight - 10} fill={c.textMuted} fontSize={10} textAnchor="middle">{d.dayName}</SvgText>
               </G>
             );
          })}
        </Svg>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: c.bg, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.screenTitle, { color: c.textPrimary }]}>Progress</Text>

             <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={styles.streakRow}>
            <View style={[styles.streakIcon, { backgroundColor: c.accent + '20' }]}>
              <Text style={{ fontSize: 24 }}>🔥</Text>
            </View>
            <View style={styles.streakInfo}>
            <Text style={[styles.streakCurrent, { color: c.textPrimary }]}>{streak.current} day streak</Text>
            <Text style={[styles.streakLongest, { color: c.textSecondary }]}>Longest: {streak.longest} days</Text>
          </View>
        </View>
      </View>

           <View style={[styles.chartCard, { backgroundColor: c.card, borderColor: c.border }]}>
        <View style={styles.chartHeader}>
          <Text style={[styles.chartTitle, { color: c.textPrimary }]}>Weekly Calories</Text>
        </View>
        {renderCaloriesChart()}
      </View>

      <View style={[styles.chartCard, { backgroundColor: c.card, borderColor: c.border }]}>
        <View style={styles.chartHeader}>
          <Text style={[styles.chartTitle, { color: c.textPrimary }]}>Weekly Macros</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
             <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ width: 8, height: 8, backgroundColor: c.protein, marginRight: 4 }} /><Text style={{ fontSize: 10, color: c.textSecondary }}>Protein</Text></View>
             <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ width: 8, height: 8, backgroundColor: c.carbs, marginRight: 4 }} /><Text style={{ fontSize: 10, color: c.textSecondary }}>Carbs</Text></View>
             <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ width: 8, height: 8, backgroundColor: c.fat, marginRight: 4 }} /><Text style={{ fontSize: 10, color: c.textSecondary }}>Fat</Text></View>
          </View>
        </View>
        {renderMacrosChart()}
      </View>

      <View style={[styles.chartCard, { backgroundColor: c.card, borderColor: c.border }]}>
        <View style={styles.chartHeader}>
          <Text style={[styles.chartTitle, { color: c.textPrimary }]}>Weight</Text>
          <TouchableOpacity 
            style={[styles.chartBtn, { borderColor: c.border }]}
            onPress={() => {
              setWeightDate(todayStr());
              setWeightInput('');
              setShowWeightModal(true);
            }}
          >
            <Text style={[styles.chartBtnText, { color: c.textPrimary }]}>Log Weight</Text>
          </TouchableOpacity>
        </View>
        {renderWeightChart()}
      </View>

      <View style={{ height: 100 }} />
      </ScrollView>

           <Modal 
        visible={showWeightModal} 
        onRequestClose={() => setShowWeightModal(false)}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top, paddingBottom: insets.bottom, paddingHorizontal: spacing.lg }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg, paddingTop: spacing.md }}>
            <Text style={{ color: c.textPrimary, fontSize: typography.sizes.h2, fontWeight: typography.weights.bold }}>Log Weight</Text>
            <TouchableOpacity onPress={() => setShowWeightModal(false)} style={{ padding: spacing.xs }}>
              <Text style={{ color: c.textSecondary, fontWeight: typography.weights.bold, fontSize: typography.sizes.md }}>Close</Text>
            </TouchableOpacity>
          </View>
            
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: c.textSecondary }]}>Date</Text>
              <TouchableOpacity 
                style={[styles.input, { backgroundColor: c.inputBg, borderColor: c.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={{ color: c.textPrimary, fontSize: typography.sizes.body }}>{formatDisplayDate(weightDate)}</Text>
                <Text style={{ fontSize: 18 }}>📅</Text>
              </TouchableOpacity>
            </View>

            {showDatePicker && (
              <DateTimePicker
                value={new Date(weightDate)}
                mode="date"
                display="default"
                onChange={handleDateChange}
              />
            )}

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: c.textSecondary }]}>Weight (kg)</Text>
              <View style={[styles.input, { backgroundColor: c.inputBg, borderColor: c.border, flexDirection: 'row', alignItems: 'center' }]}>
                <TextInput
                  style={{ flex: 1, color: c.textPrimary, fontSize: typography.sizes.body }}
                  keyboardType="decimal-pad"
                  placeholder="70.0"
                  placeholderTextColor={c.textMuted}
                  value={weightInput}
                  onChangeText={setWeightInput}
                  autoFocus
                />
              </View>
            </View>

            <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: c.accent }]} onPress={saveWeight}>
              <Text style={[styles.primaryBtnText, { color: theme.dark ? '#000' : '#fff' }]}>Save</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowWeightModal(false)}>
              <Text style={[styles.cancelBtnText, { color: c.textPrimary }]}>Cancel</Text>
            </TouchableOpacity>

                  </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.md },
  screenTitle: { fontSize: typography.sizes.h3, fontWeight: typography.weights.bold, marginBottom: spacing.md },
  card: { borderRadius: radius.md, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  streakIcon: { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center' },
  streakCurrent: { fontSize: typography.sizes.bodyLg, fontWeight: typography.weights.bold },
  streakLongest: { fontSize: typography.sizes.sm, marginTop: 4 },
  chartCard: { borderRadius: radius.md, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md },
  chartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  chartTitle: { fontSize: typography.sizes.body, fontWeight: typography.weights.semibold },
  chartBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1 },
  chartBtnText: { fontSize: typography.sizes.xs, fontWeight: typography.weights.medium },
  chartPlaceholder: { height: 200, borderRadius: radius.sm, justifyContent: 'center', alignItems: 'center' },

  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject },
  bottomSheet: { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, maxHeight: '90%' },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(150,150,150,0.3)', alignSelf: 'center' },
  sheetTitle: { fontSize: typography.sizes.h3, fontWeight: typography.weights.bold, marginBottom: spacing.lg },
  
  inputGroup: { marginBottom: spacing.lg },
  label: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium, marginBottom: spacing.sm },
  input: { height: 50, borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: spacing.md },
  
  primaryBtn: { height: 50, borderRadius: radius.pill, justifyContent: 'center', alignItems: 'center', marginTop: spacing.md },
  primaryBtnText: { fontSize: typography.sizes.body, fontWeight: typography.weights.bold },
  cancelBtn: { height: 50, justifyContent: 'center', alignItems: 'center', marginTop: spacing.sm },
  cancelBtnText: { fontSize: typography.sizes.body, fontWeight: typography.weights.medium },
});
