import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ActivityIndicator, Image, ScrollView, Alert, Platform, TextInput } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LocalBottomSheetModal } from '../components/Modals';
import Svg, { Path, Circle } from 'react-native-svg';
import { X, Zap, ImagePlus, RefreshCw, Pencil, Check } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useCustomAlert } from '../contexts/AlertContext';
import { spacing, radius, typography } from '../lib/theme';
import { supabase } from '../lib/supabase';

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

function round(v, d = 1) {
  const m = Math.pow(10, d);
  return Math.round(v * m) / m;
}

export default function AIScannerScreen({ route, navigation }) {
  const { mode = 'food' } = route.params || {}; // 'food' or 'label'
  const { theme } = useTheme();
  const { user } = useAuth();
  const { showAlert } = useCustomAlert();
  const c = theme.colors;
  const insets = useSafeAreaInsets();

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [photoUri, setPhotoUri] = useState(null);
  const [result, setResult] = useState(null);
  const [showResultModal, setShowResultModal] = useState(false);

  const [logMeal, setLogMeal] = useState('breakfast');
  const [saveToLibrary, setSaveToLibrary] = useState(false);
  const [logQty, setLogQty] = useState('1');
  const [flashOn, setFlashOn] = useState(false);
  const [facing, setFacing] = useState('back');

  useEffect(() => {
    if (!permission?.granted && permission?.canAskAgain) {
      requestPermission();
    }
  }, [permission]);

  const analyzeImage = async (base64Image) => {
    setAnalyzing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const { data, error } = await supabase.functions.invoke('scan-food', {
        body: { mode, base64Image }
      });

      if (error) throw new Error(error.message || 'API Error');
      if (data?.error) throw new Error(data.error);

      setResult(data);
      setShowResultModal(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      console.error(e);
      showAlert("Analysis Failed", "Could not analyze the image. Please try again.");
      setPhotoUri(null);
    } finally {
      setAnalyzing(false);
    }
  };


  const handleCapture = async () => {
    if (!cameraRef.current) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.5, mute: true });
      setPhotoUri(photo.uri);
      await analyzeImage(photo.base64);
    } catch (e) {
      console.error(e);
      showAlert("Camera Error", "Failed to take photo.");
    }
  };

  const handleGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showAlert("Permission needed", "We need access to your gallery to upload photos.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      setPhotoUri(asset.uri);
      await analyzeImage(asset.base64);
    }
  };

  const handleLogFood = async () => {
    if (!result || !user) return;

    const today = new Date().toISOString().split('T')[0];
    const newFood = {
      id: genId(),
      name: result.name,
      calories: result.calories,
      protein: result.protein,
      carbs: result.carbs,
      fat: result.fat,
      default_serving_label: result.unit || 'serving',
      default_serving_multiplier: 1,
      base_amount: 1,
      brand: mode === 'label' ? 'Scanned Label' : 'AI Estimated'
    };

    try {
      const logStr = await AsyncStorage.getItem(`calo_food_log_${user.id}`);
      const log = logStr ? JSON.parse(logStr) : [];
      log.push({
        id: genId(),
        foodId: newFood.id,
        meal: logMeal,
        qty: parseFloat(logQty) || 1,
        unit: newFood.default_serving_label,
        customFoodData: newFood,
        date: today,
        time: new Date().toISOString(),
      });
      await AsyncStorage.setItem(`calo_food_log_${user.id}`, JSON.stringify(log));

      if (saveToLibrary) {
        const foodsStr = await AsyncStorage.getItem(`calo_foods_${user.id}`);
        let foods = foodsStr ? JSON.parse(foodsStr) : [];
        foods = foods.filter(f => f.is_custom);
        foods.push(newFood);
        await AsyncStorage.setItem(`calo_foods_${user.id}`, JSON.stringify(foods));
      }

      setShowResultModal(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.navigate('Main', { screen: 'HomeTab' });
    } catch (e) {
      console.error(e);
      showAlert("Error", "Failed to log food.");
    }
  };

  if (!permission) {
    return <View style={[styles.container, { backgroundColor: c.bg }]}><ActivityIndicator color={c.accent} /></View>;
  }

  if (!permission.granted) {
    return (
      <View style={[styles.container, { backgroundColor: c.bg, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: c.textPrimary, marginBottom: 20 }}>No access to camera</Text>
        <TouchableOpacity onPress={requestPermission} style={[styles.primaryBtn, { backgroundColor: c.textPrimary, paddingHorizontal: 20 }]}>
          <Text style={{ color: c.bg, fontWeight: typography.weights.semibold }}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {!photoUri ? (
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFillObject}
          facing={facing}
          enableTorch={flashOn}
        />
      ) : (
        <Image source={{ uri: photoUri }} style={StyleSheet.absoluteFillObject} />
      )}

      <View style={[styles.headerOverlay, { paddingTop: (insets.top || spacing.lg) + 6 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <X color="#fff" size={24} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.titleText}>{mode === 'label' ? 'Scan Label' : 'Scan Food'}</Text>
        <TouchableOpacity onPress={() => setFlashOn(!flashOn)} style={styles.iconBtn}>
          <Zap color={flashOn ? "#fff" : "transparent"} fill={flashOn ? "#fff" : "none"} size={24} stroke="#fff" strokeWidth={2} />
        </TouchableOpacity>
      </View>

      {mode === 'label' && !photoUri && (
        <View style={styles.reticleContainer} pointerEvents="none">
          <View style={styles.reticleBox}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>
          <Text style={styles.reticleText}>Align label within frame</Text>
        </View>
      )}

      {analyzing && (
        <View style={styles.analyzingOverlay}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.analyzingText}>Analyzing with AI...</Text>
        </View>
      )}

      {!analyzing && !showResultModal && (
        <View style={[styles.controlsContainer, { paddingBottom: insets.bottom || spacing.xl }]}>
          <TouchableOpacity onPress={handleGallery} style={styles.galleryBtn}>
            <ImagePlus color="#fff" size={28} strokeWidth={2} />
          </TouchableOpacity>

          <TouchableOpacity onPress={handleCapture} style={styles.captureBtnOuter}>
            <View style={styles.captureBtnInner} />
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setFacing(f => f === 'back' ? 'front' : 'back')} style={styles.galleryBtn}>
            <RefreshCw color="#fff" size={28} strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      )}

      <LocalBottomSheetModal
        isVisible={showResultModal}
        onClose={() => { setShowResultModal(false); setPhotoUri(null); }}
        onModalHide={() => setPhotoUri(null)}
      >
        <View style={[styles.sheet, { backgroundColor: c.card, paddingBottom: (insets.bottom || 0) + 16 }]}>
          <View style={styles.sheetHandleWrap}>
            <View style={styles.sheetHandle} />
          </View>

          {result && (
            <ScrollView contentContainerStyle={styles.sheetContent} showsVerticalScrollIndicator={false}>
              <Text style={[styles.foodName, { color: c.textPrimary }]}>{result.name}</Text>
              <Text style={[styles.servingText, { color: c.textSecondary }]}>Estimated Serving: {result.serving_size}</Text>

              {(() => {
                const qtyNum = parseFloat(logQty) || 0;
                return (
                  <View style={[styles.macroBox, { borderColor: c.border }]}>
                    <View style={{ alignItems: 'center' }}>
                      <Text style={[styles.macroVal, { color: c.textPrimary, fontSize: typography.sizes.h3 }]}>{Math.round(result.calories * qtyNum)}</Text>
                      <Text style={[styles.macroLab, { color: c.textSecondary }]}>kcal</Text>
                    </View>
                    <View style={{ alignItems: 'center' }}>
                      <Text style={[styles.macroVal, { color: c.textPrimary, fontSize: typography.sizes.bodyLg }]}>{round(result.protein * qtyNum)}g</Text>
                      <Text style={[styles.macroLab, { color: c.textSecondary }]}>Protein</Text>
                    </View>
                    <View style={{ alignItems: 'center' }}>
                      <Text style={[styles.macroVal, { color: c.textPrimary, fontSize: typography.sizes.bodyLg }]}>{round(result.carbs * qtyNum)}g</Text>
                      <Text style={[styles.macroLab, { color: c.textSecondary }]}>Carbs</Text>
                    </View>
                    <View style={{ alignItems: 'center' }}>
                      <Text style={[styles.macroVal, { color: c.textPrimary, fontSize: typography.sizes.bodyLg }]}>{round(result.fat * qtyNum)}g</Text>
                      <Text style={[styles.macroLab, { color: c.textSecondary }]}>Fat</Text>
                    </View>
                  </View>
                );
              })()}

              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg, backgroundColor: c.inputBg, borderRadius: radius.md, padding: spacing.sm, borderWidth: 1, borderColor: c.border }}>
                <Text style={{ color: c.textPrimary, fontSize: typography.sizes.body, flex: 1, paddingLeft: spacing.sm, fontWeight: typography.weights.medium }}>Quantity ({result.unit || 'servings'})</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: c.textMuted, paddingBottom: 2 }}>
                  <TextInput
                    style={{ color: c.textPrimary, fontSize: typography.sizes.bodyLg, fontWeight: '600', minWidth: 40, textAlign: 'right', paddingRight: spacing.xs }}
                    keyboardType="numeric"
                    value={logQty}
                    onChangeText={setLogQty}
                    maxLength={5}
                  />
                  <Pencil color={c.textMuted} size={14} strokeWidth={2} style={{ marginLeft: 4 }} />
                </View>
              </View>

              <Text style={[styles.label, { color: c.textSecondary, marginTop: spacing.sm }]}>Log to Meal</Text>
              <View style={styles.mealRow}>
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

              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setSaveToLibrary(!saveToLibrary)}
                activeOpacity={0.7}
              >
                <View style={[styles.checkbox, { borderColor: saveToLibrary ? c.accent : c.border, backgroundColor: saveToLibrary ? c.accent : 'transparent' }]}>
                  {saveToLibrary && (
                    <Check color={theme.dark ? '#000' : '#fff'} size={14} strokeWidth={3} />
                  )}
                </View>
                <Text style={{ color: c.textPrimary, fontSize: typography.sizes.body }}>Save to My Foods Library</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: theme.dark ? '#fff' : '#000', marginTop: spacing.xl }]} onPress={handleLogFood}>
                <Text style={[styles.primaryBtnText, { color: theme.dark ? '#000' : '#fff' }]}>Log Food</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.cancelBtn} onPress={() => { setShowResultModal(false); setPhotoUri(null); }}>
                <Text style={{ color: c.textSecondary, fontWeight: typography.weights.medium }}>Discard</Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </LocalBottomSheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  headerOverlay: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.md, paddingBottom: spacing.sm, backgroundColor: 'transparent', zIndex: 10 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  titleText: { color: '#fff', fontSize: typography.sizes.bodyLg, fontWeight: typography.weights.semibold },
  reticleContainer: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  reticleBox: { width: 300, height: 400, overflow: 'hidden' },
  corner: { position: 'absolute', width: 40, height: 40, borderColor: '#34C759', borderWidth: 0 },
  topLeft: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 16 },
  topRight: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 16 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 16 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 16 },
  reticleText: { color: 'rgba(255,255,255,0.9)', marginTop: spacing.xl, fontSize: typography.sizes.body, fontWeight: typography.weights.medium },
  analyzingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center', zIndex: 20 },
  analyzingText: { color: '#fff', marginTop: spacing.md, fontSize: typography.sizes.body, fontWeight: typography.weights.medium },
  controlsContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.xl, paddingTop: spacing.md, backgroundColor: 'rgba(0,0,0,0.4)', zIndex: 10 },
  galleryBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  captureBtnOuter: { width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: '#fff', justifyContent: 'center', alignItems: 'center' },
  captureBtnInner: { width: 66, height: 66, borderRadius: 33, backgroundColor: '#fff' },

  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '90%' },
  sheetHandleWrap: { paddingVertical: spacing.md, alignItems: 'center' },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#ccc' },
  sheetContent: { paddingHorizontal: spacing.xl, paddingBottom: spacing.lg },
  foodName: { fontSize: typography.sizes.h2, fontWeight: typography.weights.bold, marginBottom: 2 },
  servingText: { fontSize: typography.sizes.body, marginBottom: spacing.lg },
  macroBox: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', borderWidth: 1, borderRadius: radius.lg, paddingVertical: spacing.md, marginBottom: spacing.md },
  macroVal: { fontWeight: typography.weights.bold, marginBottom: 2 },
  macroLab: { fontSize: typography.sizes.xs, textTransform: 'uppercase' },

  label: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium, marginBottom: spacing.sm },
  mealRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xl },
  pillBtn: { paddingHorizontal: spacing.md, paddingVertical: 10, borderRadius: radius.pill, borderWidth: 1 },
  pillBtnText: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium },

  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  checkbox: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, marginRight: spacing.md, justifyContent: 'center', alignItems: 'center' },

  primaryBtn: { height: 50, borderRadius: radius.pill, justifyContent: 'center', alignItems: 'center' },
  primaryBtnText: { fontSize: typography.sizes.body, fontWeight: typography.weights.semibold },
  cancelBtn: { padding: spacing.md, alignItems: 'center', marginTop: spacing.xs },
});
