/**
 * useLocation Hook
 * Encapsulates high-accuracy GPS coordinates, permission checks, and reverse-geocoding.
 */

import { useState, useCallback, useEffect } from 'react';
import realTimeLocationService from '../services/location/realTimeLocationService';
import kitchenRepository from '../repositories/kitchenRepository';

export function useLocation(autoFetch = false) {
  const [coords, setCoords] = useState(null);
  const [address, setAddress] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [permissionStatus, setPermissionStatus] = useState('undetermined');
  const [isServiceable, setIsServiceable] = useState(true);
  const [assignedZone, setAssignedZone] = useState(null);

  const fetchLocation = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const perm = await realTimeLocationService.requestPermissions();
      setPermissionStatus(perm.status);

      if (!perm.granted) {
        setError('Location permission denied or GPS services are disabled.');
        return null;
      }

      const res = await realTimeLocationService.getCurrentPosition();
      if (res.success && res.coords) {
        setCoords(res.coords);
        setAddress(res.address);

        // Check delivery kitchen coverage
        const zoneCheck = await kitchenRepository.assignKitchen({
          latitude: res.coords.latitude,
          longitude: res.coords.longitude,
        });
        setIsServiceable(zoneCheck.isServiceable);
        setAssignedZone(zoneCheck.assignedKitchen || null);

        return {
          coords: res.coords,
          address: res.address,
          formattedAddress: res.formattedAddress,
          isServiceable: zoneCheck.isServiceable,
          zone: zoneCheck.assignedKitchen,
        };
      } else {
        setError(res.message || 'Unable to acquire location.');
        return null;
      }
    } catch (err) {
      setError(err?.message || 'Location error.');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (autoFetch) {
      fetchLocation();
    }
  }, [autoFetch, fetchLocation]);

  return {
    coords,
    address,
    loading,
    error,
    permissionStatus,
    isServiceable,
    assignedZone,
    fetchLocation,
  };
}

export default useLocation;

