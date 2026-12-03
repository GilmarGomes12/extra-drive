import type { GeoLocationResult } from '../types';

export async function captureCurrentLocation(): Promise<GeoLocationResult> {
  if (!('geolocation' in navigator)) {
    throw new Error('GPS não suportado neste navegador.');
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 30000,
    });
  }).catch((err: GeolocationPositionError) => {
    if (err.code === 1) {
      throw new Error('Permissão de GPS negada. Libere a localização no navegador.');
    }
    if (err.code === 2) {
      throw new Error('Sinal de GPS indisponível no momento.');
    }
    throw new Error('Tempo esgotado ao buscar localização.');
  });

  const lat = Number(position.coords.latitude.toFixed(6));
  const lng = Number(position.coords.longitude.toFixed(6));

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=pt-BR`,
      { signal: controller.signal }
    );
    window.clearTimeout(timer);

    if (!res.ok) {
      return { lat, lng, region: null, address: null };
    }

    const data = await res.json();
    const addr = data?.address || {};
    const neighbourhood =
      addr.suburb ||
      addr.neighbourhood ||
      addr.quarter ||
      addr.city_district ||
      addr.village ||
      '';
    const city = addr.city || addr.town || addr.municipality || '';
    const road = addr.road || '';

    const region = [neighbourhood, city].filter(Boolean).join(' - ') || city || null;
    const address =
      [road, neighbourhood, city].filter(Boolean).join(', ') ||
      data?.display_name ||
      null;

    return { lat, lng, region, address };
  } catch {
    return { lat, lng, region: null, address: null };
  }
}
