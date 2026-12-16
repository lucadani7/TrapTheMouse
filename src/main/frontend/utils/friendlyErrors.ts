export function toFriendlyErrorMessage(
  err: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  const msg = raw.toLowerCase();

  if (!raw) {
    return fallback;
  }

  // Backend: "Match with ID %s does not exist."
  if (msg.includes('does not exist') || msg.includes('not found') || msg.includes('expired')) {
    return 'Room not found or the match has expired. Double-check the Room ID or create a new one.';
  }

  // Backend: "Cannot join match: game is already full, invalid, or not in MULTIPLAYER mode."
  if (msg.includes('cannot join') || msg.includes('already full') || msg.includes('not in multiplayer')) {
    return 'Unable to join this room — it is either full or the Room ID is invalid.';
  }

  // Backend: "Waiting for opponent to join..."
  if (msg.includes('waiting for opponent')) {
    return 'Waiting for your opponent to join the room before making a move.';
  }

  // Backend: "Hold on, it's not your turn yet!"
  if (msg.includes('not your turn')) {
    return "Hold on, it's your opponent's turn right now.";
  }

  // Network / server connection issues
  if (
    msg.includes('failed to fetch') ||
    msg.includes('network') ||
    msg.includes('load failed') ||
    msg.includes('timeout') ||
    msg.includes('502') ||
    msg.includes('503') ||
    msg.includes('504')
  ) {
    return 'Connection to the game server was interrupted. Check your internet connection and try again.';
  }

  // Invalid tile selection
  if (msg.includes('invalid move') || msg.includes('occupied') || msg.includes('wall')) {
    return 'You cannot move there. Please pick an empty hexagon.';
  }

  // Never leak Java/TypeScript exceptions, stack traces, or internal details
  if (
    raw.includes('Exception') ||
    raw.includes('at ') ||
    raw.includes('TypeError') ||
    raw.includes('null') ||
    raw.includes('undefined')
  ) {
    return fallback;
  }

  return fallback;
}
