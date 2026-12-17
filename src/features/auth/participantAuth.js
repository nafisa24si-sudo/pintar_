export const participantSessionStorageKey = 'pintar-session'

export function getParticipantForSession(participants, session) {
  if (session?.role !== 'participant' || typeof session.participantId !== 'string') return null
  return participants.find((participant) => participant.id === session.participantId) || null
}
