import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { CenterModal } from './Modals';
import { useTheme } from '../contexts/ThemeContext';
import { typography, spacing } from '../lib/theme';

export default function CustomAlertModal({ visible, title, message, buttons, onClose }) {
  const { theme } = useTheme();
  const c = theme.colors;

  const renderButtons = () => {
    return buttons.map((btn, index) => {
      const isDestructive = btn.style === 'destructive' || btn.text?.toLowerCase().includes('delete') || btn.text?.toLowerCase().includes('reset') || btn.text?.toLowerCase().includes('log out');
      const isCancel = btn.style === 'cancel' || btn.text?.toLowerCase().includes('cancel');

      let btnBgColor = c.inputBg;
      let btnTextColor = c.textPrimary;

      if (isDestructive) {
        btnBgColor = c.destructiveGlass;
        btnTextColor = c.destructive;
      } else if (!isCancel && index === buttons.length - 1) {
        btnBgColor = c.accent;
        btnTextColor = theme.dark ? '#000000' : '#FFFFFF';
      }

      return (
        <TouchableOpacity
          key={index}
          style={[styles.button, { backgroundColor: btnBgColor, flex: buttons.length > 1 ? 1 : 0, minWidth: buttons.length === 1 ? '50%' : 'auto' }]}
          onPress={() => {
            onClose();
            if (btn.onPress) {
              setTimeout(btn.onPress, 100);
            }
          }}
        >
          <Text style={[styles.buttonText, { color: btnTextColor }]}>{btn.text || 'OK'}</Text>
        </TouchableOpacity>
      );
    });
  };

  return (
    <CenterModal
      isVisible={visible}
      onClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: c.card }]}>
        <Text style={[styles.title, { color: c.textPrimary }]}>{title}</Text>
        {message ? <Text style={[styles.message, { color: c.textSecondary }]}>{message}</Text> : null}
        
        <View style={styles.buttonContainer}>
          {renderButtons()}
        </View>
      </View>
    </CenterModal>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 24,
    padding: spacing.xl,
    width: '85%',
    alignSelf: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: typography.sizes.h3,
    fontWeight: typography.weights.bold,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  message: {
    fontSize: typography.sizes.md,
    textAlign: 'center',
    marginBottom: spacing.xl,
    lineHeight: 22,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
    justifyContent: 'center',
  },
  button: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    textAlign: 'center',
  },
});
