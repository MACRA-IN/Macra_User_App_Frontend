/**
 * Macra Food — Ticket Details & Two-Way Conversation Screen
 * - Shows original complaint, order link, status badge & photo attachments
 * - Displays ONLY customer-visible messages (Admin INTERNAL notes are strictly filtered server-side)
 * - Two-way replies with keyboard-safe composer & image attachments
 * - Real-time refresh via Socket.IO (when available) + AppState foreground + pull-to-refresh
 * - Post-ticket WhatsApp Support (wa.me/918309180145) & Email Support (support@macra.in)
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Image,
  Modal,
  Alert,
  Linking,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  RefreshControl,
  AppState,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { AppText, AppIcon } from '../components';
import ENV from '../config/env';
import supportRepository from '../repositories/supportRepository';
import useCustomerStore from '../store/useCustomerStore';
import { getTicketStatusBadge } from './my-tickets';
import { fontMetrics } from '../theme/typography';

const PRIMARY_PINK = '#FF2D8D';
const BG_SNOW = '#FFF6FA';
const PASTEL_PINK = '#FFD7E9';
const SOFT_PINK = '#FFF0F6';
const TEXT_DARK = '#1F1F1F';
const TEXT_MUTED = '#6B5A63';
const BORDER_COLOR = '#EFE3E9';

const WHATSAPP_INTL = '918309180145';
const SUPPORT_EMAIL = ENV.supportEmail;

function fmtDateTime(val) {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function fmtTime(val) {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
}

function resolveAttachmentUri(relativeOrAbs) {
  if (!relativeOrAbs) return '';
  if (String(relativeOrAbs).startsWith('http')) return relativeOrAbs;
  const base = String(ENV.apiUrl || '').replace(/\/+$/, '');
  return `${base}${relativeOrAbs}`;
}

function cleanDescriptionAndOrderCode(ticket) {
  const raw = String(ticket?.description || '');
  const match = raw.match(/Order:\s*#?([A-Z0-9-]+)/i);
  const orderCode = ticket?.orderCode || (match ? match[1] : null) || ticket?.orderId || null;
  const cleanDesc = raw
    .replace(/\n\nAttachments \(\d+\):\n[\s\S]*$/i, '')
    .replace(/\n\n---\nOrder:\s*#?[^\n]+(?:\n[^\n]+)*/i, '')
    .trim();
  return { orderCode, cleanDesc };
}

