const PLAYER_ID_KEY = 'trap_the_mouse_player_id';

export function getOrCreatePlayerId(): string {
  let id = sessionStorage.getItem(PLAYER_ID_KEY);
  if (!id) {
    id = `player-${crypto.randomUUID().slice(0, 8)}`;
    sessionStorage.setItem(PLAYER_ID_KEY, id);
  }
  return id;
}
