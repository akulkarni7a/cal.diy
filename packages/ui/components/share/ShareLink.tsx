import React from "react";
import { Button, type ButtonProps } from "../button";
import { DropdownItem } from "../dropdown";
import { useCopy } from "@calcom/lib/hooks/useCopy";
import { showToast } from "../toast";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { telemetryEvent, telemetryEventTypes } from "@calcom/lib/telemetry";

export interface ShareLinkProps {
  url: string;
  eventTypeId?: number | string;
  userId?: number | string | null;
  variant?: ButtonProps["variant"];
  color?: ButtonProps["color"];
  className?: string;
  StartIcon?: ButtonProps["StartIcon"];
  tooltip?: string;
  tooltipSide?: "top" | "right" | "bottom" | "left";
  tooltipOffset?: number;
  asMenuItem?: boolean;
  onCopy?: () => void;
}

export function ShareLink({
  url,
  eventTypeId,
  userId,
  variant = "icon",
  color = "secondary",
  className,
  StartIcon = "link",
  tooltip,
  tooltipSide,
  tooltipOffset,
  asMenuItem,
  onCopy,
}: ShareLinkProps) {
  const { copyToClipboard } = useCopy();
  const { t } = useLocale();

  const handleCopy = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    // Fire telemetry asynchronously
    setTimeout(() => {
      telemetryEvent(telemetryEventTypes.link_copied, { eventTypeId, userId });
    }, 0);

    copyToClipboard(url, {
      onSuccess: () => {
        showToast(t("link_copied"), "success");
        if (onCopy) onCopy();
      },
    });
  };

  if (asMenuItem) {
    return (
      <DropdownItem
        type="button"
        onClick={handleCopy}
        StartIcon={StartIcon === "link" ? "clipboard" : StartIcon}
        className={`w-full rounded-none text-left ${className || ""}`}
      >
        {t("copy_link")}
      </DropdownItem>
    );
  }

  return (
    <Button
      type="button"
      color={color}
      variant={variant}
      StartIcon={StartIcon}
      onClick={handleCopy}
      className={className}
      tooltip={tooltip}
      tooltipSide={tooltipSide}
      tooltipOffset={tooltipOffset}
    >
      {variant !== "icon" && t("copy_link")}
    </Button>
  );
}
