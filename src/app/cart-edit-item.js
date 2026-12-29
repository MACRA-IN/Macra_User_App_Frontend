/**
 * Macra Food — Edit Cart Item Screen (Screen 2)
 * Modifies an existing cart item's customization options without losing cart state.
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppIcon,
  PrimaryButton,
  LoadingIndicator,
  EmptyState,
} from '../components';
import useCartStore from '../store/useCartStore';

export default function EditCartItemScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { items, updateItemCustomizations } = useCartStore();

  const cartItemId = params.cartItemId;
  const cartItem = items.find((i) => i.cartItemId === cartItemId || i.id === cartItemId);

  const [selectedOptions, setSelectedOptions] = useState({});
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    if (cartItem && cartItem.product?.customizationGroups) {
      const initialMap = {};
      const currentCustoms = cartItem.customizations || [];

      cartItem.product.customizationGroups.forEach((grp) => {
        // Find existing matches
        const matched = grp.options.filter((opt) =>
          currentCustoms.some((c) => c.id === opt.id)
        );
        if (matched.length > 0) {
          initialMap[grp.id] = matched;
        } else {
          const defaultOpt = grp.options.find((opt) => opt.isDefault);
          initialMap[grp.id] = defaultOpt ? [defaultOpt] : [];
        }
      });
      setSelectedOptions(initialMap);
    }
  }, [cartItemId]);

  if (!cartItem) {
    return (
      <ScreenContainer safeArea contentContainerStyle={styles.centerContainer}>
        <EmptyState
          title="Item Not Found"
          description="This meal was not found in your active basket."
          actionLabel="Back to Basket"
          onAction={() => (router.canGoBack() ? router.back() : router.replace('/cart'))}
        />
      </ScreenContainer>
    );
  }

  const handleSelectOption = (group, option) => {
    const isSingle = group.type === 'single';
    const current = selectedOptions[group.id] || [];

    if (isSingle) {
      setSelectedOptions({
        ...selectedOptions,
        [group.id]: [option],
      });
      if (validationErrors[group.id]) {
        const updated = { ...validationErrors };
        delete updated[group.id];
        setValidationErrors(updated);
      }
    } else {
      const exists = current.some((opt) => opt.id === option.id);
      if (exists) {
        setSelectedOptions({
          ...selectedOptions,
          [group.id]: current.filter((opt) => opt.id !== option.id),
        });
      } else {
        if (group.maxSelections && current.length >= group.maxSelections) {
          return;
        }
        setSelectedOptions({
          ...selectedOptions,
          [group.id]: [...current, option],
        });
      }
    }
  };

  const calculateUnitPrice = () => {
    let total = cartItem.product.price || 0;
    Object.values(selectedOptions).forEach((groupSelections) => {
      groupSelections.forEach((opt) => {
        total += opt.price || 0;
      });
    });
    return total;
  };

  const newUnitPrice = calculateUnitPrice();

  const validateSelections = () => {
    if (!cartItem.product?.customizationGroups) return true;
    const errors = {};

    cartItem.product.customizationGroups.forEach((grp) => {
      const selections = selectedOptions[grp.id] || [];
      if (grp.required && selections.length === 0) {
        errors[grp.id] = `Please select an option for ${grp.name}`;
      } else if (grp.minSelections && selections.length < grp.minSelections) {
        errors[grp.id] = `Please select at least ${grp.minSelections} option(s)`;
      }
    });

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveChanges = () => {
    if (!validateSelections()) return;

    const flatCustomizations = [];
    Object.entries(selectedOptions).forEach(([groupId, opts]) => {
      opts.forEach((opt) => {
        flatCustomizations.push({
          groupId,
          id: opt.id,
          name: opt.name,
          price: opt.price || 0,
        });
      });
    });

    updateItemCustomizations(cartItemId, flatCustomizations, newUnitPrice);
    if (router.canGoBack()) router.back();
    else router.replace('/cart');
  };

  return (
    <ScreenContainer
      scrollable
      safeArea
      contentContainerStyle={styles.scrollContent}
      header={
        <View style={styles.header}>
          <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/cart'))} style={styles.backBtn} hitSlop={8}>
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <View style={styles.headerTitles}>
            <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
              Edit Meal Options
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              {cartItem.product.name}
            </AppText>
          </View>
        </View>
      }
      footer={
        <View style={styles.footerBar}>
          <PrimaryButton
            title={`Update Basket • ₹${newUnitPrice * cartItem.quantity}`}
            onPress={handleSaveChanges}
            size="large"
          />
        </View>
      }
    >
      {/* Dish Summary Banner */}
      <View style={styles.summaryBanner}>
        <AppText variant="title3" weight="heavy" color={colors.forestGreenDark}>
          {cartItem.product.name}
        </AppText>
        <AppText variant="caption" color={colors.textSecondary}>
          Quantity in basket: {cartItem.quantity} • Updated unit price: ₹{newUnitPrice}
        </AppText>
      </View>

      {/* Customization Groups */}
      {cartItem.product.customizationGroups?.map((group) => {
        const isSingle = group.type === 'single';
        const currentSelections = selectedOptions[group.id] || [];
        const groupError = validationErrors[group.id];

        return (
          <View key={group.id} style={styles.groupCard}>
            <View style={styles.groupHeaderRow}>
              <View style={styles.groupTitleCol}>
                <AppText variant="body" weight="heavy" color={colors.forestGreenDark}>
                  {group.name}
                </AppText>
                <AppText variant="tiny" color={colors.textSecondary}>
                  {isSingle
                    ? group.required
                      ? 'Required • Choose 1'
                      : 'Optional • Choose 1'
                    : `Optional • Choose up to ${group.maxSelections || 'any'}`}
                </AppText>
              </View>

              {group.required && (
                <View
                  style={[
                    styles.requiredBadge,
                    currentSelections.length > 0 && styles.requiredBadgeDone,
                  ]}
                >
                  <AppText
                    variant="tiny"
                    weight="bold"
                    color={currentSelections.length > 0 ? colors.primary : colors.accent}
                  >
                    {currentSelections.length > 0 ? 'SELECTED' : 'REQUIRED'}
                  </AppText>
                </View>
              )}
            </View>

            {groupError ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                <AppIcon name="alert" size={12} color={colors.error} />
                <AppText variant="tiny" weight="bold" color={colors.error}>
                  {groupError}
                </AppText>
              </View>
            ) : null}

            <View style={styles.optionsList}>
              {group.options.map((option) => {
                const isChecked = currentSelections.some((opt) => opt.id === option.id);

                return (
                  <Pressable
                    key={option.id}
                    onPress={() => handleSelectOption(group, option)}
                    style={[
                      styles.optionRow,
                      isChecked && styles.optionRowSelected,
                    ]}
                  >
                    <View style={styles.optionLeft}>
                      <View
                        style={[
                          isSingle ? styles.radioCircle : styles.checkboxSquare,
                          isChecked && (isSingle ? styles.radioChecked : styles.checkboxChecked),
                        ]}
                      >
                        {isChecked && (
                          <View
                            style={isSingle ? styles.radioInnerDot : styles.checkInnerTick}
                          />
                        )}
                      </View>

                      <AppText
                        variant="caption"
                        weight={isChecked ? 'bold' : 'normal'}
                        color={isChecked ? colors.forestGreenDark : colors.textPrimary}
                        style={styles.optionName}
                      >
                        {option.name}
                      </AppText>
                    </View>

                    <AppText
                      variant="caption"
                      weight="bold"
                      color={option.price > 0 ? colors.forestGreen : colors.textMuted}
                    >
                      {option.price > 0 ? `+ ₹${option.price}` : 'Free'}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.sageGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  headerTitles: {
    flex: 1,
  },
  summaryBanner: {
    backgroundColor: colors.sageGreenLight,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.sageGreenMedium,
  },
  groupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  groupHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  groupTitleCol: {
    flex: 1,
  },
  requiredBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  requiredBadgeDone: {
    backgroundColor: colors.sageGreenLight,
  },
  errorText: {
    marginBottom: spacing.xs,
  },
  optionsList: {
    marginTop: spacing.xs,
  },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  optionRowSelected: {
    backgroundColor: '#F7FCF8',
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  radioChecked: {
    borderColor: colors.forestGreen,
  },
  radioInnerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.forestGreen,
  },
  checkboxSquare: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  checkboxChecked: {
    borderColor: colors.forestGreen,
    backgroundColor: colors.forestGreen,
  },
  checkInnerTick: {
    width: 8,
    height: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  optionName: {
    flex: 1,
  },
  footerBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
});