export default function TicketDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const { authToken } = useCustomerStore();

  const ticketId = String(params.ticketId || '');
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [pendingAttachments, setPendingAttachments] = useState([]);
  const [failedMsg, setFailedMsg] = useState(null);
  const [previewUri, setPreviewUri] = useState(null);

  const loadTicket = useCallback(async ({ silent = false } = {}) => {
    if (!ticketId) return;
    if (!silent) setLoading(true);
    setErrorMsg('');
    try {
      const data = await supportRepository.getTicket(ticketId);
      if (data) setTicket(data);
    } catch (err) {
      setErrorMsg(err?.message || 'Could not load ticket details.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [ticketId]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  // Fallback refresh when returning to foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') loadTicket({ silent: true });
    });
    return () => sub.remove();
  }, [loadTicket]);

  // Real-time refresh via Socket.IO if available
  useEffect(() => {
    if (!ticketId || !authToken) return;
    let socket = null;
    try {
      const { io } = require('socket.io-client');
      const base = String(ENV.apiUrl || '').replace(/\/+$/, '');
      socket = io(base, {
        auth: { token: authToken },
        transports: ['websocket', 'polling'],
        reconnection: true,
      });
      socket.on('support:message', (evt) => {
        if (!evt || evt.ticketId === ticketId || evt.ticketCode === ticket?.ticketCode) {
          loadTicket({ silent: true });
        }
      });
      socket.on('support:status', (evt) => {
        if (!evt || evt.ticketId === ticketId || evt.ticketCode === ticket?.ticketCode) {
          loadTicket({ silent: true });
        }
      });
    } catch {
      // Fallback polling/foreground refresh remains active
    }
    return () => {
      if (socket) socket.disconnect();
    };
  }, [ticketId, authToken, ticket?.ticketCode, loadTicket]);

  const handleAttachInReply = async () => {
    if (pendingAttachments.length >= 3) {
      Alert.alert('Limit Reached', 'You can attach up to 3 photos per reply.');
      return;
    }
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.75,
        allowsMultipleSelection: false,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const asset = res.assets[0];
      const uploaded = await supportRepository.uploadAttachment({
        uri: asset.uri,
        name: asset.fileName || `reply_${Date.now()}.jpg`,
        mimeType: asset.mimeType || 'image/jpeg',
        file: asset.file || null,
      });
      if (uploaded?.url) {
        setPendingAttachments((prev) => [...prev, { localUri: asset.uri, url: uploaded.url }]);
      }
    } catch (err) {
      Alert.alert('Upload Failed', err?.message || 'Could not upload photo.');
    }
  };

  const handleSend = async (overrideText = null, overrideUrls = null) => {
    const txt = (overrideText ?? replyText).trim();
    const urls = overrideUrls ?? pendingAttachments.map((a) => a.url);
    if (!txt || sending || !ticket) return;

    setSending(true);
    setFailedMsg(null);
    try {
      const res = await supportRepository.replyToTicket(ticket.id, txt, urls);
      if (res?.success && res?.ticket) {
        setTicket(res.ticket);
        if (!overrideText) {
          setReplyText('');
          setPendingAttachments([]);
        }
        setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150);
      } else {
        setFailedMsg({ text: txt, urls, error: res?.error || 'Could not send message.' });
      }
    } catch (err) {
      setFailedMsg({ text: txt, urls, error: err?.message || 'Network error.' });
    } finally {
      setSending(false);
    }
  };

  const handleWhatsAppSupport = async () => {
    if (!ticket) return;
    const { orderCode, cleanDesc } = cleanDescriptionAndOrderCode(ticket);
    const lines = [
      'Hello Macra Care,',
      'I need assistance regarding my existing support ticket.',
      '',
      `Ticket ID: ${ticket.ticketCode || ticket.id}`,
      ...(orderCode ? [`Order ID: #${String(orderCode).replace(/^#/, '')}`] : []),
      `Issue: ${ticket.category}`,
      `Description: ${cleanDesc}`,
      `Ticket Status: ${getTicketStatusBadge(ticket.status).label}`,
      '',
      'Please help me with this issue.',
      'Thank you.',
    ];
    const encoded = encodeURIComponent(lines.join('\n'));
    const url = `https://wa.me/${WHATSAPP_INTL}?text=${encoded}`;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('WhatsApp Unavailable', `Please message Macra Care on WhatsApp: +91 8309180145\nTicket: ${ticket.ticketCode || ticket.id}`);
    }
  };

  const handleEmailSupport = async () => {
    if (!ticket) return;
    const { orderCode, cleanDesc } = cleanDescriptionAndOrderCode(ticket);
    const subject = encodeURIComponent(`Macra Support - ${ticket.ticketCode || ticket.id} - ${ticket.category}`);
    const bodyLines = [
      'Hello Macra Care,',
      'I am contacting you regarding my existing support ticket.',
      '',
      `Ticket ID: ${ticket.ticketCode || ticket.id}`,
      ...(orderCode ? [`Order ID: #${String(orderCode).replace(/^#/, '')}`] : []),
      `Issue Category: ${ticket.category}`,
      `Issue Description: ${cleanDesc}`,
      `Ticket Status: ${getTicketStatusBadge(ticket.status).label}`,
      '',
      'Please assist me with this request.',
      'Thank you.',
    ];
    const url = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
    try {
      const canOpen = await Linking.canOpenURL(url);
      if (!canOpen) {
        Alert.alert('Email App Unavailable', `Email: ${SUPPORT_EMAIL}\nTicket: ${ticket.ticketCode || ticket.id}`);
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert('Email App Unavailable', `Email: ${SUPPORT_EMAIL}\nTicket: ${ticket.ticketCode || ticket.id}`);
    }
  };

  const badge = getTicketStatusBadge(ticket?.status);
  const isClosed = String(ticket?.status || '').toUpperCase() === 'CLOSED';
  const messages = Array.isArray(ticket?.messages) ? ticket.messages : [];

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/my-tickets'))}
          style={styles.backBtn}
          hitSlop={10}
          accessibilityLabel="Go back"
        >
          <AppIcon name="arrow-left" size={20} color={TEXT_DARK} />
        </Pressable>
        <View style={styles.headerTitleOverlay} pointerEvents="none">
          <AppText variant="body" weight="bold" color={TEXT_DARK} align="center" numberOfLines={1}>
            {ticket ? `#${ticket.ticketCode || ticket.id}` : 'Ticket Details'}
          </AppText>
        </View>
        <View style={styles.headerSpacer}>
          {ticket ? (
            <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
              <AppText variant="tiny" weight="bold" color={badge.fg}>
                {badge.label}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 4 : 0}
      >
        {loading && !ticket ? (
          <View style={styles.center}>
            <ActivityIndicator color={PRIMARY_PINK} />
          </View>
        ) : errorMsg && !ticket ? (
          <View style={styles.center}>
            <AppText variant="body" color="#DC2626" align="center">{errorMsg}</AppText>
            <Pressable onPress={() => loadTicket()} style={styles.retryBtn}>
              <AppText variant="caption" weight="bold" color="#FFFFFF">Retry</AppText>
            </Pressable>
          </View>
        ) : ticket ? (
          <>
            <ScrollView
              ref={scrollRef}
              contentContainerStyle={styles.scrollContent}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadTicket({ silent: true }); }} tintColor={PRIMARY_PINK} />
              }
            >
              {/* Summary Card */}
              <View style={styles.summaryCard}>
                <AppText variant="caption" weight="bold" color={PRIMARY_PINK}>
                  {ticket.category}
                </AppText>
                <AppText variant="body" color={TEXT_DARK} style={{ marginTop: 6 }}>
                  {ticket.description}
                </AppText>
                <View style={styles.metaLine}>
                  <AppText variant="tiny" color={TEXT_MUTED}>
                    Raised: {fmtDateTime(ticket.createdAt)}
                  </AppText>
                  {ticket.orderId ? (
                    <Pressable onPress={() => router.push({ pathname: '/order-details', params: { orderId: ticket.orderId } })}>
                      <AppText variant="tiny" weight="bold" color={PRIMARY_PINK}>
                        View Order →
                      </AppText>
                    </Pressable>
                  ) : null}
                </View>

                {Array.isArray(ticket.attachments) && ticket.attachments.length > 0 ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.attachRow}>
                    {ticket.attachments.map((url, idx) => {
                      const fullUri = resolveAttachmentUri(url);
                      return (
                        <Pressable key={url + idx} onPress={() => setPreviewUri(fullUri)} style={styles.attachThumb}>
                          <Image source={{ uri: fullUri }} style={styles.attachImg} />
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                ) : null}

                {/* Post-Ticket Contact Actions (WhatsApp + Email ONLY after ticket creation) */}
                <View style={styles.contactRow}>
                  <Pressable onPress={handleWhatsAppSupport} style={styles.waBtn}>
                    <AppIcon name="message-square" size={15} color="#15803D" />
                    <AppText variant="caption" weight="bold" color="#15803D" style={{ marginLeft: 6 }}>
                      WhatsApp Support
                    </AppText>
                  </Pressable>
                  <Pressable onPress={handleEmailSupport} style={styles.emailBtn}>
                    <AppIcon name="mail" size={15} color={PRIMARY_PINK} />
                    <AppText variant="caption" weight="bold" color={PRIMARY_PINK} style={{ marginLeft: 6 }}>
                      Email Support
                    </AppText>
                  </Pressable>
                </View>
              </View>

              {/* Conversation Thread */}
              <AppText variant="caption" weight="bold" color={TEXT_MUTED} style={styles.threadLabel}>
                CONVERSATION
              </AppText>

              {messages.length === 0 ? (
                <View style={styles.noRepliesBox}>
                  <AppText variant="caption" color={TEXT_MUTED} align="center">
                    Our Macra Care team will respond here soon. You can also add a follow-up message below.
                  </AppText>
                </View>
              ) : (
                <View style={{ gap: 10 }}>
                  {messages.map((m) => {
                    const isCustomer = m.sender === 'CUSTOMER';
                    return (
                      <View
                        key={m.id}
                        style={[styles.bubbleWrap, isCustomer ? styles.bubbleRight : styles.bubbleLeft]}
                      >
                        {!isCustomer ? (
                          <AppText variant="tiny" weight="bold" color={PRIMARY_PINK} style={{ marginBottom: 3 }}>
                            Macra Care
                          </AppText>
                        ) : null}
                        <View style={[styles.bubble, isCustomer ? styles.customerBubble : styles.agentBubble]}>
                          <AppText variant="body" color={isCustomer ? '#FFFFFF' : TEXT_DARK}>
                            {m.text}
                          </AppText>
                          {Array.isArray(m.attachments) && m.attachments.length > 0 ? (
                            <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                              {m.attachments.map((u, idx) => (
                                <Pressable key={u + idx} onPress={() => setPreviewUri(resolveAttachmentUri(u))}>
                                  <Image source={{ uri: resolveAttachmentUri(u) }} style={styles.msgAttachImg} />
                                </Pressable>
                              ))}
                            </View>
                          ) : null}
                          <AppText
                            variant="tiny"
                            color={isCustomer ? 'rgba(255,255,255,0.8)' : TEXT_MUTED}
                            style={{ marginTop: 4, alignSelf: 'flex-end' }}
                          >
                            {fmtTime(m.createdAt)}
                          </AppText>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}

              {failedMsg ? (
                <Pressable
                  onPress={() => handleSend(failedMsg.text, failedMsg.urls)}
                  style={styles.failedBanner}
                >
                  <AppIcon name="alert" size={14} color="#DC2626" />
                  <AppText variant="caption" color="#DC2626" style={{ flex: 1, marginLeft: 6 }}>
                    Failed to send: "{failedMsg.text.slice(0, 40)}". Tap to retry.
                  </AppText>
                </Pressable>
              ) : null}
            </ScrollView>

            {/* Keyboard-safe Message Composer */}
            {!isClosed ? (
              <View style={[styles.composerWrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
                {pendingAttachments.length > 0 ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 8 }}>
                    {pendingAttachments.map((a, i) => (
                      <View key={a.url + i} style={styles.pendingChip}>
                        <Image source={{ uri: a.localUri }} style={styles.pendingThumb} />
                        <Pressable
                          onPress={() => setPendingAttachments((prev) => prev.filter((_, idx) => idx !== i))}
                          style={styles.pendingRemove}
                        >
                          <AppIcon name="x" size={10} color="#FFFFFF" />
                        </Pressable>
                      </View>
                    ))}
                  </ScrollView>
                ) : null}
                <View style={styles.composerRow}>
                  <Pressable onPress={handleAttachInReply} style={styles.attachBtn} hitSlop={6}>
                    <AppIcon name="camera" size={20} color={PRIMARY_PINK} />
                  </Pressable>
                  <TextInput
                    value={replyText}
                    onChangeText={setReplyText}
                    placeholder="Write a message..."
                    placeholderTextColor="#9A8C93"
                    style={styles.composerInput}
                    multiline
                    maxLength={2000}
                  />
                  <Pressable
                    onPress={() => handleSend()}
                    disabled={sending || !replyText.trim()}
                    style={[styles.sendBtn, (!replyText.trim() || sending) && { opacity: 0.45 }]}
                  >
                    {sending ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <AppIcon name="send" size={17} color="#FFFFFF" />
                    )}
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={[styles.closedBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
                <AppText variant="caption" color={TEXT_MUTED} align="center">
                  This ticket is closed. Raise a new ticket if you need further help.
                </AppText>
              </View>
            )}
          </>
        ) : null}
      </KeyboardAvoidingView>

      {/* Fullscreen Image Preview */}
      <Modal visible={Boolean(previewUri)} transparent animationType="fade" onRequestClose={() => setPreviewUri(null)}>
        <Pressable style={styles.previewBackdrop} onPress={() => setPreviewUri(null)}>
          {previewUri ? <Image source={{ uri: previewUri }} style={styles.previewFull} resizeMode="contain" /> : null}
          <Pressable onPress={() => setPreviewUri(null)} style={styles.previewClose}>
            <AppIcon name="x" size={22} color="#FFFFFF" />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BG_SNOW },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    height: 52,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
    backgroundColor: '#FFFFFF',
  },
  backBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  headerTitleOverlay: { position: 'absolute', left: 96, right: 96, alignItems: 'center' },
  headerSpacer: { minWidth: 38, alignItems: 'flex-end' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  scrollContent: { padding: 14, paddingBottom: 24 },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    marginBottom: 14,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  attachRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  attachThumb: { width: 64, height: 64, borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: BORDER_COLOR },
  attachImg: { width: '100%', height: '100%' },
  contactRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F5EDF1',
  },
  waBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DCFCE7',
    borderRadius: 10,
    paddingVertical: 9,
  },
  emailBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SOFT_PINK,
    borderRadius: 10,
    paddingVertical: 9,
  },
  threadLabel: { letterSpacing: 0.7, marginBottom: 10, paddingHorizontal: 2 },
  noRepliesBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  bubbleWrap: { maxWidth: '84%' },
  bubbleRight: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  bubbleLeft: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  bubble: { borderRadius: 16, paddingHorizontal: 13, paddingVertical: 10 },
  customerBubble: { backgroundColor: PRIMARY_PINK, borderBottomRightRadius: 4 },
  agentBubble: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: PASTEL_PINK,
    borderBottomLeftRadius: 4,
  },
  msgAttachImg: { width: 56, height: 56, borderRadius: 8 },
  failedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
  },
  composerWrap: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: BORDER_COLOR,
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  composerRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  attachBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: SOFT_PINK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerInput: {
    flex: 1,
    maxHeight: 100,
    minHeight: 40,
    backgroundColor: BG_SNOW,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    ...fontMetrics('callout'),
    color: TEXT_DARK,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: PRIMARY_PINK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingChip: { width: 50, height: 50, borderRadius: 8, overflow: 'hidden', position: 'relative' },
  pendingThumb: { width: '100%', height: '100%' },
  pendingRemove: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closedBar: {
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderTopColor: BORDER_COLOR,
    padding: 12,
  },
  retryBtn: {
    backgroundColor: PRIMARY_PINK,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 12,
  },
  previewBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center' },
  previewFull: { width: '92%', height: '78%' },
  previewClose: {
    position: 'absolute',
    top: 48,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
