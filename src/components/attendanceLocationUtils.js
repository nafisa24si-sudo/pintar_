export const ATTENDANCE_OFFICE = {
  latitude: 1.6776728,
  longitude: 101.4551129,
  radiusMeters: 50,
}

const earthRadiusMeters = 6_371_000
const toRadians = (degrees) => degrees * Math.PI / 180

export function getDistanceFromAttendanceOffice(latitude, longitude) {
  const officeLatitude = toRadians(ATTENDANCE_OFFICE.latitude)
  const participantLatitude = toRadians(latitude)
  const latitudeDifference = toRadians(latitude - ATTENDANCE_OFFICE.latitude)
  const longitudeDifference = toRadians(longitude - ATTENDANCE_OFFICE.longitude)
  const haversine = (
    Math.sin(latitudeDifference / 2) ** 2
    + Math.cos(officeLatitude) * Math.cos(participantLatitude) * Math.sin(longitudeDifference / 2) ** 2
  )
  const boundedHaversine = Math.min(1, Math.max(0, haversine))

  return 2 * earthRadiusMeters * Math.atan2(Math.sqrt(boundedHaversine), Math.sqrt(1 - boundedHaversine))
}

export function isWithinAttendanceOffice(latitude, longitude) {
  return getDistanceFromAttendanceOffice(latitude, longitude) <= ATTENDANCE_OFFICE.radiusMeters
}

export async function getCurrentAttendanceDistance() {
  if (!globalThis.isSecureContext || !globalThis.navigator?.geolocation) {
    return { ok: false, reason: 'secure-context-required' }
  }

  let position
  try {
    position = await new Promise((resolve, reject) => {
      globalThis.navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 20_000,
      })
    })
  } catch (error) {
    const reason = error?.code === 1
      ? 'permission-denied'
      : error?.code === 2
        ? 'location-unavailable'
        : error?.code === 3
          ? 'location-timeout'
          : 'location-error'
    return { ok: false, reason }
  }

  return {
    ok: true,
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracyMeters: Number.isFinite(position.coords.accuracy) ? position.coords.accuracy : null,
    distanceMeters: getDistanceFromAttendanceOffice(
      position.coords.latitude,
      position.coords.longitude,
    ),
  }
}

export function getAttendanceLocationErrorMessage(reason) {
  return ({
    'secure-context-required': 'Pemeriksaan lokasi memerlukan koneksi aman (HTTPS atau localhost).',
    'permission-denied': 'Izin lokasi ditolak. Aktifkan akses lokasi di browser.',
    'location-unavailable': 'Lokasi tidak tersedia. Aktifkan GPS dan coba lagi.',
    'location-timeout': 'Pemeriksaan lokasi terlalu lama. Coba lagi.',
    'location-error': 'Lokasi gagal diperiksa.',
  })[reason] || 'Lokasi gagal diperiksa.'
}
