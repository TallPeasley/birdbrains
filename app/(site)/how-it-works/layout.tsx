import AppFonts from '@/components/AppFonts';

/** The sample student and parent screens are the real app, so they need its fonts. */
export default function HowItWorksLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppFonts />
      {children}
    </>
  );
}
