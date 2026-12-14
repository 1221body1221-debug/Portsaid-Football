import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { BookingWorkspace } from './components/BookingWorkspace';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MyBookingsSection } from './components/MyBookingsSection';
import { PaymentInfoAndFooter } from './components/PaymentInfoAndFooter';
import { PaymentModal, type SpotDraft } from './components/PaymentModal';
import {
  ADMIN_EMAIL,
  buildPitchesFromSettings,
  DEFAULT_APP_SETTINGS,
  type PitchId,
} from './data/pitches';
import { auth, signInWithGoogle, signOutUser } from './lib/firebase';
import {
  cancelRegistration,
  fetchUserRegistrations,
  subscribeAppSettings,
  subscribeMatchSlotsForDate,
} from './services/bookingService';
import type { AppSettings, MatchSlotRecord, RegistrationRecord } from './types/booking';

function getTodayIso(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [appSettings, setAppSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const pitches = useMemo(() => buildPitchesFromSettings(appSettings), [appSettings]);

  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayIso());
  const [selectedPitchId, setSelectedPitchId] = useState<PitchId>('zeraeen_club');

  const [matchSlots, setMatchSlots] = useState<MatchSlotRecord[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(true);

  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [regsLoading, setRegsLoading] = useState(false);
  const [adminRefreshTick, setAdminRefreshTick] = useState(0);

  const [spotDraft, setSpotDraft] = useState<SpotDraft | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeAppSettings((nextSettings) => {
      setAppSettings(nextSettings);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    setSlotsLoading(true);
    const unsubscribe = subscribeMatchSlotsForDate(selectedDate, (slots) => {
      setMatchSlots(slots);
      setSlotsLoading(false);
    });
    return unsubscribe;
  }, [selectedDate]);

  const refreshRegistrations = useCallback(async (uid: string) => {
    setRegsLoading(true);
    try {
      const items = await fetchUserRegistrations(uid);
      setRegistrations(items);
    } finally {
      setRegsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setRegistrations([]);
      return;
    }
    void refreshRegistrations(user.uid);
  }, [authReady, user, refreshRegistrations]);

  const handleSignIn = async () => {
    await signInWithGoogle();
  };

  const handleSignOut = async () => {
    await signOutUser();
  };

  const handleRegistrationCreated = (reg: RegistrationRecord) => {
    setRegistrations((prev) => [reg, ...prev]);
    setAdminRefreshTick((n) => n + 1);
  };

  const handleCancelRegistration = async (reg: RegistrationRecord) => {
    await cancelRegistration(reg);
    setRegistrations((prev) =>
      prev.map((item) => (item.id === reg.id ? { ...item, status: 'cancelled' } : item)),
    );
    setAdminRefreshTick((n) => n + 1);
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeRegsCount = registrations.filter((r) => r.status === 'confirmed').length;
  const isAdmin = Boolean(user?.emailVerified && user?.email === ADMIN_EMAIL);

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#081A3A]">
        <Header
          user={user}
          isAdmin={isAdmin}
          bookingsCount={activeRegsCount}
          onSignIn={() => void handleSignIn()}
          onNavigateMyBookings={() => scrollToSection('my-bookings')}
        />

        <main className="flex-1">
          <HeroSection
            settings={appSettings}
            pitches={pitches}
            onStartBooking={() => scrollToSection('schedule')}
          />

          {isAdmin && user && (
            <AdminPanel
              adminUid={user.uid}
              settings={appSettings}
              onRefreshTrigger={adminRefreshTick}
            />
          )}

          <BookingWorkspace
            pitches={pitches}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            selectedPitchId={selectedPitchId}
            onSelectPitch={setSelectedPitchId}
            matchSlots={matchSlots}
            slotsLoading={slotsLoading}
            currentUserId={user?.uid ?? null}
            isAdmin={isAdmin}
            onSelectEmptySpot={(payload) => setSpotDraft(payload)}
          />

          <MyBookingsSection
            user={user}
            registrations={registrations}
            loading={regsLoading}
            onSignIn={() => void handleSignIn()}
            onSignOut={() => void handleSignOut()}
            onCancelRegistration={handleCancelRegistration}
          />

          <PaymentInfoAndFooter
            receiverNumber={appSettings.receiverNumber}
            pitches={pitches}
          />
        </main>

        <PaymentModal
          draft={spotDraft}
          user={user}
          isAdmin={isAdmin}
          receiverNumber={appSettings.receiverNumber}
          onClose={() => setSpotDraft(null)}
          onSignIn={handleSignIn}
          onRegistrationCreated={handleRegistrationCreated}
        />
      </div>
    </ErrorBoundary>
  );
}
