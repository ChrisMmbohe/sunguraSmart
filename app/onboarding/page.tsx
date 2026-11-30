import { FarmSetupForm } from '@/components/onboarding/farm-setup-form';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { resolveOnboardingRoute } from '@/lib/onboarding-routing';

export default async function OnboardingPage() {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  const decision = await resolveOnboardingRoute(userId, '/onboarding');
  if (decision.destination) redirect(decision.destination);

  return <FarmSetupForm />;
}