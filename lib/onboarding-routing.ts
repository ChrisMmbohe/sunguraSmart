import { dbConnect, User } from '@/database';

export type OnboardingRoutingState = 'missing' | 'incomplete' | 'complete';

export interface OnboardingRouteDecision {
  state: OnboardingRoutingState;
  destination: string | null;
}

export function isCompleteOnboardingUser(user: {
  onboardingCompleted?: boolean;
  farmName?: string | null;
  currency?: string | null;
} | null): boolean {
  return Boolean(
    user?.onboardingCompleted &&
      typeof user.farmName === 'string' &&
      user.farmName.trim().length >= 2 &&
      typeof user.currency === 'string' &&
      user.currency.trim().length > 0,
  );
}

export async function resolveOnboardingRoute(
  clerkUserId: string,
  pathname = '/',
): Promise<OnboardingRouteDecision> {
  await dbConnect();

  const user = await User.findOne({ clerkId: clerkUserId })
    .select('onboardingCompleted farmName currency')
    .lean();

  if (!user) {
    return {
      state: 'missing',
      destination: pathname === '/onboarding' ? null : '/onboarding',
    };
  }

  if (!isCompleteOnboardingUser(user)) {
    return {
      state: 'incomplete',
      destination: pathname === '/onboarding' ? null : '/onboarding',
    };
  }

  return {
    state: 'complete',
    destination: pathname === '/onboarding' || pathname === '/' ? '/dashboard' : null,
  };
}
