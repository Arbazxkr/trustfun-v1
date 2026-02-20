import Footer from '../components/Footer';
import { useWebSocket } from '../hooks/useWebSocket';
import { usePathname } from 'next/navigation';

export default function AppShell({ children }) {
  // const { sendMessage } = useWebSocket();
  const pathname = usePathname();
  
  // Check if current page is 404 by checking if it matches any defined routes
    const is404Page = pathname !== '/' &&
    pathname !== '/explorer' &&
    pathname !== '/pulse' &&
    pathname !== '/buy-sell' &&
    pathname !== '/launch-token' &&
    pathname !== '/launch-success' &&

    pathname !== '/fees' &&
    pathname !== '/privacy-policy' &&
    pathname !== '/terms-conditions' &&
    !pathname.startsWith('/trade/') &&
    !pathname.startsWith('/bg') &&
    !pathname.startsWith('/game/') &&
    pathname !== '/user-dashboard' &&
    pathname !== '/rankings' &&
    pathname !== '/token-explorer' &&
    pathname !== '/alerts' &&
        pathname !== '/leaderboard' &&
    pathname !== '/airdrop';

  return (
    <div className="min-h-screen bg-black text-white font-inter flex flex-col overflow-x-hidden">
      <header className="px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {/* Header content only, no notifications or test buttons */}
        </div>
      </header>
      <main className="px-4 py-6 flex-1">{children}</main>
      {!is404Page && <Footer />}
    </div>
  );
} 