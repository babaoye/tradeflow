// ─── Geofencing Utilities ─────────────────────────────────────────────────────

const EARTH_RADIUS_METERS = 6_371_000;

/**
 * Calculates the great-circle distance in meters between two GPS coordinates
 * using the Haversine formula.
 *
 * d = 2R * arcsin( sqrt( sin²(Δlat/2) + cos(lat1)*cos(lat2)*sin²(Δlng/2) ) )
 */
export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;

  const c = 2 * Math.asin(Math.sqrt(a));

  return EARTH_RADIUS_METERS * c;
}

/**
 * Returns true if the technician's position is within `radiusMeters` of the
 * job site coordinates.
 *
 * @param techLat      Technician latitude
 * @param techLng      Technician longitude
 * @param jobLat       Job site latitude
 * @param jobLng       Job site longitude
 * @param radiusMeters Geofence radius in meters (default: 100)
 */
export function isWithinGeofence(
  techLat: number,
  techLng: number,
  jobLat: number,
  jobLng: number,
  radiusMeters = 100
): boolean {
  return haversineDistance(techLat, techLng, jobLat, jobLng) <= radiusMeters;
}
