/**
 * Authenticated Order Invoice Download & Share Helper
 * - Web: fetches PDF Blob with Authorization header, opens preview tab + triggers download
 * - Android / iOS: saves PDF to cacheDirectory via expo-file-system and opens native Share/Preview sheet
 */

import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import ENV from '../../config/env';
import useCustomerStore from '../../store/useCustomerStore';

// ENV.apiUrl already ends in /api/v1 (e.g. https://api.example/api/v1). Strip it so the paths below,
// which spell out /api/v1, are not doubled (that produced /api/v1/api/v1/... and a 404).
export function getOrderApiBase(apiUrl = ENV.apiUrl) {
  return String(apiUrl || '').replace(/\/+$/, '').replace(/\/api\/v1$/, '');
}

export async function fetchOrderInvoiceMeta(orderId) {
  const { authToken } = useCustomerStore.getState();
  if (!authToken) {
    throw new Error('Please sign in to view your invoice.');
  }
  const url = `${getOrderApiBase()}/api/v1/orders/${encodeURIComponent(orderId)}/invoice`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${authToken}`,
      Accept: 'application/json',
    },
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(json?.error?.message || json?.message || `Could not load invoice (${res.status})`);
  }
  return json?.data?.invoice || json?.invoice || null;
}

export async function downloadAndOpenOrderInvoice(orderId, displayCode) {
  const { authToken } = useCustomerStore.getState();
  if (!authToken) {
    throw new Error('Please sign in to download your invoice.');
  }
  const safeOrderCode = String(displayCode || orderId).replace(/[^A-Za-z0-9_-]/g, '');
  const filename = `Macra_Invoice_${safeOrderCode}.pdf`;
  const pdfUrl = `${getOrderApiBase()}/api/v1/orders/${encodeURIComponent(orderId)}/invoice/pdf`;

  if (Platform.OS === 'web') {
    const res = await fetch(pdfUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${authToken}`,
        Accept: 'application/pdf',
      },
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      let msg = `Could not generate invoice (${res.status})`;
      try {
        const parsed = JSON.parse(text);
        msg = parsed?.error?.message || parsed?.message || msg;
      } catch {}
      throw new Error(msg);
    }
    const invoiceType = res.headers.get('X-Macra-Invoice-Type') || '';
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);

    // Open in a new tab for preview & trigger download
    if (typeof window !== 'undefined') {
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    }
    return { ok: true, filename, invoiceType };
  }

  // Native Android / iOS
  const targetUri = `${FileSystem.cacheDirectory}${filename}`;
  const downloadRes = await FileSystem.downloadAsync(pdfUrl, targetUri, {
    headers: {
      Authorization: `Bearer ${authToken}`,
      Accept: 'application/pdf',
    },
  });

  if (downloadRes.status !== 200) {
    await FileSystem.deleteAsync(targetUri, { idempotent: true }).catch(() => {});
    throw new Error(`Could not download invoice (HTTP ${downloadRes.status}).`);
  }

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(downloadRes.uri, {
      mimeType: 'application/pdf',
      dialogTitle: filename,
      UTI: 'com.adobe.pdf',
    });
  }
  return {
    ok: true,
    filename,
    uri: downloadRes.uri,
    invoiceType: downloadRes.headers?.['x-macra-invoice-type'] || downloadRes.headers?.['X-Macra-Invoice-Type'] || '',
  };
}
