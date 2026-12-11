import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '../../theme';
import SkeletonLoader from './SkeletonLoader';

export function HomeSkeleton() {
  return (
    <View style={styles.container}>
      <View style={styles.bannerBox}>
        <SkeletonLoader height={156} borderRadius={18} />
      </View>
      <View style={styles.sectionHeader}>
        <SkeletonLoader width={150} height={18} />
        <SkeletonLoader width={60} height={14} />
      </View>
      <View style={styles.categoryGrid}>
        {Array.from({ length: 8 }).map((_, i) => (
          <View key={i} style={styles.categoryCell}>
            <SkeletonLoader width={62} height={62} borderRadius={16} />
            <SkeletonLoader width={54} height={10} style={{ marginTop: 6 }} />
          </View>
        ))}
      </View>
      <View style={styles.sectionHeader}>
        <SkeletonLoader width={170} height={18} />
      </View>
      <View style={styles.cardRow}>
        {[0, 1].map((i) => (
          <View key={i} style={styles.dishCard}>
            <SkeletonLoader height={128} borderRadius={14} />
            <SkeletonLoader width="80%" height={14} style={{ marginTop: 10 }} />
            <SkeletonLoader width="50%" height={12} style={{ marginTop: 6 }} />
            <SkeletonLoader width="100%" height={34} borderRadius={10} style={{ marginTop: 10 }} />
          </View>
        ))}
      </View>
    </View>
  );
}

export function ProductDetailSkeleton() {
  return (
    <View style={styles.container}>
      <SkeletonLoader height={250} borderRadius={20} />
      <SkeletonLoader width="72%" height={24} style={{ marginTop: 16 }} />
      <SkeletonLoader width="40%" height={14} style={{ marginTop: 8 }} />
      <View style={[styles.cardBlock, { marginTop: 18 }]}>
        <SkeletonLoader width="50%" height={12} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
          <SkeletonLoader width={56} height={36} borderRadius={10} />
          <SkeletonLoader width={56} height={36} borderRadius={10} />
          <SkeletonLoader width={56} height={36} borderRadius={10} />
          <SkeletonLoader width={56} height={36} borderRadius={10} />
        </View>
      </View>
      <View style={styles.cardBlock}>
        <SkeletonLoader width="45%" height={12} />
        <SkeletonLoader width="90%" height={14} style={{ marginTop: 10 }} />
        <SkeletonLoader width="75%" height={14} style={{ marginTop: 6 }} />
      </View>
    </View>
  );
}

export function OrderTrackingSkeleton() {
  return (
    <View style={styles.container}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
        <SkeletonLoader width={46} height={46} borderRadius={23} />
        <View style={{ flex: 1, gap: 6 }}>
          <SkeletonLoader width="70%" height={20} />
          <SkeletonLoader width="55%" height={13} />
        </View>
      </View>
      <SkeletonLoader height={210} borderRadius={16} />
      <View style={[styles.cardBlock, { marginTop: 14 }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <SkeletonLoader width={54} height={28} borderRadius={14} />
          <SkeletonLoader width={54} height={28} borderRadius={14} />
          <SkeletonLoader width={54} height={28} borderRadius={14} />
          <SkeletonLoader width={54} height={28} borderRadius={14} />
        </View>
      </View>
      <View style={styles.cardBlock}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <SkeletonLoader width={40} height={40} borderRadius={20} />
          <View style={{ flex: 1, gap: 6 }}>
            <SkeletonLoader width="50%" height={14} />
            <SkeletonLoader width="70%" height={12} />
          </View>
        </View>
      </View>
    </View>
  );
}

export function ListScreenSkeleton({ rows = 4 }) {
  return (
    <View style={styles.container}>
      {Array.from({ length: rows }).map((_, i) => (
        <View key={i} style={styles.cardBlock}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <SkeletonLoader width={48} height={48} borderRadius={12} />
            <View style={{ flex: 1, gap: 6 }}>
              <SkeletonLoader width="65%" height={15} />
              <SkeletonLoader width="45%" height={12} />
            </View>
            <SkeletonLoader width={56} height={24} borderRadius={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function ProfileSkeleton() {
  return (
    <View style={styles.container}>
      <View style={[styles.cardBlock, { flexDirection: 'row', alignItems: 'center', gap: 14 }]}>
        <SkeletonLoader width={56} height={56} borderRadius={28} />
        <View style={{ flex: 1, gap: 8 }}>
          <SkeletonLoader width="60%" height={18} />
          <SkeletonLoader width="40%" height={12} />
        </View>
      </View>
      <ListScreenSkeleton rows={4} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
    gap: 12,
  },
  bannerBox: {
    marginBottom: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  categoryCell: {
    width: '23%',
    alignItems: 'center',
  },
  cardRow: {
    flexDirection: 'row',
    gap: 12,
  },
  dishCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  cardBlock: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
});
