/**
 * Profile Repository
 * Manages customer account details through /users/me.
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
      const trimmed = updates.name.trim();
      if (!trimmed || trimmed.length < 2) {
        return { success: false, error: 'Full name must be at least 2 characters.' };
      }
    }

    if (updates.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(updates.email.trim())) {
        return { success: false, error: 'Please enter a valid email address.' };
      }
    }

    const payload = {};
    if (updates.name !== undefined) payload.displayName = updates.name.trim();
    if (updates.email !== undefined && updates.email.trim()) payload.email = updates.email.trim().toLowerCase();

    if (Object.keys(payload).length === 0) {
      return { success: true, profile: useCustomerStore.getState().customer };
    }

    try {
      const res = await profileService.updateProfile(payload);
      const profile = mapApiUser(res?.user || res?.data?.user);
      return {
        success: true,
        profile,
        message: 'Profile updated successfully.',
      };
    } catch (error) {
      return { success: false, error: error?.message || 'Failed to update profile.' };
    }
  },
};

export default profileRepository;
