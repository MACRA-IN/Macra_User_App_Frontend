/**
 * Macra Food — Help & Support Screen
 * Matches reference layout closely with Macra branding (#FF2B85, #FFFBFC, #FFCAE4):
 * - Centered "Help & Support" header
 * - Blush hero banner: "How can we help?" + lifebuoy SVG graphic
 * - Standalone white rounded search bar ("Search for answers")
 * - My Support Tickets card (when signed in) with live unread reply badge
 * - "Frequently asked questions" + pill filters + single unified white accordion card
 * - "Need a little more help?" card with "Raise a support ticket" + Email support row
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  RefreshControl,
  Linking,
  Alert,
  Modal,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line } from 'react-native-svg';
import { AppText, AppIcon } from '../components';
import ENV from '../config/env';
import supportRepository from '../repositories/supportRepository';
import orderRepository from '../repositories/orderRepository';
import useCustomerStore from '../store/useCustomerStore';
import { fontMetrics } from '../theme/typography';

const PRIMARY_PINK = '#FF2D8D';
const BG_SNOW = '#FFF6FA';
const SOFT_PINK = '#FFF0F6';
const HERO_PINK = '#FCE9F1';
const TEXT_DARK = '#1F1F1F';
const TEXT_MUTED = '#6B5A63';
const BORDER_COLOR = '#EAE0E5';
const DIVIDER_COLOR = '#F2E8ED';
const SUPPORT_EMAIL = ENV.supportEmail;

const FAQ_CATEGORIES = [
  { id: 'ALL', label: 'All' },
  { id: 'ORDERS', label: 'Orders' },
  { id: 'PAYMENTS', label: 'Payments' },
  { id: 'REFUNDS', label: 'Refunds' },
  { id: 'DELIVERY', label: 'Delivery' },
  { id: 'NUTRITION', label: 'Nutrition' },
  { id: 'ACCOUNT', label: 'Account' },
];

// General informational FAQs shown only when the backend SupportFaq table has no rows yet.
// Deliberately avoids inventing refund timelines or unapproved SLA guarantees.
const DEFAULT_INFO_FAQS = [
  {
    id: 'info-track',
    category: 'ORDERS',
    question: 'How do I track my order?',
    answer:
      'Open Profile → My Orders and select your active order to view live preparation, pickup, and delivery updates in real time.',
  },
  {
    id: 'info-cancel',
    category: 'ORDERS',
    question: 'Can I cancel my order?',
    answer:
      'Order cancellation depends on your order’s current kitchen status. Open your order details or raise a support ticket so Macra Care can check eligibility for you.',
  },
  {
    id: 'info-refund',
    category: 'REFUNDS',
    question: 'When will I receive my refund?',
    answer:
      'Refund processing depends on your payment method and bank. You can check your latest payment status in Order Details or contact Macra Care through a support ticket.',
  },
  {
    id: 'info-nutrition',
    category: 'NUTRITION',
    question: 'Where can I find nutritional information?',
    answer:
      'Tap any dish on the menu or search page to view calories, protein, carbs, fats, and ingredient details before adding it to your basket.',
  },
  {
    id: 'info-payment',
    category: 'PAYMENTS',
    question: 'Which payment methods are supported?',
    answer:
      'You can pay online through our supported checkout gateway or choose Cash on Delivery where available for your selected location.',
  },
  {
    id: 'info-delivery',
    category: 'DELIVERY',
    question: 'How do I change my delivery address?',
    answer:
      'Go to Profile → Address Book to add, edit, delete, or choose your default delivery address. Past orders always keep the address used when placed.',
  },
];

function LifebuoyIcon({ size = 56, color = PRIMARY_PINK }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Circle cx="32" cy="32" r="24" stroke={color} strokeWidth="3.5" />
      <Circle cx="32" cy="32" r="11" stroke={color} strokeWidth="3.5" />
      <Line x1="15" y1="15" x2="24" y2="24" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
      <Line x1="40" y1="40" x2="49" y2="49" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
      <Line x1="49" y1="15" x2="40" y2="24" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
      <Line x1="24" y1="40" x2="15" y2="49" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
    </Svg>
  );
}

export default function SupportScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isAuthenticated, authToken, customer } = useCustomerStore();
  const isLoggedIn = Boolean(isAuthenticated && authToken && !customer?.isGuest);

  const [activeCategory, setActiveCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [serverFaqs, setServerFaqs] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [ticketCount, setTicketCount] = useState(0);
  const [unreadReplies, setUnreadReplies] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [showOrderSheet, setShowOrderSheet] = useState(false);
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const openOrderPicker = async () => {
    if (!isLoggedIn) {
      Alert.alert('Sign in required', 'Please sign in to raise a support ticket.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => router.push('/login') },
      ]);
      return;
    }
    setShowOrderSheet(true);
    setLoadingOrders(true);
    try {
      const res = await orderRepository.getOrderHistory();
      const list = res?.success && Array.isArray(res.orders) ? res.orders : [];
      setOrders(list);
    } catch {
      setOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  };

  const handleSelectOrderForTicket = async (order) => {
    setShowOrderSheet(false);
    if (!order?.id) {
      router.push({ pathname: '/support-ticket', params: { general: '1' } });
      return;
    }
    // Check if this exact order already has a ticket to prevent duplicates
    try {
      const existing = await supportRepository.getMyTickets({ orderId: order.id });
      const matching = (Array.isArray(existing) ? existing : []).filter(
        (t) => t?.orderId && (String(t.orderId) === String(order.id) || String(t.orderId) === String(order.orderCode || ''))
      );
      if (matching.length === 1) {
        router.push({ pathname: '/ticket-details', params: { ticketId: matching[0].id } });
        return;
      }
      if (matching.length > 1) {
        router.push({ pathname: '/my-tickets', params: { orderId: order.id } });
        return;
      }
    } catch {
      // Fall through to report form
    }
    router.push({ pathname: '/support-ticket', params: { orderId: order.id } });
  };

  const loadFaqs = useCallback(async () => {
    try {
      const items = await supportRepository.getFaqs(activeCategory);
      setServerFaqs(Array.isArray(items) ? items : []);
    } catch {
      setServerFaqs([]);
    }
  }, [activeCategory]);

  const loadTicketStats = useCallback(async () => {
    if (!isLoggedIn) {
      setTicketCount(0);
      setUnreadReplies(0);
      return;
    }
    try {
      const list = await supportRepository.getMyTickets();
      setTicketCount(list.length);
      setUnreadReplies(list.reduce((sum, t) => sum + Number(t.unreadCount || 0), 0));
    } catch {
      // Keep previous counts
    }
  }, [isLoggedIn]);

  useEffect(() => {
    loadFaqs();
  }, [loadFaqs]);

  useFocusEffect(
    useCallback(() => {
      loadTicketStats();
    }, [loadTicketStats])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadFaqs(), loadTicketStats()]);
    setRefreshing(false);
  };

  // Prefer backend FAQs when populated; fall back to neutral informational FAQs
  const baseFaqs =
    serverFaqs.length > 0
      ? serverFaqs
      : activeCategory === 'ALL'
      ? DEFAULT_INFO_FAQS.slice(0, 4)
      : DEFAULT_INFO_FAQS.filter((f) => f.category === activeCategory);

  const filteredFaqs = baseFaqs.filter((f) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      String(f.question || '').toLowerCase().includes(q) ||
      String(f.answer || '').toLowerCase().includes(q)
    );
  });

  const handleEmailPress = async () => {
    const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Macra Care Support')}`;
    try {
      const canOpen = await Linking.canOpenURL(url);
      if (!canOpen) {
        Alert.alert('Email Support', `Please reach out to us at ${SUPPORT_EMAIL}`);
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert('Email Support', `Please reach out to us at ${SUPPORT_EMAIL}`);
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Centered Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
          style={styles.backBtn}
          hitSlop={10}
          accessibilityLabel="Go back"
        >
          <AppIcon name="arrow-left" size={22} color={TEXT_DARK} />
        </Pressable>
        <View style={styles.headerTitleOverlay} pointerEvents="none">
          <AppText variant="h2" weight="bold" color={TEXT_DARK} align="center">
            Help & Support
          </AppText>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom + 24, 36) }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PRIMARY_PINK} />}
      >
        {/* Hero Card matching reference */}
        <View style={styles.heroCard}>
          <View style={styles.heroBlob} pointerEvents="none" />
          <View style={styles.heroTextCol}>
            <AppText variant="h1" weight="bold" color={TEXT_DARK} style={styles.heroHeading}>
              How can we help?
            </AppText>
            <AppText variant="body" color={TEXT_MUTED} style={{ marginTop: 6 }}>
              Find answers or get in touch with Macra Care.
            </AppText>
          </View>
          <View style={styles.heroIconWrap}>
            <LifebuoyIcon size={58} color={PRIMARY_PINK} />
          </View>
        </View>

        {/* Standalone Search Input */}
        <View style={styles.searchBar}>
          <AppIcon name="search" size={18} color={TEXT_MUTED} />
          <TextInput
            placeholder="Search for answers"
            placeholderTextColor="#8B7C84"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
              <AppIcon name="x" size={16} color={TEXT_MUTED} />
            </Pressable>
          ) : null}
        </View>

        {/* My Support Tickets Shortcut Card (signed-in users) */}
        {isLoggedIn ? (
          <Pressable
            onPress={() => router.push('/my-tickets')}
            style={styles.myTicketsCard}
            accessibilityRole="button"
            accessibilityLabel="My Support Tickets"
          >
            <View style={styles.myTicketsLeft}>
              <View style={styles.myTicketsIcon}>
                <AppIcon name="message-square" size={18} color={PRIMARY_PINK} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="body" weight="bold" color={TEXT_DARK}>
                  My Support Tickets
                </AppText>
                <AppText variant="caption" color={TEXT_MUTED} style={{ marginTop: 1 }}>
                  {ticketCount === 0
                    ? 'Track your support requests & replies'
                    : `${ticketCount} ticket${ticketCount === 1 ? '' : 's'}${unreadReplies > 0 ? ` • ${unreadReplies} unread` : ''}`}
                </AppText>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {unreadReplies > 0 ? (
                <View style={styles.unreadBadge}>
                  <AppText variant="tiny" weight="bold" color="#FFFFFF">
                    {unreadReplies > 9 ? '9+' : unreadReplies}
                  </AppText>
                </View>
              ) : null}
              <AppIcon name="chevron-right" size={18} color={TEXT_MUTED} />
            </View>
          </Pressable>
        ) : null}

        {/* Frequently Asked Questions */}
        <AppText variant="h2" weight="bold" color={TEXT_DARK} style={styles.faqSectionHeading}>
          Frequently asked questions
        </AppText>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {FAQ_CATEGORIES.map((c) => {
            const active = activeCategory === c.id;
            return (
              <Pressable
                key={c.id}
                onPress={() => setActiveCategory(c.id)}
                style={[styles.categoryChip, active && styles.categoryChipActive]}
              >
                <AppText
                  variant="body"
                  weight={active ? 'bold' : 'semibold'}
                  color={active ? '#FFFFFF' : TEXT_DARK}
                >
                  {c.label}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Single Unified White FAQ Accordion Card */}
        <View style={styles.faqUnifiedCard}>
          {filteredFaqs.length === 0 ? (
            <View style={{ padding: 20, alignItems: 'center' }}>
              <AppText variant="body" color={TEXT_MUTED} align="center">
                No questions match your search. Raise a support ticket below for help.
              </AppText>
            </View>
          ) : (
            filteredFaqs.map((item, idx) => {
              const isExpanded = expandedId === item.id;
              return (
                <View key={item.id} style={idx > 0 && styles.faqDivider}>
                  <Pressable
                    onPress={() => setExpandedId(isExpanded ? null : item.id)}
                    style={styles.faqRow}
                  >
                    <AppText
                      variant="body"
                      weight="bold"
                      color={isExpanded ? PRIMARY_PINK : TEXT_DARK}
                      style={{ flex: 1, paddingRight: 12 }}
                    >
                      {item.question}
                    </AppText>
                    <AppIcon
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={TEXT_DARK}
                    />
                  </Pressable>
                  {isExpanded ? (
                    <View style={styles.faqAnswer}>
                      <AppText variant="body" color={TEXT_MUTED}>
                        {item.answer}
                      </AppText>
                    </View>
                  ) : null}
                </View>
              );
            })
          )}
        </View>

        {/* Need a little more help? Card */}
        <View style={styles.helpMoreCard}>
          <View style={styles.helpMoreTop}>
            <View style={styles.ticketIconTile}>
              <AppIcon name="ticket" size={26} color={PRIMARY_PINK} />
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <AppText variant="h3" weight="bold" color={TEXT_DARK}>
                Need a little more help?
              </AppText>
              <AppText variant="body" color={TEXT_MUTED} style={{ marginTop: 2 }}>
                Our Macra Care team is here for you.
              </AppText>
            </View>
          </View>

          <Pressable
            onPress={openOrderPicker}
            style={styles.raiseBtn}
            accessibilityRole="button"
            accessibilityLabel="Raise a support ticket"
          >
            <AppText variant="body" weight="bold" color="#FFFFFF">
              Raise a support ticket
            </AppText>
          </Pressable>

          <View style={styles.emailDivider} />

          <Pressable
            onPress={handleEmailPress}
            style={styles.emailRow}
            accessibilityRole="button"
            accessibilityLabel="Email support"
          >
            <AppIcon name="mail" size={22} color={PRIMARY_PINK} />
            <View style={{ flex: 1, marginLeft: 14 }}>
              <AppText variant="body" weight="bold" color={TEXT_DARK}>
                Email support
              </AppText>
              <AppText variant="caption" color={TEXT_MUTED} style={{ marginTop: 1 }}>
                {SUPPORT_EMAIL}
              </AppText>
            </View>
            <AppIcon name="chevron-right" size={18} color={TEXT_MUTED} />
          </Pressable>
        </View>
      </ScrollView>

      {/* Select an Order Bottom Sheet */}
      <Modal
        visible={showOrderSheet}
        transparent
        animationType="fade"
        onRequestClose={() => setShowOrderSheet(false)}
      >
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowOrderSheet(false)} />
          <View style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom + 14, 24) }]}>
            <View style={styles.dragHandle} />
            <View style={styles.sheetHeader}>
              <AppText variant="h3" weight="bold" color={TEXT_DARK}>
                Select an order
              </AppText>
              <Pressable onPress={() => setShowOrderSheet(false)} style={styles.sheetCloseBtn}>
                <AppIcon name="x" size={18} color={TEXT_MUTED} />
              </Pressable>
            </View>
            <AppText variant="caption" color={TEXT_MUTED} style={{ marginTop: 4, marginBottom: 12 }}>
              Choose the order you need help with, or pick General inquiry.
            </AppText>

            {loadingOrders ? (
              <View style={{ paddingVertical: 28, alignItems: 'center' }}>
                <ActivityIndicator color={PRIMARY_PINK} />
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
                <View style={{ gap: 10 }}>
                  {orders.map((ord) => {
                    const first = ord.items?.[0];
                    const img = first?.image || first?.imageUrl;
                    const code = ord.displayCode || ord.orderCode || ord.id;
                    const statusLabel = String(ord.status || '').replace(/_/g, ' ');
                    const dt = ord.createdAt
                      ? new Date(ord.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
                      : '';
                    return (
                      <Pressable
                        key={ord.id}
                        onPress={() => handleSelectOrderForTicket(ord)}
                        style={styles.orderRow}
                      >
                        {img ? (
                          <Image source={{ uri: img }} style={styles.orderThumb} resizeMode="cover" />
                        ) : (
                          <View style={[styles.orderThumb, styles.orderThumbPlaceholder]}>
                            <AppIcon name="shopping-bag" size={18} color={PRIMARY_PINK} />
                          </View>
                        )}
                        <View style={{ flex: 1, marginLeft: 12 }}>
                          <AppText variant="body" weight="bold" color={TEXT_DARK} numberOfLines={1}>
                            Order #{code}
                          </AppText>
                          <AppText variant="caption" color={TEXT_MUTED} numberOfLines={1} style={{ marginTop: 2 }}>
                            {first ? `${first.quantity || 1} × ${first.name}` : statusLabel}
                          </AppText>
                          <AppText variant="tiny" color={TEXT_MUTED} style={{ marginTop: 2 }}>
                            {statusLabel}{dt ? ` • ${dt}` : ''}
                          </AppText>
                        </View>
                        <AppIcon name="chevron-right" size={18} color={TEXT_MUTED} />
                      </Pressable>
                    );
                  })}

                  <Pressable
                    onPress={() => handleSelectOrderForTicket(null)}
                    style={[styles.orderRow, styles.generalRow]}
                  >
                    <View style={[styles.orderThumb, styles.orderThumbPlaceholder]}>
                      <AppIcon name="help-circle" size={20} color={PRIMARY_PINK} />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <AppText variant="body" weight="bold" color={TEXT_DARK}>
                        General inquiry
                      </AppText>
                      <AppText variant="caption" color={TEXT_MUTED} style={{ marginTop: 2 }}>
                        Account, offers, or not about a specific order
                      </AppText>
                    </View>
                    <AppIcon name="chevron-right" size={18} color={TEXT_MUTED} />
                  </Pressable>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BG_SNOW },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 54,
    backgroundColor: BG_SNOW,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleOverlay: {
    position: 'absolute',
    left: 60,
    right: 60,
    alignItems: 'center',
  },
  headerSpacer: { width: 40, height: 40 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 6 },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HERO_PINK,
    borderRadius: 22,
    paddingVertical: 22,
    paddingHorizontal: 20,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 14,
  },
  heroBlob: {
    position: 'absolute',
    right: -32,
    top: -32,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(255, 202, 228, 0.42)',
  },
  heroTextCol: {
    flex: 1,
    paddingRight: 12,
  },
  heroHeading: {
    letterSpacing: -0.4,
  },
  heroIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    ...fontMetrics('body'),
    color: TEXT_DARK,
  },
  myTicketsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    marginBottom: 18,
  },
  myTicketsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  myTicketsIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: SOFT_PINK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadge: {
    backgroundColor: PRIMARY_PINK,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faqSectionHeading: {
    marginBottom: 12,
    letterSpacing: -0.2,
  },
  categoryScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 14,
  },
  categoryChip: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  categoryChipActive: {
    backgroundColor: PRIMARY_PINK,
    borderColor: PRIMARY_PINK,
  },
  faqUnifiedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    overflow: 'hidden',
    marginBottom: 18,
  },
  faqDivider: {
    borderTopWidth: 1,
    borderTopColor: DIVIDER_COLOR,
  },
  faqRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  faqAnswer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  helpMoreCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  helpMoreTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ticketIconTile: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: SOFT_PINK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  raiseBtn: {
    backgroundColor: PRIMARY_PINK,
    borderRadius: 14,
    height: 50,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  emailDivider: {
    height: 1,
    backgroundColor: DIVIDER_COLOR,
    marginVertical: 14,
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 11, 20, 0.42)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 10,
    maxHeight: '80%',
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#DDD0D6',
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F8F2F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  generalRow: {
    backgroundColor: SOFT_PINK,
    borderColor: '#FFCAE4',
  },
  orderThumb: {
    width: 46,
    height: 46,
    borderRadius: 10,
    backgroundColor: '#F8F2F5',
  },
  orderThumbPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SOFT_PINK,
  },
});
