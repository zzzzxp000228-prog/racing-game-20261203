/** Keyboard pedal, steering, handbrake and boost sampling for each physics step. */
const DRIVE_KEYS = new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight']);

export function bindInput(onAction) {
  const held = new Set();
  window.addEventListener('keydown', event => {
    if (DRIVE_KEYS.has(event.code) && (event.code !== 'Space' || !event.target.closest?.('button'))) {
      event.preventDefault();
      held.add(event.code);
    }
    if (!event.repeat && event.code === 'Escape') onAction('pause');
    if (!event.repeat && event.code === 'KeyR') onAction('reset');
    if (!event.repeat && event.code === 'KeyM') onAction('mute');
  });
  window.addEventListener('keyup', event => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  return () => {
    const down = (...keys) => Number(keys.some(key => held.has(key)));
    return {
      throttle: down('ArrowUp','KeyW'), brake: down('ArrowDown','KeyS'),
      steer: down('ArrowRight','KeyD') - down('ArrowLeft','KeyA'),
      handbrake: !!down('Space'), boost: !!down('ShiftLeft','ShiftRight'),
    };
  };
}
