import { clerkMiddleware } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { resolveOnboardingRoute } from '@/lib/onboarding-routing';

const protectedRoutes = [
  '/dashboard',
  '/rabbits',
  '/breeding',
  '/breedings',
  '/breeds',
  '/litters',
  '/schedule',
  '/feeds',
  '/health',
  '/finances',
  '/cagecards',
  '/reports',
  '/admin',
  '/onboarding',
];

export default clerkMiddleware(async (auth, request) => {
  const pathname = request.nextUrl.pathname;
  const marketingRoutes = ['/', '/book-demo', '/sign-in', '/sign-up'];
  const isMarketingRoute =
    pathname === '/' ||
    marketingRoutes.some(
      (route) => route !== '/' && (pathname === route || pathname.startsWith(`${route}/`)),
    );
  const isProtectedRoute = protectedRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  if (!isProtectedRoute && !isMarketingRoute) return;

  const { userId } = await auth();
  if (!userId) {
    if (isMarketingRoute) return;
    return NextResponse.redirect(new URL('/?loginRequired=1', request.url));
  }

  if (pathname === '/admin' || pathname.startsWith('/admin/')) return;

  const decision = await resolveOnboardingRoute(userId, pathname);
  if (decision.destination) {
    return NextResponse.redirect(new URL(decision.destination, request.url));
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};