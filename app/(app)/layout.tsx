import AppFonts from '@/components/AppFonts';
import Navbar from '@/components/Navbar';
import TesterBar from '@/components/TesterBar';
import BosonFooter from '@/components/boson/BosonFooter';

/** Signed-in screens: unchanged Boson shell. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppFonts />
      <Navbar />
      <TesterBar />
      <main id="main" className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:px-8">
        {children}
      </main>
      <BosonFooter />
    </>
  );
}
