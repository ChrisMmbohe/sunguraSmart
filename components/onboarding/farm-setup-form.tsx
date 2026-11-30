'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardList,
  Coins,
  MapPin,
  Rabbit,
  Sprout,
} from 'lucide-react';
import { completeFarmOnboarding } from '@/app/onboarding/actions';
import { SUPPORTED_CURRENCIES } from '@/lib/currency';

type SupportedCurrency = keyof typeof SUPPORTED_CURRENCIES;

const STEPS = [
  { title: 'Farm profile', description: 'A few details about your rabbitry.' },
  { title: 'Herd setup', description: 'Choose where you are starting from.' },
  { title: 'First step', description: 'Pick what you want to do first.' },
];

type HerdStage = 'existing' | 'starting';
type FirstStep = 'rabbits' | 'dashboard';

export function FarmSetupForm() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [farmName, setFarmName] = useState('');
  const [location, setLocation] = useState('');
  const [currency, setCurrency] = useState<SupportedCurrency>('KES');
  const [herdStage, setHerdStage] = useState<HerdStage>('existing');
  const [firstStep, setFirstStep] = useState<FirstStep>('rabbits');
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function continueFromProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (farmName.trim().length < 2) {
      setError('Enter a farm name with at least two characters.');
      return;
    }
    setError('');
    setStep(1);
  }

  function finishOnboarding(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    startTransition(async () => {
      try {
        const result = await completeFarmOnboarding({ farmName, location, currency });
        if (!result.success) {
          setError(result.error ?? 'We could not save your farm details. Please try again.');
          return;
        }

        router.replace(firstStep === 'rabbits' ? '/rabbits' : '/dashboard');
        router.refresh();
      } catch {
        setError('We could not connect to save your farm details. Please try again.');
      }
    });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-8 text-foreground sm:px-6">
      <div className="w-full max-w-2xl">
        <header className="mb-8 flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Rabbit className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-semibold tracking-tight">SunguraSmart</p>
            <p className="text-xs text-muted-foreground">Your farm, one clear record.</p>
          </div>
        </header>

        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-8">
          <div className="mb-8">
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
                Farm setup
              </span>
              <span className="text-xs font-medium text-muted-foreground">
                Phase {step + 1} of {STEPS.length}
              </span>
            </div>
            <div
              className="mb-6 grid grid-cols-3 gap-2"
              role="progressbar"
              aria-label="Farm setup progress"
              aria-valuemin={1}
              aria-valuemax={STEPS.length}
              aria-valuenow={step + 1}
            >
              {STEPS.map((item, index) => (
                <span
                  key={item.title}
                  className={`h-1.5 rounded-full ${index <= step ? 'bg-primary' : 'bg-muted'}`}
                />
              ))}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{STEPS[step].title}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{STEPS[step].description}</p>
          </div>

          {step === 0 ? (
            <form onSubmit={continueFromProfile} className="space-y-5">
              <div>
                <label htmlFor="farmName" className="mb-1.5 block text-sm font-medium">
                  Farm or rabbitry name
                </label>
                <input
                  id="farmName"
                  name="farmName"
                  autoComplete="organization"
                  required
                  maxLength={100}
                  value={farmName}
                  onChange={(event) => setFarmName(event.target.value)}
                  placeholder="e.g. Green Valley Rabbitry"
                  className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              <div>
                <label htmlFor="location" className="mb-1.5 flex items-center gap-2 text-sm font-medium">
                  <MapPin className="size-4 text-muted-foreground" aria-hidden="true" />
                  Location <span className="font-normal text-muted-foreground">optional</span>
                </label>
                <input
                  id="location"
                  name="location"
                  autoComplete="address-level2"
                  maxLength={120}
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  placeholder="Town, county, or region"
                  className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              <div>
                <label htmlFor="currency" className="mb-1.5 flex items-center gap-2 text-sm font-medium">
                  <Coins className="size-4 text-muted-foreground" aria-hidden="true" />
                  Farm currency
                </label>
                <select
                  id="currency"
                  name="currency"
                  value={currency}
                  onChange={(event) => setCurrency(event.target.value as SupportedCurrency)}
                  className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {Object.entries(SUPPORTED_CURRENCIES).map(([code, item]) => (
                    <option key={code} value={code}>
                      {code} — {item.name}
                    </option>
                  ))}
                </select>
              </div>

              <p className="text-xs text-muted-foreground">Your farm details are linked to your signed-in account.</p>
              <PhaseButton />
            </form>
          ) : step === 1 ? (
            <div className="space-y-5">
              <div className="flex items-start gap-3 rounded-xl bg-primary/5 p-4">
                <Sprout className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                <p className="text-sm leading-6 text-muted-foreground">
                  You can add animals one by one later. This helps us point you to the most useful first
                  step; it does not limit what you can track.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Choose your herd starting point">
                <ChoiceCard
                  selected={herdStage === 'existing'}
                  onClick={() => setHerdStage('existing')}
                  title="I have rabbits already"
                  description="Bring your current herd into a clear, searchable record."
                />
                <ChoiceCard
                  selected={herdStage === 'starting'}
                  onClick={() => setHerdStage('starting')}
                  title="I’m just getting started"
                  description="Set up your farm first, then add animals as you go."
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <BackButton onClick={() => setStep(0)} />
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  Continue <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={finishOnboarding} className="space-y-5">
              <div className="rounded-xl border border-border bg-background p-4">
                <div className="flex items-center gap-2 font-medium">
                  <ClipboardList className="size-4 text-primary" aria-hidden="true" />
                  A practical place to begin
                </div>
                <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    {herdStage === 'existing'
                      ? 'Register your current rabbits with their tags and breeds.'
                      : 'Add your first rabbit whenever you are ready.'}
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    Set up cages and link them to the rabbits you keep.
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    Track health, breeding, feed, and farm finances as they happen.
                  </li>
                </ul>
              </div>

              <div className="space-y-3" role="group" aria-label="Choose your first step">
                <ChoiceCard
                  selected={firstStep === 'rabbits'}
                  onClick={() => setFirstStep('rabbits')}
                  title="Start with my rabbits"
                  description="Open the herd directory and add your first animal."
                />
                <ChoiceCard
                  selected={firstStep === 'dashboard'}
                  onClick={() => setFirstStep('dashboard')}
                  title="Go to my dashboard"
                  description="I’ll explore the farm tools and set up records later."
                />
              </div>

              {error && (
                <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between gap-3 pt-2">
                <BackButton onClick={() => setStep(1)} disabled={isPending} />
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  {isPending ? 'Saving farm…' : firstStep === 'rabbits' ? 'Save & add rabbits' : 'Save & open dashboard'}
                  {!isPending && <ArrowRight className="size-4" aria-hidden="true" />}
                </button>
              </div>
            </form>
          )}

          {error && step !== 2 && (
            <p role="alert" className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
        </section>

        <p className="mt-5 text-center text-xs text-muted-foreground">
          You can update your farm details later.
        </p>
      </div>
    </main>
  );
}

function ChoiceCard({
  selected,
  onClick,
  title,
  description,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  description: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`w-full rounded-xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
        selected ? 'border-primary bg-primary/5' : 'border-border bg-background hover:bg-muted/50'
      }`}
    >
      <span className="flex items-center justify-between gap-3">
        <span className="font-medium">{title}</span>
        <span
          className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
            selected ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/40'
          }`}
          aria-hidden="true"
        >
          {selected && <Check className="size-3" />}
        </span>
      </span>
      <span className="mt-1 block text-sm leading-5 text-muted-foreground">{description}</span>
    </button>
  );
}

function BackButton({ onClick, disabled = false }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <ArrowLeft className="size-4" aria-hidden="true" /> Back
    </button>
  );
}

function PhaseButton() {
  return (
    <button
      type="submit"
      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      Continue <ArrowRight className="size-4" aria-hidden="true" />
    </button>
  );
}