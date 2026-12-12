import { dustMode } from '../src/client/components/Dust/index.tsx';

const base = { reducedMotion: false, phone: false, hidden: false, focused: true, idle: false };

describe('dustMode', () => {
  test('runs at full rate while visible, focused and in use', () => {
    expect(dustMode(base)).toBe('active');
  });

  test('turns off for reduced motion and the phone layout, whatever else holds', () => {
    expect(dustMode({ ...base, reducedMotion: true })).toBe('off');
    expect(dustMode({ ...base, phone: true, hidden: true })).toBe('off');
  });

  test('pauses in a hidden tab', () => {
    expect(dustMode({ ...base, hidden: true })).toBe('paused');
    expect(dustMode({ ...base, hidden: true, focused: false })).toBe('paused');
  });

  test('drops to the idle rate when another window has focus or nobody has touched it', () => {
    expect(dustMode({ ...base, focused: false })).toBe('idle');
    expect(dustMode({ ...base, idle: true })).toBe('idle');
  });
});
