/**
 * Settings Screen (Redirects to Profile)
 * Consolidated into unified Profile screen per Phase 5.
 * Prevents dead routes while eliminating duplicate settings hierarchies.
 */

import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';
import ProfileScreen from './profile';

export default function SettingsScreen() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/profile');
  }, [router]);

  return <ProfileScreen />;
}
