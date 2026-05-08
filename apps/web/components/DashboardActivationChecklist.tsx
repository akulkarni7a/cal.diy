"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import { trpc } from "@calcom/trpc/react";
import { Button } from "@calcom/ui/components/button";
import { Icon } from "@calcom/ui/components/icon";
import Link from "next/link";
import { useState, useEffect } from "react";
import classNames from "@calcom/ui/classNames";

export function DashboardActivationChecklist() {
  const { t } = useLocale();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setDismissed(localStorage.getItem("activationChecklistDismissed") === "true");
    }
  }, []);

  const { data: user, isPending: isUserPending } = trpc.viewer.me.get.useQuery();
  const { data: eventTypesData, isPending: isEventTypesPending } = trpc.viewer.eventTypes.list.useQuery();
  const { data: connectedCalendarsData, isPending: isCalendarsPending } = trpc.viewer.calendars.connectedCalendars.useQuery();

  if (isUserPending || isEventTypesPending || isCalendarsPending || !user || dismissed) {
    return null;
  }

  const hasProfileSetup = !!user.completedOnboarding;
  const hasCalendarConnection = !!(connectedCalendarsData && connectedCalendarsData.connectedCalendars.length > 0);
  const hasEventTypes = !!(eventTypesData && eventTypesData.length > 0);
  const metadata = user.metadata as Record<string, any> | null;
  const hasFirstLinkShared = !!metadata?.firstLinkShared;

  const steps = [
    {
      title: "Complete Profile Setup",
      completed: hasProfileSetup,
      href: "/settings/my-account/profile"
    },
    {
      title: "Connect your Calendar",
      completed: hasCalendarConnection,
      href: "/apps/categories/calendar"
    },
    {
      title: "Create an Event Type",
      completed: hasEventTypes,
      href: "/event-types"
    },
    {
      title: "Share your first booking link",
      completed: hasFirstLinkShared,
      href: null
    }
  ];

  const allCompleted = steps.every(s => s.completed);

  if (allCompleted) {
    return null;
  }

  return (
    <div className="mb-8 rounded-md border border-subtle bg-default p-6" data-testid="activation-checklist">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-default">Getting Started</h2>
        <Button
          variant="icon"
          color="minimal"
          StartIcon="x"
          onClick={() => {
            setDismissed(true);
            localStorage.setItem("activationChecklistDismissed", "true");
          }}
        />
      </div>
      <div className="space-y-4">
        {steps.map((step, idx) => {
          const isCurrent = !step.completed && steps.slice(0, idx).every(s => s.completed);
          return (
            <div key={idx} className="flex items-center space-x-3">
              {step.completed ? (
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-success">
                  <Icon name="check" className="h-4 w-4 text-white" />
                </div>
              ) : (
                <div className={classNames("flex h-6 w-6 items-center justify-center rounded-full border-2", isCurrent ? "border-emphasis text-emphasis" : "border-subtle text-subtle")}>
                  <span className="text-xs font-semibold">{idx + 1}</span>
                </div>
              )}
              {step.href ? (
                <Link href={step.href} className={classNames("font-medium", step.completed ? "text-subtle line-through" : "text-default hover:text-emphasis")}>
                  {step.title}
                </Link>
              ) : (
                <span className={classNames("font-medium", step.completed ? "text-subtle line-through" : "text-default")}>
                  {step.title}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
