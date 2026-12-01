export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export type FieldVisualState = 'default' | 'error' | 'success';

export const CONTROL_SURFACE_CLASS =
  'bg-[#05040A]/92 text-[#E8E8F0] placeholder:text-[#777484]/75 transition-all duration-150';

export function getControlRingClass(
  state: FieldVisualState,
  disabled?: boolean
): string {
  if (disabled) {
    return 'ring-1 ring-white/5 opacity-60 cursor-not-allowed';
  }
  switch (state) {
    case 'error':
      return 'ring-1 ring-[#F59E0B]/85 focus-within:ring-[#F59E0B] focus:ring-[#F59E0B]';
    case 'success':
      return 'ring-1 ring-[#34D399]/40 hover:ring-[#34D399]/60 focus-within:ring-[#A855F7] focus:ring-[#A855F7]';
    default:
      return 'ring-1 ring-white/10 hover:ring-white/20 focus-within:ring-[#A855F7] focus:ring-[#A855F7]';
  }
}

export const FLOATING_PANEL_CLASS =
  'pointer-events-auto rounded-2xl bg-[#0C0B13]/[0.98] text-[#E8E8F0] ring-1 ring-white/14 shadow-[0_22px_60px_rgba(0,0,0,0.88),0_0_0_1px_rgba(168,85,247,0.16)] backdrop-blur-xl';
