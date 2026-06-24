import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { spacing, radius, typography } from '../lib/theme';

export default function AuthScreen() {
  const { theme } = useTheme();
  const { signIn, signUp, signInWithGoogle } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }
    setLoading(true);
    setError('');
    try {
      if (isSignUp) {
        await signUp(email.trim(), password);
      } else {
        await signIn(email.trim(), password);
      }
    } catch (e) {
      if (e.message === 'User already registered') {
        setError('An account with this email already exists. If you previously used Google, please tap "Continue with Google" below.');
      } else if (e.message === 'Invalid login credentials') {
        setError('Invalid credentials. If you originally signed up using Google, please tap "Continue with Google" below.');
      } else {
        setError(e.message || 'Authentication failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const c = theme.colors;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: c.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.authContainer}>
          <Text style={[styles.logo, { color: c.textPrimary }]}>CALO</Text>
          <Text style={[styles.title, { color: c.textPrimary }]}>
            {isSignUp ? 'Create Account' : 'Welcome Back'}
          </Text>
          <Text style={[styles.subtitle, { color: c.textSecondary }]}>
            {isSignUp ? 'Sign up to start tracking' : 'Sign in to sync your data'}
          </Text>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: c.textSecondary }]}>Email</Text>
              <TextInput
                style={[styles.input, {
                  backgroundColor: c.inputBg,
                  color: c.textPrimary,
                  borderColor: c.border,
                }]}
                placeholder="you@example.com"
                placeholderTextColor={c.textMuted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: c.textSecondary }]}>Password</Text>
              <TextInput
                style={[styles.input, {
                  backgroundColor: c.inputBg,
                  color: c.textPrimary,
                  borderColor: c.border,
                }]}
                placeholder="••••••••"
                placeholderTextColor={c.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>

            {error ? (
              <Text style={[styles.error, { color: c.destructive }]}>{error}</Text>
            ) : null}

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: c.accent }]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color={theme.dark ? '#000' : '#fff'} />
              ) : (
                <Text style={[styles.primaryBtnText, { color: theme.dark ? '#000' : '#fff' }]}>
                  {isSignUp ? 'Sign Up' : 'Sign In'}
                </Text>
              )}
            </TouchableOpacity>

            <View style={styles.divider}>
              <View style={[styles.dividerLine, { backgroundColor: c.border }]} />
              <Text style={[styles.dividerText, { color: c.textMuted }]}>OR</Text>
              <View style={[styles.dividerLine, { backgroundColor: c.border }]} />
            </View>

            <TouchableOpacity
              style={[styles.googleBtn, { backgroundColor: c.card, borderColor: c.border }]}
              onPress={async () => {
                try {
                  setLoading(true);
                  setError('');
                  await signInWithGoogle();
                } catch (e) {
                  setError(e.message || 'Google login failed');
                } finally {
                  setLoading(false);
                }
              }}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Ionicons name="logo-google" size={20} color={c.textPrimary} style={styles.googleIcon} />
              <Text style={[styles.googleBtnText, { color: c.textPrimary }]}>Continue with Google</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.switchRow}>
            <Text style={[styles.switchText, { color: c.textSecondary }]}>
              {isSignUp ? 'Already have an account?' : "Don't have an account?"}
            </Text>
            <TouchableOpacity onPress={() => { setIsSignUp(!isSignUp); setError(''); }}>
              <Text style={[styles.switchBtn, { color: c.accent }]}>
                {isSignUp ? 'Sign In' : 'Sign Up'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center' },
  authContainer: { paddingHorizontal: spacing.lg, paddingVertical: spacing.xxl },
  logo: {
    fontSize: typography.sizes.h1,
    fontWeight: typography.weights.bold,
    letterSpacing: 6,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: typography.sizes.h3,
    fontWeight: typography.weights.semibold,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: typography.sizes.body,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  form: { gap: spacing.md },
  inputGroup: { gap: spacing.xs },
  label: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
  },
  input: {
    height: 50,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: typography.sizes.body,
  },
  error: {
    fontSize: typography.sizes.sm,
    textAlign: 'center',
  },
  primaryBtn: {
    height: 50,
    borderRadius: radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  primaryBtnText: {
    fontSize: typography.sizes.body,
    fontWeight: typography.weights.semibold,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.lg,
    gap: spacing.xs,
  },
  switchText: { fontSize: typography.sizes.sm },
  switchBtn: { fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    paddingHorizontal: spacing.sm,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
  },
  googleBtn: {
    height: 50,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  googleIcon: {
    marginRight: spacing.sm,
  },
  googleBtnText: {
    fontSize: typography.sizes.body,
    fontWeight: typography.weights.semibold,
  },
});
