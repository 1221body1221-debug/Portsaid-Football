import type { User } from 'firebase/auth';

interface HeaderProps {
  user: User | null;
  isAdmin: boolean;
  bookingsCount: number;
  onSignIn: () => void;
  onNavigateMyBookings: () => void;
}

export function Header({
  user,
  isAdmin,
  bookingsCount,
  onSignIn,
  onNavigateMyBookings,
}: HeaderProps) {
  const firstName = user?.displayName?.trim().split(/\s+/)[0] || 'حسابي';

  return (
    <header className="sticky top-0 z-40 bg-[#081C44]/95 backdrop-blur-md border-b border-blue-800/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#top"
          dir="ltr"
          className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
        >
          portsaid football
        </a>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-blue-100">
          <a
            href="#pitches"
            className="hover:text-white hover:underline underline-offset-8 decoration-blue-400 transition-colors whitespace-nowrap shrink-0"
          >
            الملاعب
          </a>
          <a
            href="#schedule"
            className="hover:text-white hover:underline underline-offset-8 decoration-blue-400 transition-colors whitespace-nowrap shrink-0"
          >
            مواعيد الحجوزات
          </a>
          <a
            href="#my-bookings"
            className="hover:text-white hover:underline underline-offset-8 decoration-blue-400 transition-colors whitespace-nowrap shrink-0"
          >
            حجوزاتي
          </a>
          <a
            href="#payments"
            className="hover:text-white hover:underline underline-offset-8 decoration-blue-400 transition-colors whitespace-nowrap shrink-0"
          >
            الدفع الإلكتروني
          </a>
          {isAdmin && (
            <a
              href="#admin-panel"
              className="text-white font-bold hover:underline underline-offset-8 decoration-blue-300 transition-colors whitespace-nowrap shrink-0"
            >
              إدارة التطبيق
            </a>
          )}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onNavigateMyBookings}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
            >
              {firstName} · حجوزاتي ({bookingsCount})
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
            >
              تسجيل الدخول
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
