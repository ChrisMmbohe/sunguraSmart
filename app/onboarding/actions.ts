'use server';

import { auth, currentUser } from '@clerk/nextjs/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { dbConnect, User } from '@/database';
import { isSupportedCurrency } from '@/lib/currency';

const farmProfileSchema = z.object({
  farmName: z.string().trim().min(2, 'Enter a farm name.').max(100, 'Farm name must be 100 characters or fewer.'),
  location: z.string().trim().max(120, 'Location must be 120 characters or fewer.'),
  currency: z.string().refine(isSupportedCurrency, 'Choose a supported currency.'),
});

export interface OnboardingResult {
  success: boolean;
  error?: string;
}

export async function completeFarmOnboarding(input: {
  farmName: string;
  location: string;
  currency: string;
}): Promise<OnboardingResult> {
  const parsed = farmProfileSchema.safeParse(input);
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
    const updatedUser = await User.findOneAndUpdate(
      { clerkId: userId },
      {
        $set: {
          email,
          farmName: parsed.data.farmName,
          location: parsed.data.location || undefined,
          currency: parsed.data.currency,
          onboardingCompleted: true,
        },
        $setOnInsert: {
          clerkId: userId,
          role: 'farmer',
          accountStatus: 'active',
        },
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    );

    if (
      !updatedUser ||
      !updatedUser.onboardingCompleted ||
      updatedUser.farmName.trim().length < 2 ||
      !updatedUser.currency
    ) {
      return { success: false, error: 'We could not confirm that your farm setup was saved. Please try again.' };
    }

    revalidatePath('/');
    revalidatePath('/dashboard');
    return { success: true };
  } catch (error) {
    console.error('Failed to complete farm onboarding:', error);
    return { success: false, error: 'We could not save your farm details. Please try again.' };
  }
}