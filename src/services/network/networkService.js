/**
 * Network Connectivity Service
 * Real-time connection monitoring supporting Wi-Fi, Ethernet, Cellular, and Offline modes.
 * Built with @react-native-community/netinfo and expo-network.
 */

import NetInfo from '@react-native-community/netinfo';
import * as Network from 'expo-network';
import { Platform } from 'react-native';

class NetworkService {
  constructor() {
    this.isConnected = true;
    this.isInternetReachable = true;
    this.connectionType = 'WIFI';
    this.listeners = new Set();
    this.unsubscribeNetInfo = null;

    this.init();
  }

  async init() {
    if (Platform.OS === 'web') {
      const online = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
      this._updateState({ isConnected: online, isInternetReachable: online, type: 'WIFI' });
      if (typeof window !== 'undefined') {
        const handleOnline = () => this._updateState({ isConnected: true, isInternetReachable: true, type: 'WIFI' });
        const handleOffline = () => this._updateState({ isConnected: false, isInternetReachable: false, type: 'NONE' });
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        this.unsubscribeNetInfo = () => {
          window.removeEventListener('online', handleOnline);
          window.removeEventListener('offline', handleOffline);
        };
      }
      return;
    }

    try {
      // Initialize state using NetInfo
      const state = await NetInfo.fetch();
      this._updateState(state);

      // Subscribe to real-time connection status updates
      this.unsubscribeNetInfo = NetInfo.addEventListener((state) => {
        this._updateState(state);
      });
    } catch (err) {
      console.warn('[NetworkService] Initialization error:', err?.message);
    }
  }

  _updateState(state) {
    const prevConnected = this.isConnected;
    this.isConnected = Boolean(state.isConnected);
    this.isInternetReachable = state.isInternetReachable !== null ? Boolean(state.isInternetReachable) : this.isConnected;
    this.connectionType = (state.type || 'UNKNOWN').toUpperCase();

    // Notify registered listeners
    this.listeners.forEach((listener) => {
      try {
        listener({
          isConnected: this.isConnected,
          isInternetReachable: this.isInternetReachable,
          type: this.connectionType,
          isWifi: this.connectionType === 'WIFI',
          isEthernet: this.connectionType === 'ETHERNET',
          isCellular: this.connectionType === 'CELLULAR',
          isOffline: !this.isConnected || !this.isInternetReachable,
        });
      } catch (e) {
        console.warn('[NetworkService] Listener error:', e);
      }
    });
  }

  /**
   * Check connection status on-demand (snapshot)
   */
  async getStatus() {
    if (Platform.OS === 'web') {
      const online = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
      return {
        isConnected: online,
        isInternetReachable: online,
        type: online ? 'WIFI' : 'NONE',
        isWifi: online,
        isEthernet: false,
        isCellular: false,
        isOffline: !online,
      };
    }

    try {
      const netInfoState = await NetInfo.fetch();
      let expoNetworkState = null;
      try {
        expoNetworkState = await Network.getNetworkStateAsync();
      } catch (_) {}

      const isConnected = Boolean(netInfoState.isConnected || expoNetworkState?.isConnected);
      const isInternetReachable = netInfoState.isInternetReachable !== false && expoNetworkState?.isInternetReachable !== false;
      const type = (netInfoState.type || expoNetworkState?.type || 'UNKNOWN').toUpperCase();

      return {
        isConnected,
        isInternetReachable,
        type,
        isWifi: type === 'WIFI',
        isEthernet: type === 'ETHERNET',
        isCellular: type === 'CELLULAR',
        isOffline: !isConnected || !isInternetReachable,
      };
    } catch (err) {
      return {
        isConnected: this.isConnected,
        isInternetReachable: this.isInternetReachable,
        type: this.connectionType,
        isWifi: this.connectionType === 'WIFI',
        isEthernet: this.connectionType === 'ETHERNET',
        isCellular: this.connectionType === 'CELLULAR',
        isOffline: !this.isConnected,
      };
    }
  }

  /**
   * Subscribe to network connection changes
   * @param {Function} callback receives { isConnected, isInternetReachable, type, isOffline }
   * @returns {Function} unsubscribe cleanup function
   */
  subscribe(callback) {
    this.listeners.add(callback);
    // Emit immediate current state
    callback({
      isConnected: this.isConnected,
      isInternetReachable: this.isInternetReachable,
      type: this.connectionType,
      isWifi: this.connectionType === 'WIFI',
      isEthernet: this.connectionType === 'ETHERNET',
      isCellular: this.connectionType === 'CELLULAR',
      isOffline: !this.isConnected || !this.isInternetReachable,
    });

    return () => {
      this.listeners.delete(callback);
    };
  }

  destroy() {
    if (this.unsubscribeNetInfo) {
      this.unsubscribeNetInfo();
      this.unsubscribeNetInfo = null;
    }
    this.listeners.clear();
  }
}

export const networkService = new NetworkService();
export default networkService;

