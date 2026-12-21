/**
 * Profile Repository
 * Manages customer account details through /users/me.
 * Supports full name, email, dateOfBirth (YYYY-MM-DD), gender, and avatarBadge.
 * Registered mobile number is strictly read-only and never sent in updates.
 */

import profileService from '../services/api/profileService';
import useCustomerStore from '../store/useCustomerStore';

function mapApiUser(user) {
  if (!user) return null;
  const name = user.displayName && user.displayName !== 'Macra customer' ? user.displayName : '';
  return {
    id: String(user.id),
    name,
    email: user.email || '',
    phone: user.phone || '',
    dateOfBirth: user.dateOfBirth || null,
    gender: user.gender || null,
    avatarUri: user.avatarBadge || user.avatarUri || null,
    avatarBadge: user.avatarBadge || null,
    status: user.status,
  };
}

export const profileRepository = {
  getProfile: async () => {
    const { isAuthenticated, authToken, customer } = useCustomerStore.getState();
    if (!isAuthenticated || !authToken || customer?.isGuest) {
      return customer || null;
    }
    const res = await profileService.fetchProfile();
    return mapApiUser(res?.user || res?.data?.user);
  },

  updateProfile: async (updates) => {
    if (!updates) {
      return { success: false, error: 'No update data provided.' };
    }

    if (updates.name !== undefined) {
      const trimmed = String(updates.name).trim();
      if (!trimmed || trimmed.length < 2) {
        return { success: false, error: 'Full name must be at least 2 characters.' };
      }
    }

    if (updates.email !== undefined && String(updates.email || '').trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(String(updates.email).trim())) {
        return { success: false, error: 'Please enter a valid email address.' };
      }
    }

    if (updates.dateOfBirth) {
      const dob = String(updates.dateOfBirth).trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
        return { success: false, error: 'Please select a valid date of birth.' };
      }
      const todayIso = new Date().toISOString().slice(0, 10);
      if (dob > todayIso) {
        return { success: false, error: 'Date of birth cannot be in the future.' };
      }
    }

    const payload = {};
    if (updates.name !== undefined) payload.displayName = String(updates.name).trim();
    if (updates.email !== undefined) {
      const cleanEmail = String(updates.email || '').trim().toLowerCase();
      payload.email = cleanEmail || null;
    }
    if (updates.dateOfBirth !== undefined) {
      payload.dateOfBirth = updates.dateOfBirth || null;
    }
    if (updates.gender !== undefined) {
      payload.gender = updates.gender || null;
    }
    if (updates.avatarBadge !== undefined || updates.avatarUri !== undefined) {
      payload.avatarBadge = updates.avatarBadge ?? updates.avatarUri ?? null;
    }

    if (Object.keys(payload).length === 0) {
      return { success: true, profile: useCustomerStore.getState().customer };
    }

    try {
      const res = await profileService.updateProfile(payload);
      const profile = mapApiUser(res?.user || res?.data?.user);
      return {
        success: true,
        profile,
        message: 'Profile updated successfully',
      };
    } catch (error) {
      return { success: false, error: error?.message || 'Failed to update profile.' };
    }
  },
};

export default profileRepository;
