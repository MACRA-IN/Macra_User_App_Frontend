/**
 * Shows the newest live in-app campaign (created in the admin console under Campaigns,
 * channel "In-app popup"). Views, taps and dismissals are reported so the admin console
 * shows real engagement. A dismissed campaign is not shown to this customer again.
 */
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../theme';
import ENV from '../../config/env';
import promotionsService from '../../services/api/promotionsService';
import useCustomerStore from '../../store/useCustomerStore';
import AppText from './AppText';
import AppIcon from './AppIcon';

const shownThisSession = new Set();

export default function CampaignPopup() {
  const router = useRouter();
  const isAuthenticated = useCustomerStore((state) => state.isAuthenticated);
  const [campaign, setCampaign] = useState(null);

  useEffect(() => {
    if (ENV.useMocks || !isAuthenticated) return undefined;
    let cancelled = false;
    promotionsService
      .getActiveCampaigns()
      .then((campaigns) => {
        const next = campaigns.find((c) => !shownThisSession.has(c.id));
        if (cancelled || !next) return;
        shownThisSession.add(next.id);
        setCampaign(next);
        promotionsService.recordCampaignEvent(next.id, 'OPENED').catch(() => {});
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  if (!campaign) return null;

  const close = () => {
    promotionsService.recordCampaignEvent(campaign.id, 'DISMISSED').catch(() => {});
    setCampaign(null);
  };

  const act = () => {
    promotionsService.recordCampaignEvent(campaign.id, 'CLICKED').catch(() => {});
    setCampaign(null);
    if (campaign.couponCode) router.push('/coupon');
    else if (campaign.deepLink) router.push(campaign.deepLink);
  };

  return (
    <Modal transparent animationType="fade" visible onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityRole="alert">
          <Pressable onPress={close} hitSlop={10} style={styles.close} accessibilityLabel="Close">
            <AppIcon name="x" size={18} color={colors.primary} />
          </Pressable>
          <AppText variant="h3" weight="heavy" color={colors.primary}>
            {campaign.title}
          </AppText>
          <AppText variant="body" color="#3F4A43" style={{ marginTop: 8 }}>
            {campaign.message}
          </AppText>
          {campaign.couponCode ? (
            <View style={styles.code}>
              <AppText variant="caption" color="#59675E">Use code</AppText>
              <AppText variant="body" weight="heavy" color={colors.primary}>{campaign.couponCode}</AppText>
            </View>
          ) : null}
          {campaign.couponCode || campaign.deepLink ? (
            <Pressable onPress={act} style={styles.cta} accessibilityRole="button">
              <AppText variant="body" weight="heavy" color="#FFFFFF">
                {campaign.couponCode ? 'Apply at checkout' : 'Take a look'}
              </AppText>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 420, backgroundColor: '#FFFFFF', borderRadius: 20, padding: 22 },
  close: { position: 'absolute', top: 14, right: 14, zIndex: 1 },
  code: { marginTop: 14, padding: 12, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.primary, alignItems: 'center' },
  cta: { marginTop: 16, backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
});
