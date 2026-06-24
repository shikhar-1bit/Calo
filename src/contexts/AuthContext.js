import React, { createContext, useContext, useState, useEffect } from 'react';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import { Platform, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import { supabase } from '../lib/supabase';
import { pushData, pullData } from '../lib/SyncService';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const userIdRef = React.useRef(null);

  useEffect(() => {
    userIdRef.current = user?.id;
  }, [user]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        AsyncStorage.setItem('calo_current_user_id', session.user.id);
        loadProfile(session.user.id);
      }
      else {
        AsyncStorage.removeItem('calo_current_user_id');
        setProfile(null);
        setAuthReady(true);
      }
      setLoading(false);
    }).catch(err => {
      console.error('Session error:', err);
      setLoading(false);
      setAuthReady(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        AsyncStorage.setItem('calo_current_user_id', session.user.id);
        loadProfile(session.user.id);
      }
      else {
        AsyncStorage.removeItem('calo_current_user_id');
        setProfile(null);
        setAuthReady(true);
      }
    });

    const handleDeepLink = async (event) => {
      let url = event.url;
      if (!url) return;

      if (Platform.OS === 'android') {
        WebBrowser.dismissBrowser();
      }

      // supabase puts tokens in the hash fragment, so we swap # for ? to parse it normally
      url = url.replace('#', '?');
      const parsed = Linking.parse(url);

      if (parsed.queryParams?.access_token) {
        try {
          await supabase.auth.setSession({
            access_token: parsed.queryParams.access_token,
            refresh_token: parsed.queryParams.refresh_token,
          });
        } catch (e) {
          console.error('Failed to set session from deep link:', e);
        }
      }
    };

    const linkSub = Linking.addEventListener('url', handleDeepLink);
    Linking.getInitialURL().then(url => {
      if (url) handleDeepLink({ url });
    });

    const appStateSub = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState.match(/inactive|background/) && userIdRef.current) {
        pushData(userIdRef.current);
      }
    });

    return () => {
      subscription.unsubscribe();
      linkSub.remove();
      appStateSub.remove();
    };
  }, []);

  const loadProfile = async (userId) => {
    try {
      if (!userId) {
        setAuthReady(true);
        return;
      }
      
      await pullData(userId);

      const stored = await AsyncStorage.getItem(`calo_user_${userId}`);
      if (stored) {
        setProfile(JSON.parse(stored));
      } else {
        setProfile(null);
      }
    } catch (e) {
    } finally {
      setAuthReady(true);
    }
  };

  const saveProfile = async (data) => {
    setProfile(data);
    if (user?.id) {
      await AsyncStorage.setItem(`calo_user_${user.id}`, JSON.stringify(data));
    }
  };

  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  };

  const signUp = async (email, password) => {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    return data;
  };

  const signInWithGoogle = async () => {
    const callbackUrl = makeRedirectUri({
      useProxy: true,
    });

    console.log('Initiating Google Login with proxy callback:', callbackUrl);

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: callbackUrl,
        skipBrowserRedirect: true,
      }
    });

    if (error) throw error;

    if (data?.url) {
      const result = await WebBrowser.openAuthSessionAsync(data.url, callbackUrl);
      
      if (result.type === 'success' && result.url) {
        let url = result.url.replace('#', '?');
        const parsed = Linking.parse(url);
        if (parsed.queryParams?.access_token) {
          await supabase.auth.setSession({
            access_token: parsed.queryParams.access_token,
            refresh_token: parsed.queryParams.refresh_token,
          });
        }
      }
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    if (user?.id) {
      await AsyncStorage.removeItem(`calo_food_log_${user.id}`);
      await AsyncStorage.removeItem(`calo_exercise_log_${user.id}`);
      await AsyncStorage.removeItem(`calo_water_log_${user.id}`);
      await AsyncStorage.removeItem(`calo_foods_${user.id}`);
      await AsyncStorage.removeItem(`calo_templates_${user.id}`);
      await AsyncStorage.removeItem(`calo_recent_foods_${user.id}`);
      await AsyncStorage.removeItem(`calo_weight_log_${user.id}`);
    }
    setUser(null);
    setSession(null);
    setProfile(null);
  };

  const needsOnboarding = user && !profile;

  return (
    <AuthContext.Provider value={{
      user,
      session,
      loading,
      profile,
      authReady,
      needsOnboarding,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      saveProfile,
      loadProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
