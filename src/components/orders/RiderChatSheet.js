import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList,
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
import orderService from '../../services/api/orderService';
import {
  joinOrderRoom,
  onOrderSocketReconnect,
  subscribeOrderSocket,
  subscribeSocketStatus,
} from '../../services/socket/orderSocketService';
import AppIcon from '../common/AppIcon';
import AppText from '../common/AppText';
import { fontMetrics } from '../../theme/typography';

const QUICK_INSTRUCTIONS = [
  'Please ring the bell once',
  'Call upon arrival',
  'Do not honk',
  'Hand over to security',
  'Please leave at the door',
];

function nextClientMessageId() {
  return `cust-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function mergeChatMessage(list = [], incoming) {
  if (!incoming) return list;
  const idx = list.findIndex(
    (m) =>
      m.id === incoming.id ||
      (incoming.clientMessageId && m.clientMessageId === incoming.clientMessageId)
  );
  if (idx >= 0) {
    const copy = [...list];
    copy[idx] = { ...copy[idx], ...incoming };
    return copy;
  }
  return [...list, incoming];
}

export default function RiderChatSheet({
  visible,
  order,
  riderAssigned = false,
  riderName,
  riderSubtitle,
  onCallRider,
  onClose,
}) {
  const insets = useSafeAreaInsets();
  const listRef = useRef(null);

  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [nextBefore, setNextBefore] = useState(null);
  const [loadingInitial, setLoadingInitial] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [socketState, setSocketState] = useState('disconnected');
  const [chatMeta, setChatMeta] = useState({ open: false, reasonMessage: '' });
  const [inputText, setInputText] = useState('');
  const [loadError, setLoadError] = useState('');

  const isTerminal =
    order?.status === 'DELIVERED' ||
    order?.status === 'CANCELLED' ||
    order?.status === 'DELIVERY_FAILED';
  const hasRider = Boolean(
    riderAssigned ||
      order?.riderName ||
      order?.deliveryTask?.riderName ||
      order?.deliveryTask?.riderId
  );
  const canSend = Boolean(!isTerminal && (chatMeta.open || hasRider));

  const fetchChatHistory = async (showSpinner = false) => {
    if (!order?.id) {
      setLoadingInitial(false);
      return;
    }
    if (showSpinner) setLoadingInitial(true);
    setLoadError('');
    try {
      const res = await orderService.getRiderChat(order.id, { limit: 40 });
      const data = res?.chat;
      if (data) {
        setChatMeta({
          open: Boolean(data.open && !isTerminal),
          reasonMessage: data.reasonMessage || '',
        });
        setMessages(Array.isArray(data.messages) ? data.messages : []);
        setHasMore(Boolean(data.hasMore));
        setNextBefore(data.nextBefore ?? null);
      } else {
        setChatMeta({ open: Boolean(!isTerminal && hasRider), reasonMessage: '' });
      }
    } catch (err) {
      setChatMeta({ open: false, reasonMessage: '' });
      setLoadError(err?.message || 'Could not load messages.');
    } finally {
      setLoadingInitial(false);
    }
  };

  useEffect(() => {
    if (!visible || !order?.id) {
      setLoadingInitial(false);
      return undefined;
    }
    joinOrderRoom(order.id);
    fetchChatHistory(messages.length === 0);

    const unsubStatus = subscribeSocketStatus(setSocketState);
    const unsubMsg = subscribeOrderSocket('chat:message', (evt) => {
      if (!evt?.message || (evt.orderId && String(evt.orderId) !== String(order.id))) return;
      setMessages((prev) => mergeChatMessage(prev, evt.message));
      setTimeout(() => listRef.current?.scrollToEnd?.({ animated: true }), 50);
    });
    const unsubReconnect = onOrderSocketReconnect(() => {
      fetchChatHistory(false);
    });

    return () => {
      setLoadingInitial(false);
      unsubStatus();
      unsubMsg();
      unsubReconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, order?.id, order?.status, hasRider]);

  const handleLoadOlder = async () => {
    if (!order?.id || !nextBefore || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const res = await orderService.getRiderChat(order.id, { limit: 30, before: nextBefore });
      const data = res?.chat;
      if (data?.messages?.length) {
        setMessages((prev) => [...data.messages, ...prev]);
        setHasMore(Boolean(data.hasMore));
        setNextBefore(data.nextBefore ?? null);
      }
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleSend = async (overrideText = null, retryMsg = null) => {
    if (!order?.id || !canSend) return;
    const text = String(retryMsg?.text || overrideText || inputText).trim();
    if (!text) return;

    const clientMessageId = retryMsg?.clientMessageId || nextClientMessageId();
    const optimistic = {
      id: clientMessageId,
      clientMessageId,
      from: 'me',
      text,
      status: 'sending',
      createdAt: new Date().toISOString(),
    };

    if (!retryMsg && !overrideText) setInputText('');
    setMessages((prev) => mergeChatMessage(prev, optimistic));
    setTimeout(() => listRef.current?.scrollToEnd?.({ animated: true }), 30);

    try {
      const res = await orderService.sendRiderMessage(order.id, text, clientMessageId);
      const ackMsg = res?.message;
      if (ackMsg) {
        setMessages((prev) =>
          mergeChatMessage(prev, {
            ...ackMsg,
            clientMessageId,
            status: ackMsg.status || 'sent',
          })
        );
      } else {
        setMessages((prev) =>
          prev.map((m) => (m.clientMessageId === clientMessageId ? { ...m, status: 'sent' } : m))
        );
      }
    } catch (err) {
      setMessages((prev) =>
        prev.map((m) =>
          m.clientMessageId === clientMessageId
            ? { ...m, status: 'failed', error: err?.message }
            : m
        )
      );
    }
  };

  const disabledReason =
    chatMeta.reasonMessage ||
    (isTerminal
      ? 'This delivery has finished, so messaging is now closed.'
      : 'You can message your rider once a delivery partner is assigned.');

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom + 12, 20) }]}>
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <AppText variant="h3" weight="heavy" color="#111827">
                {riderName || 'Delivery Partner'}
              </AppText>
              <AppText variant="tiny" color="#64748B" numberOfLines={1}>
                {riderSubtitle || 'Live order chat'} · {socketState === 'connected' ? 'Live' : 'Syncing'}
              </AppText>
            </View>
            <Pressable onPress={onCallRider} style={styles.iconBtn} hitSlop={8}>
              <AppIcon name="phone" size={16} color={colors.primary} />
            </Pressable>
            <Pressable onPress={onClose} style={styles.iconBtn} hitSlop={8}>
              <AppIcon name="x" size={18} color="#475569" />
            </Pressable>
          </View>

          {/* Messages */}
          {loadingInitial ? (
            <View style={styles.centerState}>
              <AppText variant="caption" color="#64748B">Loading conversation...</AppText>
            </View>
          ) : loadError ? (
            <View style={styles.centerState}>
              <AppText variant="caption" color="#DC2626" style={{ marginBottom: 8 }}>
                {loadError}
              </AppText>
              <Pressable onPress={() => fetchChatHistory(true)} style={styles.retryPill}>
                <AppText variant="tiny" weight="bold" color={colors.primary}>Retry</AppText>
              </Pressable>
            </View>
          ) : (
            <FlatList
              ref={listRef}
              style={styles.list}
              data={messages}
              keyExtractor={(item, idx) => item.id || item.clientMessageId || String(idx)}
              keyboardShouldPersistTaps="handled"
              ListHeaderComponent={
                hasMore ? (
                  <Pressable onPress={handleLoadOlder} disabled={loadingOlder} style={styles.olderBtn}>
                    <AppText variant="tiny" weight="bold" color="#475569">
                      {loadingOlder ? 'Loading older...' : 'Load older messages'}
                    </AppText>
                  </Pressable>
                ) : null
              }
              ListEmptyComponent={
                <View style={styles.centerState}>
                  <AppText variant="caption" color="#64748B" align="center">
                    {canSend
                      ? 'Send quick drop-off instructions or message your rider.'
                      : disabledReason}
                  </AppText>
                </View>
              }
              renderItem={({ item }) => {
                const isMe = item.from === 'me';
                const failed = item.status === 'failed';
                const statusLabel =
                  item.status === 'sending'
                    ? 'Sending...'
                    : failed
                    ? 'Failed · Tap to retry'
                    : item.status === 'read'
                    ? 'Read'
                    : item.status === 'delivered'
                    ? 'Delivered'
                    : isMe
                    ? 'Sent'
                    : '';
                return (
                  <Pressable
                    disabled={!failed}
                    onPress={() => failed && handleSend(item.text, item)}
                    style={[styles.bubbleRow, isMe ? styles.rowMe : styles.rowThem]}
                  >
                    <View
                      style={[
                        styles.bubble,
                        isMe ? styles.bubbleMe : styles.bubbleThem,
                        failed && styles.bubbleFailed,
                      ]}
                    >
                      <AppText variant="bodySmall" color={isMe ? '#FFFFFF' : '#111827'}>
                        {item.text}
                      </AppText>
                      <AppText
                        variant="tiny"
                        color={isMe ? 'rgba(255,255,255,0.82)' : '#64748B'}
                        style={{ marginTop: 3 }}
                      >
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleTimeString([], {
                              hour: 'numeric',
                              minute: '2-digit',
                            })
                          : ''}
                        {statusLabel ? ` · ${statusLabel}` : ''}
                      </AppText>
                    </View>
                  </Pressable>
                );
              }}
            />
          )}

          {/* Availability Notice or Quick Instructions */}
          {!canSend ? (
            <View style={styles.disabledBanner}>
              <AppIcon name="info" size={14} color="#64748B" />
              <AppText variant="caption" color="#475569" style={{ marginLeft: 8, flex: 1 }}>
                {disabledReason}
              </AppText>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {QUICK_INSTRUCTIONS.map((chip) => (
                <Pressable
                  key={chip}
                  onPress={() => handleSend(chip)}
                  style={styles.quickChip}
                >
                  <AppText variant="tiny" weight="bold" color={colors.primary}>
                    {chip}
                  </AppText>
                </Pressable>
              ))}
            </ScrollView>
          )}

          {/* Composer */}
          <View style={styles.composerRow}>
            <TextInput
              style={[styles.input, !canSend && styles.inputDisabled]}
              placeholder={canSend ? 'Type delivery instructions...' : 'Messaging unavailable right now'}
              placeholderTextColor="#94A3B8"
              editable={canSend}
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={() => handleSend()}
              returnKeyType="send"
              maxLength={400}
            />
            <Pressable
              onPress={() => handleSend()}
              disabled={!canSend || !inputText.trim()}
              style={[
                styles.sendBtn,
                (!canSend || !inputText.trim()) && styles.sendBtnDisabled,
              ]}
            >
              <AppIcon name="send" size={16} color="#FFFFFF" />
            </Pressable>
          </View>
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
    paddingHorizontal: 18,
    paddingTop: 10,
    maxHeight: '84%',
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
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    minHeight: 190,
    maxHeight: 320,
    marginVertical: 10,
  },
  centerState: {
    minHeight: 140,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  retryPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#FFF1F6',
  },
  olderBtn: {
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
    marginBottom: 8,
  },
  bubbleRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  rowMe: {
    justifyContent: 'flex-end',
  },
  rowThem: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bubbleMe: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleThem: {
    backgroundColor: '#F1F5F9',
    borderBottomLeftRadius: 4,
  },
  bubbleFailed: {
    backgroundColor: '#B91C1C',
  },
  disabledBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 10,
    marginBottom: 10,
  },
  chipsRow: {
    gap: 8,
    paddingBottom: 10,
  },
  quickChip: {
    backgroundColor: '#FFF1F6',
    borderColor: '#FBCFE8',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    height: 44,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    ...fontMetrics('callout'),
    color: '#111827',
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  inputDisabled: {
    backgroundColor: '#F1F5F9',
    color: '#94A3B8',
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#CBD5E1',
  },
});
