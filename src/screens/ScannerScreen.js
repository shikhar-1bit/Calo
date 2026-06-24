import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ActivityIndicator, ScrollView, Alert, Animated, TextInput, Easing } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LocalBottomSheetModal } from '../components/Modals';
import Svg, { Path, Defs, LinearGradient, Stop, Rect, RadialGradient, Mask } from 'react-native-svg';
import { X, Zap, ImagePlus, RefreshCw, Pencil, Check } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useCustomAlert } from '../contexts/AlertContext';
import { spacing, radius, typography } from '../lib/theme';

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

function round(v, d = 1) {
  const m = Math.pow(10, d);
  return Math.round(v * m) / m;
}

export default function ScannerScreen({ navigation }) {
  const { theme } = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { showAlert } = useCustomAlert();

  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [product, setProduct] = useState(null);
  const [showResultModal, setShowResultModal] = useState(false);

  const [logMeal, setLogMeal] = useState('breakfast');
  const [saveToLibrary, setSaveToLibrary] = useState(false);
  const [logQty, setLogQty] = useState('100');
  const [flashOn, setFlashOn] = useState(false);
  const [facing, setFacing] = useState('back');

  useEffect(() => {
    if (!permission?.granted && permission?.canAskAgain) {
      requestPermission();
    }
  }, [permission]);

  const scanProgress = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!loading && !showResultModal) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(scanProgress, {
            toValue: 100,
            duration: 1500,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          Animated.timing(scanProgress, {
            toValue: 200,
            duration: 1500,
            easing: Easing.linear,
            useNativeDriver: true,
          })
        ])
      ).start();
    } else {
      scanProgress.stopAnimation();
      scanProgress.setValue(0);
    }
  }, [loading, showResultModal]);

  const lineY = scanProgress.interpolate({
    inputRange: [0, 100, 200],
    outputRange: [3, 175, 3]
  });

  const tailDownY = scanProgress.interpolate({
    inputRange: [0, 23.26, 76.74, 100, 123.26, 176.74, 200],
    outputRange: [-17, 3, 95, 155, 95, 3, -17]
  });

  const tailDownScaleY = scanProgress.interpolate({
    inputRange: [0, 23.26, 76.74, 100, 123.26, 176.74, 200],
    outputRange: [0, 1, 1, 0, 1, 1, 0]
  });

  const tailUpY = scanProgress.interpolate({
    inputRange: [0, 23.26, 76.74, 100, 123.26, 176.74, 200],
    outputRange: [-17, 43, 135, 155, 135, 43, -17]
  });

  const tailUpScaleY = scanProgress.interpolate({
    inputRange: [0, 23.26, 76.74, 100, 123.26, 176.74, 200],
    outputRange: [0, 1, 1, 0, 1, 1, 0]
  });

  const tailDownOpacity = scanProgress.interpolate({
    inputRange: [0, 99.9, 100, 200],
    outputRange: [1, 1, 0, 0]
  });

  const tailUpOpacity = scanProgress.interpolate({
    inputRange: [0, 99.9, 100, 200],
    outputRange: [0, 0, 1, 1]
  });

  const handleBarCodeScanned = async ({ type, data }) => {
    setScanned(true);
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const response = await fetch(`https://world.openfoodfacts.org/api/v0/product/${data}.json`);
      const json = await response.json();

      if (json.status === 1 && json.product) {
        const p = json.product;
        const nutriments = p.nutriments || {};
        
        const name = p.product_name || 'Unknown Product';
        const brand = p.brands || 'Scanned Barcode';
        const calories = parseFloat(nutriments['energy-kcal_100g']) || 0;
        const protein = parseFloat(nutriments.proteins_100g) || 0;
        const carbs = parseFloat(nutriments.carbohydrates_100g) || 0;
        const fat = parseFloat(nutriments.fat_100g) || 0;
        const servingText = p.serving_size || '100g';
        const defaultQty = p.product_quantity ? p.product_quantity.toString() : '100';

        setProduct({
          name,
          brand,
          calories,
          protein,
          carbs,
          fat,
          serving_size: servingText,
          unit: 'g'
        });
        setLogQty(defaultQty);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setShowResultModal(true);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        showAlert('Product Not Found', `Barcode: ${data}`, [
          { text: 'OK', onPress: () => setScanned(false) }
        ]);
      }
    } catch (e) {
      console.error(e);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showAlert('Error', 'Failed to lookup product.', [
        { text: 'OK', onPress: () => setScanned(false) }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleLogFood = async () => {
    if (!product) return;
    const today = new Date().toISOString().split('T')[0];

    const newFood = {
      id: 'scanned_' + genId(),
      name: product.name,
      calories: product.calories,
      protein: product.protein,
      carbs: product.carbs,
      fat: product.fat,
      default_serving_label: product.serving_size,
      default_serving_multiplier: 1,
      base_amount: 1,
      brand: product.brand,
      is_custom: true,
      created_at: new Date().toISOString()
    };

    try {
      const logStr = await AsyncStorage.getItem(`calo_food_log_${user.id}`);
      const log = logStr ? JSON.parse(logStr) : [];
      log.push({
        id: genId(),
        foodId: newFood.id,
        meal: logMeal,
        qty: parseFloat(logQty) || 100,
        unit: 'g',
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
    return <View style={styles.container}><Text style={{color: c.textPrimary}}>Requesting camera permission...</Text></View>;
  }
  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={{color: c.textPrimary}}>No access to camera</Text>
        <TouchableOpacity onPress={requestPermission} style={{marginTop: 20, padding: 10, backgroundColor: c.accent, borderRadius: 8}}>
          <Text style={{color: theme.dark ? '#000' : '#fff'}}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing={facing}
        enableTorch={flashOn}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ["ean13", "ean8", "qr"],
        }}
      />
      
      <View style={[styles.headerOverlay, { paddingTop: (insets.top || spacing.lg) + 6 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <X color="#fff" size={24} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.titleText}>Scan Barcode</Text>
        <TouchableOpacity onPress={() => setFlashOn(!flashOn)} style={styles.iconBtn}>
          <Zap color={flashOn ? "#fff" : "transparent"} fill={flashOn ? "#fff" : "none"} size={24} stroke="#fff" strokeWidth={2} />
        </TouchableOpacity>
      </View>

      {!loading && !showResultModal && (
        <View style={styles.reticleContainer} pointerEvents="none">
          <View style={styles.reticleBox}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />

            <Animated.View style={[styles.scanTail, { transform: [{ translateY: tailDownY }, { scaleY: tailDownScaleY }], opacity: tailDownOpacity }]}>
              <Svg height="40" width="264">
                <Defs>
                  <LinearGradient id="gradDownVert" x1="0" y1="1" x2="0" y2="0">
                    <Stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
                    <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
                  </LinearGradient>
                  <LinearGradient id="fadeMask" x1="0" y1="0" x2="1" y2="0">
                    <Stop offset="0" stopColor="#ffffff" stopOpacity="0" />
                    <Stop offset="0.1" stopColor="#ffffff" stopOpacity="1" />
                    <Stop offset="0.9" stopColor="#ffffff" stopOpacity="1" />
                    <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
                  </LinearGradient>
                  <Mask id="tailMask">
                    <Rect x="0" y="0" width="264" height="40" fill="url(#fadeMask)" />
                  </Mask>
                </Defs>
                <Rect x="0" y="0" width="264" height="40" fill="url(#gradDownVert)" mask="url(#tailMask)" />
              </Svg>
            </Animated.View>

            <Animated.View style={[styles.scanTail, { transform: [{ translateY: tailUpY }, { scaleY: tailUpScaleY }], opacity: tailUpOpacity }]}>
              <Svg height="40" width="264">
                <Defs>
                  <LinearGradient id="gradUpVert" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
                    <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
                  </LinearGradient>
                  <LinearGradient id="fadeMask" x1="0" y1="0" x2="1" y2="0">
                    <Stop offset="0" stopColor="#ffffff" stopOpacity="0" />
                    <Stop offset="0.1" stopColor="#ffffff" stopOpacity="1" />
                    <Stop offset="0.9" stopColor="#ffffff" stopOpacity="1" />
                    <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
                  </LinearGradient>
                  <Mask id="tailMaskUp">
                    <Rect x="0" y="0" width="264" height="40" fill="url(#fadeMask)" />
                  </Mask>
                </Defs>
                <Rect x="0" y="0" width="264" height="40" fill="url(#gradUpVert)" mask="url(#tailMaskUp)" />
              </Svg>
            </Animated.View>

            <Animated.View style={[styles.scanLineWrap, { transform: [{ translateY: lineY }] }]}>
              <Svg height="2" width="264">
                <Defs>
                  <LinearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                    <Stop offset="0" stopColor="#ffffff" stopOpacity="0" />
                    <Stop offset="0.1" stopColor="#ffffff" stopOpacity="1" />
                    <Stop offset="0.9" stopColor="#ffffff" stopOpacity="1" />
                    <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
                  </LinearGradient>
                </Defs>
                <Rect x="0" y="0" width="264" height="2" fill="url(#lineGrad)" />
              </Svg>
            </Animated.View>
          </View>
          <Text style={styles.reticleText}>Align barcode within frame</Text>
        </View>
      )}

      {loading && (
        <View style={styles.analyzingOverlay}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.analyzingText}>Looking up product...</Text>
        </View>
      )}

      {!loading && !showResultModal && (
        <View style={[styles.controlsContainer, { paddingBottom: insets.bottom || spacing.xl }]}>
          <TouchableOpacity style={styles.galleryBtn}>
            <ImagePlus color="#fff" size={28} strokeWidth={2} />
          </TouchableOpacity>
          
          <View style={styles.captureBtnPlaceholder} />
          
          <TouchableOpacity onPress={() => setFacing(f => f === 'back' ? 'front' : 'back')} style={styles.galleryBtn}>
            <RefreshCw color="#fff" size={28} strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      )}

      <LocalBottomSheetModal
        isVisible={showResultModal}
        onClose={() => { setShowResultModal(false); setScanned(false); }}
        onModalHide={() => setScanned(false)}
      >
        <View style={[styles.sheet, { backgroundColor: c.card, paddingBottom: (insets.bottom || 0) + 16 }]}>
          <View style={styles.sheetHandleWrap}>
            <View style={styles.sheetHandle} />
          </View>
          
          {product && (
            <ScrollView contentContainerStyle={styles.sheetContent} showsVerticalScrollIndicator={false}>
              <Text style={[styles.foodName, { color: c.textPrimary }]}>{product.name}</Text>
              <Text style={[styles.servingText, { color: c.textSecondary }]}>{product.brand} · Per 100g</Text>

              {(() => {
                const qtyNum = parseFloat(logQty) || 0;
                const multiplier = qtyNum / 100;
                return (
                  <View style={[styles.macroBox, { borderColor: c.border }]}>
                    <View style={{ alignItems: 'center' }}>
                      <Text style={[styles.macroVal, { color: c.textPrimary, fontSize: typography.sizes.h3 }]}>{Math.round(product.calories * multiplier)}</Text>
                      <Text style={[styles.macroLab, { color: c.textSecondary }]}>kcal</Text>
                    </View>
                    <View style={{ alignItems: 'center' }}>
                      <Text style={[styles.macroVal, { color: c.textPrimary, fontSize: typography.sizes.bodyLg }]}>{round(product.protein * multiplier)}g</Text>
                      <Text style={[styles.macroLab, { color: c.textSecondary }]}>Protein</Text>
                    </View>
                    <View style={{ alignItems: 'center' }}>
                      <Text style={[styles.macroVal, { color: c.textPrimary, fontSize: typography.sizes.bodyLg }]}>{round(product.carbs * multiplier)}g</Text>
                      <Text style={[styles.macroLab, { color: c.textSecondary }]}>Carbs</Text>
                    </View>
                    <View style={{ alignItems: 'center' }}>
                      <Text style={[styles.macroVal, { color: c.textPrimary, fontSize: typography.sizes.bodyLg }]}>{round(product.fat * multiplier)}g</Text>
                      <Text style={[styles.macroLab, { color: c.textSecondary }]}>Fat</Text>
                    </View>
                  </View>
                );
              })()}

              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg, backgroundColor: c.inputBg, borderRadius: radius.md, padding: spacing.sm, borderWidth: 1, borderColor: c.border }}>
                <Text style={{ color: c.textPrimary, fontSize: typography.sizes.body, flex: 1, paddingLeft: spacing.sm, fontWeight: typography.weights.medium }}>Amount (g/ml)</Text>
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
                <Text style={[styles.primaryBtnText, { color: theme.dark ? '#000' : '#fff' }]}>Log {parseFloat(logQty) || 0}g</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.cancelBtn} onPress={() => { setShowResultModal(false); setScanned(false); }}>
                <Text style={{ color: c.textSecondary, fontWeight: typography.weights.medium }}>Cancel</Text>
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
  reticleBox: { width: 280, height: 180, overflow: 'hidden' },
  corner: { position: 'absolute', width: 36, height: 36, borderColor: '#ffffff', borderWidth: 0 },
  topLeft: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 16 },
  topRight: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 16 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 16 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 16 },
  scanTail: { position: 'absolute', left: 8, width: 264, height: 40 },
  scanLineWrap: { position: 'absolute', left: 8, width: 264, height: 2 },
  reticleText: { color: 'rgba(255,255,255,0.9)', marginTop: spacing.xl, fontSize: typography.sizes.body, fontWeight: typography.weights.medium },
  analyzingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center', zIndex: 20 },
  analyzingText: { color: '#fff', marginTop: spacing.md, fontSize: typography.sizes.body, fontWeight: typography.weights.medium },
  
  controlsContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.xl, paddingTop: spacing.md, backgroundColor: 'rgba(0,0,0,0.4)', zIndex: 10 },
  galleryBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  captureBtnPlaceholder: { width: 80, height: 80 },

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
