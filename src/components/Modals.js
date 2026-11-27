import React, { useEffect, useRef, useState } from 'react';
import { Modal, View, Animated, TouchableWithoutFeedback, PanResponder, StyleSheet, Dimensions } from 'react-native';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export function CenterModal({ isVisible, onClose, onModalHide, children, style }) {
  const [show, setShow] = useState(isVisible);
  const opacity = useRef(new Animated.Value(isVisible ? 1 : 0)).current;

  useEffect(() => {
    if (isVisible) {
      setShow(true);
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => {
        setShow(false);
        if (onModalHide) onModalHide();
      });
    }
  }, [isVisible]);

  if (!show) return null;

  return (
    <Modal visible={true} transparent animationType="none" statusBarTranslucent={true} navigationBarTranslucent={true} onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.backdrop, { opacity }]}>
          <TouchableWithoutFeedback>
            <Animated.View style={[
              style,
              {
                opacity,
                transform: [{ scale: opacity.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) }]
              }
            ]}>
              {children}
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

export function BottomSheetModal({ isVisible, onClose, onModalHide, children, style }) {
  const [show, setShow] = useState(isVisible);
  const translateY = useRef(new Animated.Value(isVisible ? 0 : SCREEN_HEIGHT)).current;
  const opacity = useRef(new Animated.Value(isVisible ? 1 : 0)).current;

  useEffect(() => {
    if (isVisible) {
      setShow(true);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.spring(translateY, { toValue: 0, bounciness: 0, speed: 14, useNativeDriver: true }),
      ]).start();
    } else {
      if (show) closeAnimation();
    }
  }, [isVisible]);

  const closeAnimation = () => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true }),
    ]).start(() => {
      setShow(false);
      if (onModalHide) onModalHide();
    });
  };

  const handleSwipeClose = () => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true }),
    ]).start(() => {
      setShow(false);
      if (onModalHide) onModalHide();
      if (onClose) onClose();
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Dragging downwards
        return gestureState.dy > 7 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx);
      },
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        // Capture downwards drag immediately if it's a clear down swipe
        return gestureState.dy > 12 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.5;
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          translateY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 120 || gestureState.vy > 0.6) {
          handleSwipeClose();
        } else {
          Animated.spring(translateY, { toValue: 0, bounciness: 0, speed: 18, useNativeDriver: true }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateY, { toValue: 0, bounciness: 0, speed: 18, useNativeDriver: true }).start();
      },
    })
  ).current;

  if (!show) return null;

  return (
    <Modal visible={true} transparent animationType="none" statusBarTranslucent={true} navigationBarTranslucent={true} onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.backdrop, { opacity }]} />
      </TouchableWithoutFeedback>
      <Animated.View 
        style={[styles.bottomSheetWrapper, { transform: [{ translateY }] }]}
        pointerEvents="box-none"
      >
        <View {...panResponder.panHandlers} style={[styles.content, style]}>
          {children}
        </View>
      </Animated.View>
    </Modal>
  );
}

export function LocalBottomSheetModal({ isVisible, onClose, onModalHide, children, style }) {
  const [show, setShow] = useState(isVisible);
  const translateY = useRef(new Animated.Value(isVisible ? 0 : SCREEN_HEIGHT)).current;
  const opacity = useRef(new Animated.Value(isVisible ? 1 : 0)).current;

  useEffect(() => {
    if (isVisible) {
      setShow(true);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.spring(translateY, { toValue: 0, bounciness: 0, speed: 14, useNativeDriver: true }),
      ]).start();
    } else {
      if (show) closeAnimation();
    }
  }, [isVisible]);

  const closeAnimation = () => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true }),
    ]).start(() => {
      setShow(false);
      if (onModalHide) onModalHide();
    });
  };

  const handleSwipeClose = () => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true }),
    ]).start(() => {
      setShow(false);
      if (onModalHide) onModalHide();
      if (onClose) onClose();
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Dragging downwards
        return gestureState.dy > 7 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx);
      },
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        // Capture downwards drag immediately if it's a clear down swipe
        return gestureState.dy > 12 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.5;
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          translateY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 120 || gestureState.vy > 0.6) {
          handleSwipeClose();
        } else {
          Animated.spring(translateY, { toValue: 0, bounciness: 0, speed: 18, useNativeDriver: true }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateY, { toValue: 0, bounciness: 0, speed: 18, useNativeDriver: true }).start();
      },
    })
  ).current;

  if (!show) return null;

  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 1000 }]} pointerEvents="box-none">
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.backdrop, { opacity }]} />
      </TouchableWithoutFeedback>
      <Animated.View 
        style={[styles.bottomSheetWrapper, { transform: [{ translateY }] }]}
        pointerEvents="box-none"
      >
        <View {...panResponder.panHandlers} style={[styles.content, style]}>
          {children}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
  },
  bottomSheetWrapper: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
  },
  content: {
    width: '100%',
  }
});
