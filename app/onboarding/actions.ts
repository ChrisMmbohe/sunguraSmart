'use server';

import { auth, currentUser } from '@clerk/nextjs/server';
import { revalidatePath } from 'next/cache';
import { dbConnect, User } from '@/database';
import { farmProfileFormSchema, type FarmProfileFormValues } from '@/app/onboarding/types';

export interface OnboardingResult {
  success: boolean;
  error?: string;
}

export async function completeFarmOnboarding(input: FarmProfileFormValues): Promise<OnboardingResult> {
  const parsed = farmProfileFormSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Check your farm details.' };
  }

  const { userId } = await auth();
  if (!userId) return { success: false, error: 'Please sign in again to continue.' };

  const clerkUser = await currentUser();
  const email =
    clerkUser?.primaryEmailAddress?.emailAddress ??
    clerkUser?.emailAddresses[0]?.emailAddress;
  if (!email) {
    return {
      success: false,
      error: 'Add an email address to your account before setting up your farm.',
    };
  }

  try {
    await dbConnect();
    await User.findOneAndUpdate(
      { clerkId: userId },
      {
        $setOnInsert: {
          clerkId: userId,
          email,
          farmName: parsed.data.farmName,
          location: parsed.data.location || undefined,
          currency: parsed.data.currency,
          onboardingCompleted: true,
          role: 'farmer',
        },
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    );

    revalidatePath('/');
    revalidatePath('/dashboard');
    return { success: true };
  } catch (error) {
    console.error('Failed to complete farm onboarding:', error);
    return { success: false, error: 'We could not save your farm details. Please try again.' };
  }
}