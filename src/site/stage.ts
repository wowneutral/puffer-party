// What the page and the scene tell each other. Plain mutable state read every frame.
export type Cmd = { type: 'key'; ch: string } | { type: 'puff'; big?: boolean };

export const stage = {
  go: false,
  opened: false,
  onOpened: null as null | (() => void),
  /** Where the scroll is among the stops, raw and with the camera's weight on it. */
  raw: 0,
  f: 0,
  stops: [] as { a: number; b: number }[],
  read: 0.5,
  cmds: [] as Cmd[],
  shake: 0,
  over: false,
  wake: 0,
  dirty: 0,
  /** Idle motion (the puffer breathing) can be paused from the page. */
  paused: false,
  /** How many times the puffer has gone off. */
  puffs: 0,
  onPuff: null as null | (() => void),
};

export function resetStage() {
  stage.go = false; stage.opened = false; stage.raw = 0; stage.f = 0; stage.stops = [];
  stage.cmds = []; stage.shake = 0; stage.over = false; stage.wake = 180; stage.dirty = 4;
}
