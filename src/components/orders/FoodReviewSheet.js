import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme';
import AppIcon from '../common/AppIcon';
import AppText from '../common/AppText';
import { fontMetrics } from '../../theme/typography';

const FOOD_TAGS = [
  'Fresh & Hot',
  'Delicious Taste',
  'High Protein',
  'Perfect Macros',
  'Neatly Packed',
  'Generous Portion',
];

const SENTIMENTS = {
  5: '5 / 5 · Loved the freshness & taste!',
  4: '4 / 5 · Very Good clean meal',
  3: '3 / 5 · Good, met expectations',
  2: '2 / 5 · Could be better',
  1: '1 / 5 · Poor, needs improvement',
};

export default function FoodReviewSheet({
  visible,
  order,
  existingReview,
  submitting,
  onClose,
  onSubmit,
}) {
  const insets = useSafeAreaInsets();
  const [rating, setRating] = useState(0);
  const [selectedTags, setSelectedTags] = useState([]);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    setError('');
    setRating(existingReview?.foodRating || 0);
    setSelectedTags(Array.isArray(existingReview?.foodTags) ? existingReview.foodTags : []);
    setComment(existingReview?.comment || existingReview?.feedbackMessage || '');
  }, [visible, existingReview]);

  const isAlreadyReviewed = Boolean(existingReview?.foodRating > 0);
  const items = Array.isArray(order?.items) ? order.items : [];
  const summaryNames = items
    .map((i) => i.name || i.product?.name)
    .filter(Boolean)
    .slice(0, 3)
    .join(', ');

  const toggleTag = (tag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handlePressSubmit = async () => {
    if (rating < 1 || submitting) return;
    setError('');
    try {
      await onSubmit({
        foodRating: rating,
        foodTags: selectedTags,
        comment: comment.trim(),
      });
      onClose?.();
    } catch (err) {
      setError(err?.message || 'Could not save your food review. Please try again.');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <AppText variant="h3" weight="heavy" color="#111827">
                Rate Your Food
              </AppText>
              <AppText variant="caption" color="#64748B" numberOfLines={1}>
                {summaryNames || `Order #${order?.displayCode || order?.id}`}
              </AppText>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <AppIcon name="x" size={18} color="#475569" />
            </Pressable>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {/* Star selector */}
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable
                  key={star}
                  onPress={() => setRating(star)}
                  hitSlop={8}
                  accessibilityLabel={`Rate food ${star} stars`}
                  style={styles.starBtn}
                >
                  <AppIcon
                    name="star"
                    size={34}
                    color={star <= rating ? '#F59E0B' : '#CBD5E1'}
                    fill={star <= rating ? '#FFB800' : 'transparent'}
                  />
                </Pressable>
              ))}
            </View>
            <AppText variant="caption" weight="bold" color="#475569" align="center" style={{ marginBottom: 14 }}>
              {rating > 0 ? SENTIMENTS[rating] : 'Tap stars from 1 to 5'}
            </AppText>

            {/* Feedback chips */}
            <View style={styles.chipsWrap}>
              {FOOD_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <Pressable
                    key={tag}
                    onPress={() => toggleTag(tag)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <AppText
                      variant="caption"
                      weight="bold"
                      color={active ? '#FFFFFF' : '#475569'}
                    >
                      {tag}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            {/* Written review */}
            <TextInput
              style={styles.textArea}
              placeholder="Write optional feedback about taste, freshness, or packaging..."
              placeholderTextColor="#94A3B8"
              multiline
              maxLength={500}
              value={comment}
              onChangeText={setComment}
              textAlignVertical="top"
            />
            <AppText variant="tiny" color="#94A3B8" align="right" style={{ marginTop: 4, marginBottom: 10 }}>
              {comment.length} / 500
            </AppText>

            {error ? (
              <View style={styles.errorBox}>
                <AppIcon name="alert" size={14} color="#DC2626" />
                <AppText variant="caption" color="#DC2626" style={{ marginLeft: 6, flex: 1 }}>
                  {error}
                </AppText>
              </View>
            ) : null}

            <Pressable
              onPress={handlePressSubmit}
              disabled={rating < 1 || submitting}
              style={({ pressed }) => [
                styles.submitBtn,
                (rating < 1 || submitting) && styles.submitBtnDisabled,
                pressed && rating >= 1 && { opacity: 0.9 },
              ]}
            >
              <AppText variant="body" weight="heavy" color="#FFFFFF">
                {submitting
                  ? 'Saving Review...'
                  : isAlreadyReviewed
                  ? 'Update Food Review'
                  : 'Submit Food Review'}
              </AppText>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '88%',
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 10,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 8,
  },
  starBtn: {
    padding: 4,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 14,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  textArea: {
    minHeight: 84,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    ...fontMetrics('callout'),
    color: '#111827',
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  submitBtn: {
    height: 50,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnDisabled: {
    backgroundColor: '#CBD5E1',
  },
});
