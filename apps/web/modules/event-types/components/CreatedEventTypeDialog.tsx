"use client";

import { useCompatSearchParams } from "@calcom/lib/hooks/useCompatSearchParams";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { Dialog } from "@calcom/features/components/controlled-dialog";
import { DialogContent, DialogFooter, DialogClose } from "@calcom/ui/components/dialog";
import { ShareLink } from "@calcom/ui/components/share";
import { trpc } from "@calcom/trpc/react";
import { Button } from "@calcom/ui/components/button";

export const CreatedEventTypeDialog = () => {
  const searchParams = useCompatSearchParams();
  const { t } = useLocale();

  const id = Number(searchParams?.get("id"));
  const { data } = trpc.viewer.eventTypes.get.useQuery({ id }, { enabled: !!id });
  const { data: user } = trpc.viewer.me.get.useQuery();
  
  const utils = trpc.useUtils();
  const updateProfile = trpc.viewer.me.updateProfile.useMutation({
    onSuccess: () => {
      utils.viewer.me.get.refetch();
    }
  });

  const handleCopyLink = () => {
    const metadata = user?.metadata as Record<string, any> | null;
    if (user && !metadata?.firstLinkShared) {
      updateProfile.mutate({
        metadata: {
          ...(metadata || {}),
          firstLinkShared: true,
        }
      });
    }
  };

  const eventType = data?.eventType;
  if (!eventType) return null;

  const profileSlug = eventType.team?.slug || user?.username || "";
  const calLink = `${process.env.NEXT_PUBLIC_WEBSITE_URL}/${profileSlug}/${eventType.slug}`;

  return (
    <Dialog
      name="created"
      clearQueryParamsOnClose={["id"]}
    >
      <DialogContent type="creation" title={t("event_type_created_successfully", { eventTypeTitle: eventType.title })}>
        <div className="py-4">
          <p className="text-default text-sm mb-4">
            {t("your_event_type_is_ready_to_share", { defaultValue: "Your event type is ready to share!" })}
          </p>
          <div className="flex w-full items-center justify-between rounded-md border border-subtle bg-muted p-2">
            <span className="truncate text-sm text-subtle px-2">{calLink}</span>
            <ShareLink url={calLink} eventTypeId={eventType.id} userId={user?.id} onCopy={handleCopyLink} />
          </div>
        </div>
        <DialogFooter showDivider className="mt-8">
          <DialogClose>
            <Button color="secondary">{t("close")}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
