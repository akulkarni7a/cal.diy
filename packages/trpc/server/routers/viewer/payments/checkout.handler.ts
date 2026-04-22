/**
 * GOAL 1: tRPC handler for checkout — calls processCheckout.
 *
 * Add to fork at: packages/trpc/server/routers/viewer/payments/checkout.handler.ts
 *
 * This is the API entry point. The actual bug is in processCheckout.ts,
 * but this handler is in the stack trace and helps Jules trace the call chain.
 */

import type { TrpcSessionUser } from "../../../types";

import { processCheckout } from "@calcom/features/bookings/lib/payment/processCheckout";

type CheckoutOptions = {
  ctx: {
    user: Pick<NonNullable<TrpcSessionUser>, "id" | "email" | "username">;
  };
  input: {
    bookingId: number;
    eventTypeId: number;
  };
};

export const checkoutHandler = async ({ ctx, input }: CheckoutOptions) => {
  const { bookingId, eventTypeId } = input;

  const result = await processCheckout({
    bookingId,
    eventTypeId,
    userId: ctx.user.id,
  });

  return result;
};
