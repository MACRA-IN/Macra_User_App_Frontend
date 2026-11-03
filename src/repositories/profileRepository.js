/**
 * Profile Repository
 * Manages customer account details, personal preferences, and profile persistence.
 * Isolates UI from mockData.js and handles validation.
 */

import { MOCK_INITIAL_PROFILE } from './mock/mockData';

let currentProfile = { ...MOCK_INITIAL_PROFILE };

export const profileRepository = {
  /**
   * Fetch current customer profile
   */
  getProfile: async () => {
    // Simulated network delay
    await new Promise((resolve) => setTimeout(resolve, 80));
    return { ...currentProfile };
  },

  /**
   * Update customer profile with validation
   * @param {Object} updates { name, email, dietaryPreference, avatarUri }
   */
  updateProfile: async (updates) => {
    await new Promise((resolve) => setTimeout(resolve, 120));

    if (!updates) {
      return { success: false, error: 'No update data provided.' };
    }

    // Name validation
    if (updates.name !== undefined) {
      const trimmed = updates.name.trim();
      if (!trimmed || trimmed.length < 2) {
        return { success: false, error: 'Full name must be at least 2 characters.' };
      }
    }

    // Email validation (if provided)
    if (updates.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(updates.email.trim())) {
        return { success: false, error: 'Please enter a valid email address.' };
      }
    }

    // Phone number is read-only for security
    const sanitizedUpdates = { ...updates };
    delete sanitizedUpdates.phone; // Preserve registered mobile number

    currentProfile = {
      ...currentProfile,
      ...sanitizedUpdates,
      name: updates.name ? updates.name.trim() : currentProfile.name,
      email: updates.email ? updates.email.trim().toLowerCase() : currentProfile.email,
    };

    return {
      success: true,
      profile: { ...currentProfile },
      message: 'Profile updated successfully.',
    };
  },

  /**
   * Reset profile to initial state (for testing)
   */
  _reset: () => {
    currentProfile = { ...MOCK_INITIAL_PROFILE };
  },
};

export default profileRepository;

