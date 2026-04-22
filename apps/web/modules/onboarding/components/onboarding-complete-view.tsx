/**
 * GOAL 3: Post-onboarding completion view — missing the share CTA.
 *
 * Add to fork at: apps/web/modules/onboarding/components/onboarding-complete-view.tsx
 *
 * After completing onboarding (profile + first event type), users see this page.
 * The problem: it congratulates them and sends them to the dashboard, but
 * never shows their booking link or prompts them to share it.
 *
 * The booking link (e.g. calbuddy.io/username/30-min-meeting) is only
 * discoverable via Event Types > [event] > Share tab. Most new users
 * never find it → 62% drop-off at the "share link" activation step.
 *
 * Jules's proposed fix: Add a prominent share CTA with the booking URL,
 * copy button, and share-via-email option directly on this page.
 */

"use client";

import { useRouter } from "next/navigation";

import { Button } from "@calcom/ui/components/button";
import { Icon } from "@calcom/ui/components/icon";

import { useOnboardingStore } from "../store/onboarding-store";

export function OnboardingCompleteView() {
  const router = useRouter();
  const { createdEventType } = useOnboardingStore();

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center text-center">
      <div className="bg-success/10 mb-6 flex h-16 w-16 items-center justify-center rounded-full">
        <Icon name="check" className="text-success h-8 w-8" />
      </div>

      <h1 className="text-emphasis text-2xl font-bold">You're all set!</h1>

      <p className="text-default mt-3 text-base">
        Your {createdEventType?.title ?? "event type"} has been created.
        You can manage your event types and settings from the dashboard.
      </p>

      {/*
        ❌ THE UX GAP: This is where the booking link should be shown.

        The user just created their first event type. Their booking URL
        (e.g., cal.com/username/30-min-meeting) exists and is ready to share.
        But we never show it. We just say "go to dashboard."

        The data is available: createdEventType.slug + user.username
        gives us the full booking URL. We could show:

        1. The booking URL in a copyable field
        2. A "Copy link" button
        3. A "Share via email" button
        4. An "Embed on your website" option

        Instead, users go to the dashboard, don't know what to do next,
        and many never share their link. 62% drop off here.

        Jules proposes adding a BookingLinkShare component here.
      */}

      <div className="bg-subtle mt-8 w-full rounded-lg border p-4">
        <p className="text-muted text-sm">
          You can find your event types and booking links in the dashboard.
        </p>
      </div>

      <div className="mt-8 flex w-full flex-col gap-3">
        <Button
          className="w-full"
          onClick={() => router.push("/event-types")}
        >
          Go to Dashboard
        </Button>

        <Button
          variant="outline"
          className="w-full"
          onClick={() => router.push("/event-types")}
        >
          View Event Types
        </Button>
      </div>
    </div>
  );
}
