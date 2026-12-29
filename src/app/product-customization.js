/**
 * Macra Food — Product Customization Screen (Screen 6)
 * Supports required/optional customization groups, single/multiple selections,
 * min/max validation rules, live pricing, and cart dispatch.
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
import catalogueRepository from '../repositories/catalogueRepository';
import useCustomerStore from '../store/useCustomerStore';
import useCartStore from '../store/useCartStore';

export default function ProductCustomizationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { assignedKitchen } = useCustomerStore();
  const { addItem } = useCartStore();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedOptions, setSelectedOptions] = useState({}); // { [groupId]: [option1, option2] }
  const [quantity, setQuantity] = useState(1);
  const [validationErrors, setValidationErrors] = useState({});

  const activeKitchenId = assignedKitchen?.id || null;

  useEffect(() => {
    if (params.id) {
      loadProduct(params.id);
    } else {
      setLoading(false);
    }
  }, [params.id]);

  const loadProduct = async (id) => {
    try {
      setLoading(true);
      const res = await catalogueRepository.getProductById(id);
      if (res.success && res.product) {
        setProduct(res.product);

        // Pre-select defaults for required single groups
        const initialSelections = {};
        if (res.product.customizationGroups) {
          res.product.customizationGroups.forEach((grp) => {
            const defaultOpt = grp.options.find((opt) => opt.isDefault);
            if (defaultOpt) {
              initialSelections[grp.id] = [defaultOpt];
            } else if (grp.required && grp.options.length > 0) {
              initialSelections[grp.id] = [grp.options[0]];
            } else {
              initialSelections[grp.id] = [];
            }
          });
        }
        setSelectedOptions(initialSelections);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (group, option) => {
    const isSingle = group.type === 'single';
    const current = selectedOptions[group.id] || [];

    if (isSingle) {
      setSelectedOptions({
        ...selectedOptions,
        [group.id]: [option],
      });
      // Clear error for this group if resolved
      if (validationErrors[group.id]) {
        const updated = { ...validationErrors };
        delete updated[group.id];
        setValidationErrors(updated);
      }
    } else {
      // Multiple selection
      const exists = current.some((opt) => opt.id === option.id);
      if (exists) {
        setSelectedOptions({
          ...selectedOptions,
          [group.id]: current.filter((opt) => opt.id !== option.id),
        });
      } else {
        if (group.maxSelections && current.length >= group.maxSelections) {
          return; // Max reached
        }
        setSelectedOptions({
          ...selectedOptions,
          [group.id]: [...current, option],
        });
      }
    }
  };

  // Calculate live customized unit price
  const calculateUnitPrice = () => {
    if (!product) return 0;
    let total = product.price || 0;
    Object.values(selectedOptions).forEach((groupSelections) => {
      groupSelections.forEach((opt) => {
        total += opt.price || 0;
      });
    });
    return total;
  };

  const unitPrice = calculateUnitPrice();
  const totalPrice = unitPrice * quantity;

  const validateSelections = () => {
    if (!product || !product.customizationGroups) return true;
    const errors = {};

    product.customizationGroups.forEach((grp) => {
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

  const handleAddToCart = () => {
    if (!validateSelections()) return;

    // Flatten all chosen customization options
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

    addItem(product, quantity, activeKitchenId, flatCustomizations, unitPrice);
    router.replace('/cart');
  };

  if (loading) {
    return (
      <ScreenContainer safeArea contentContainerStyle={styles.centerContainer}>
        <LoadingIndicator />
      </ScreenContainer>
    );
  }

  if (!product) {
    return (
      <ScreenContainer safeArea contentContainerStyle={styles.centerContainer}>
        <EmptyState
          title="Dish Not Found"
          description="Could not load customization options for this meal."
          actionLabel="Back to Menu"
          onAction={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      scrollable
      safeArea
      contentContainerStyle={styles.scrollContent}
      header={
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
            style={styles.backBtn}
            hitSlop={8}
          >
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <View style={styles.headerTitles}>
            <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
              Customise Meal
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              {product.name}
            </AppText>
          </View>
        </View>
      }
      footer={
        <View style={styles.footerBar}>
          <View style={styles.footerRow}>
            {/* Quantity Stepper */}
            <View style={styles.stepperWrap}>
              <Pressable
                onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                style={styles.stepBtn}
              >
                <AppText variant="bodyLarge" weight="bold" color={colors.forestGreen}>
                  -
                </AppText>
              </Pressable>
              <AppText variant="body" weight="bold" color={colors.forestGreen} style={styles.stepQty}>
                {quantity}
              </AppText>
              <Pressable
                onPress={() => setQuantity((q) => q + 1)}
                style={styles.stepBtn}
              >
                <AppText variant="bodyLarge" weight="bold" color={colors.forestGreen}>
                  +
                </AppText>
              </Pressable>
            </View>

            {/* Add to Basket CTA */}
            <PrimaryButton
              title={`Add to Basket • ₹${totalPrice}`}
              onPress={handleAddToCart}
              size="large"
              style={styles.addBtn}
            />
          </View>
        </View>
      }
    >
      {/* Dish Summary Banner */}
      <View style={styles.summaryBanner}>
        <View style={styles.bannerInfo}>
          <AppText variant="title3" weight="heavy" color={colors.primary}>
            {product.name}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            Base price: ₹{product.price} • {product.isVeg ? 'Veg' : 'Non-Veg'}
          </AppText>
        </View>
      </View>

      {/* Customization Groups */}
      {product.customizationGroups && product.customizationGroups.length > 0 ? (
        product.customizationGroups.map((group) => {
          const isSingle = group.type === 'single';
          const currentSelections = selectedOptions[group.id] || [];
          const groupError = validationErrors[group.id];

          return (
            <View key={group.id} style={styles.groupCard}>
              {/* Group Header */}
              <View style={styles.groupHeaderRow}>
                <View style={styles.groupTitleCol}>
                  <AppText variant="body" weight="heavy" color={colors.primary}>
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

              {/* Validation Error Message */}
              {groupError ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                  <AppIcon name="alert" size={12} color={colors.error} />
                  <AppText variant="tiny" weight="bold" color={colors.error}>
                    {groupError}
                  </AppText>
                </View>
              ) : null}

              {/* Options List */}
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
                        {/* Radio or Checkbox circle */}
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
        })
      ) : (
        <EmptyState
          title="No Customization Options"
          description="This dish is prepared directly to recipe standard."
        />
      )}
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
    paddingBottom: 110,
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
  bannerInfo: {
    flex: 1,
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
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sageGreenLight,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.forestGreen,
    height: 48,
    paddingHorizontal: spacing.xs,
  },
  stepBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepQty: {
    minWidth: 24,
    textAlign: 'center',
  },
  addBtn: {
    flex: 1,
  },
});

