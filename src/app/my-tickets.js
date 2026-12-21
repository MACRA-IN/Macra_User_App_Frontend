/**
 * Macra Food — My Support Tickets Screen
 * Filterable list of all customer support tickets (sorted by most recent activity).
 * Filters: All, Open, In Progress, Resolved
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, AppIcon } from '../components';
import supportRepository from '../repositories/supportRepository';

const PRIMARY_PINK = '#FF2B85';
const BG_SNOW = '#FFFBFC';
const SOFT_PINK = '#FFF0F6';
const TEXT_DARK = '#1A0B14';
const TEXT_MUTED = '#6B5A63';
const BORDER_COLOR = '#EFE3E9';

const STATUS_FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'OPEN', label: 'Open' },
  { id: 'IN_PROGRESS', label: 'In Progress' },
  { id: 'RESOLVED', label: 'Resolved' },
];

export function getTicketStatusBadge(status) {
  const s = String(status || '').toUpperCase();
  if (s === 'OPEN') return { bg: '#DBEAFE', fg: '#1D4ED8', label: 'Open' };
  if (s === 'IN_PROGRESS') return { bg: '#FEF3C7', fg: '#B45309', label: 'In Progress' };
  if (s === 'RESOLVED') return { bg: '#DCFCE7', fg: '#15803D', label: 'Resolved' };
  if (s === 'CLOSED') return { bg: '#F1F5F9', fg: '#475569', label: 'Closed' };
  return { bg: '#F3E8FF', fg: '#7E22CE', label: s.replace(/_/g, ' ') || 'Open' };
}

function fmtShortDate(val) {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function MyTicketsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const filterOrderId = params.orderId ? String(params.orderId) : null;

  const [activeFilter, setActiveFilter] = useState('ALL');
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadTickets = useCallback(async ({ isRefresh = false } = {}) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMsg('');
    try {
      const list = await supportRepository.getMyTickets({
        ...(filterOrderId ? { orderId: filterOrderId } : {}),
      });
      const sorted = [...(Array.isArray(list) ? list : [])].sort(
        (a, b) => new Date(b.lastActivityAt || b.updatedAt || b.createdAt).getTime() -
                  new Date(a.lastActivityAt || a.updatedAt || a.createdAt).getTime()
      );
      setTickets(sorted);
    } catch (err) {
      setErrorMsg(err?.message || 'Could not load your support tickets.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filterOrderId]);

  useFocusEffect(
    useCallback(() => {
      loadTickets();
    }, [loadTickets])
  );

  const visibleTickets = tickets.filter((t) => {
    if (activeFilter === 'ALL') return true;
    return String(t.status || '').toUpperCase() === activeFilter;
  });

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/support'))}
          style={styles.backBtn}
          hitSlop={10}
          accessibilityLabel="Go back"
        >
          <AppIcon name="arrow-left" size={20} color={TEXT_DARK} />
        </Pressable>
        <View style={styles.headerTitleOverlay} pointerEvents="none">
          <AppText variant="h3" weight="bold" color={TEXT_DARK} align="center">
            My Support Tickets
          </AppText>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      {/* Status Filters */}
      <View style={styles.filterWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {STATUS_FILTERS.map((f) => {
            const active = activeFilter === f.id;
            return (
              <Pressable
                key={f.id}
                onPress={() => setActiveFilter(f.id)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <AppText variant="caption" weight={active ? 'bold' : 'semibold'} color={active ? '#FFFFFF' : TEXT_DARK}>
                  {f.label}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom + 24, 36) }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadTickets({ isRefresh: true })} tintColor={PRIMARY_PINK} />
        }
      >
        {errorMsg ? (
          <View style={styles.errorCard}>
            <AppIcon name="alert" size={16} color="#DC2626" />
            <AppText variant="caption" color="#DC2626" style={{ flex: 1, marginLeft: 8 }}>
              {errorMsg}
            </AppText>
          </View>
        ) : null}

        {loading && tickets.length === 0 ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <ActivityIndicator color={PRIMARY_PINK} />
          </View>
        ) : visibleTickets.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <AppIcon name="message-square" size={26} color={PRIMARY_PINK} />
            </View>
            <AppText variant="h3" weight="bold" color={TEXT_DARK} align="center">
              No support tickets yet
            </AppText>
            <AppText variant="body" color={TEXT_MUTED} align="center" style={{ marginTop: 6, lineHeight: 20 }}>
              Whenever you need assistance, we're here to help.
            </AppText>
            <Pressable
              onPress={() =>
                router.push(
                  filterOrderId
                    ? { pathname: '/support-ticket', params: { orderId: filterOrderId } }
                    : '/support-ticket'
                )
              }
              style={styles.raiseBtn}
            >
              <AppText variant="body" weight="bold" color="#FFFFFF">
                Raise a Support Ticket
              </AppText>
            </Pressable>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {visibleTickets.map((t) => {
              const badge = getTicketStatusBadge(t.status);
              const unread = Number(t.unreadCount || 0);
              return (
                <Pressable
                  key={t.id}
                  onPress={() => router.push({ pathname: '/ticket-details', params: { ticketId: t.id } })}
                  style={[styles.ticketCard, unread > 0 && styles.ticketCardUnread]}
                >
                  <View style={styles.ticketTopRow}>
                    <AppText variant="caption" weight="bold" color={PRIMARY_PINK} numberOfLines={1} style={{ flex: 1 }}>
                      #{t.ticketCode || t.id}
                    </AppText>
                    <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                      <AppText variant="tiny" weight="bold" color={badge.fg}>
                        {badge.label}
                      </AppText>
                    </View>
                  </View>

                  <AppText variant="body" weight="bold" color={TEXT_DARK} style={{ marginTop: 6 }} numberOfLines={1}>
                    {t.category}
                  </AppText>
                  <AppText variant="caption" color={TEXT_MUTED} style={{ marginTop: 3 }} numberOfLines={2}>
                    {t.lastReplyPreview
                      ? `${t.lastReplyPreview.sender === 'SUPPORT' ? 'Macra Care: ' : 'You: '}${t.lastReplyPreview.text}`
                      : t.description}
                  </AppText>

                  <View style={styles.ticketFooterRow}>
                    <AppText variant="tiny" color={TEXT_MUTED}>
                      {fmtShortDate(t.lastActivityAt || t.updatedAt || t.createdAt)}
                      {t.orderId ? ` • Order linked` : ''}
                    </AppText>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      {unread > 0 ? (
                        <View style={styles.unreadPill}>
                          <AppText variant="tiny" weight="bold" color="#FFFFFF">
                            {unread} new
                          </AppText>
                        </View>
                      ) : null}
                      <AppIcon name="chevron-right" size={16} color={TEXT_MUTED} />
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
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
    height: 52,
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
  filterWrap: { paddingHorizontal: 16, paddingBottom: 10 },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  filterChipActive: {
    backgroundColor: PRIMARY_PINK,
    borderColor: PRIMARY_PINK,
  },
  scrollContent: { paddingHorizontal: 16, paddingTop: 4 },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    marginTop: 20,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: SOFT_PINK,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  raiseBtn: {
    backgroundColor: PRIMARY_PINK,
    borderRadius: 14,
    paddingHorizontal: 24,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  ticketCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  ticketCardUnread: {
    borderColor: PRIMARY_PINK,
    backgroundColor: '#FFFCFD',
  },
  ticketTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  ticketFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F5EDF1',
  },
  unreadPill: {
    backgroundColor: PRIMARY_PINK,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
});
