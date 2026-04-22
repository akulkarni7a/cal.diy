/**
 * GOAL 1: Payment checkout handler with the bug.
 *
 * Add to fork at: packages/features/bookings/lib/payment/processCheckout.ts
 *
 * This processes the checkout step for paid event types. The bug:
 * A companion commit refactored EventType pricing from a flat `price` field
 * to the Stripe app metadata shape `metadata.apps.stripe.price`, but this
 * file still reads the old flat field.
 *
 * Result: TypeError when trying to charge for paid bookings.
 */

import type { Prisma } from "@calcom/prisma/client";
import { prisma } from "@calcom/prisma";

import { handlePayment } from "./handlePayment";

type CheckoutInput = {
  bookingId: number;
  eventTypeId: number;
  userId: number;
  currency?: string;
};

export async function processCheckout({ bookingId, eventTypeId, userId, currency }: CheckoutInput) {
  const eventType = await prisma.eventType.findUniqueOrThrow({
    where: { id: eventTypeId },
    include: {
      users: true,
      team: true,
      metadata: true,
    },
  });

  const booking = await prisma.booking.findUniqueOrThrow({
    where: { id: bookingId },
    include: {
      attendees: true,
      payment: true,
    },
  });

  // Skip if already paid
  if (booking.paid) {
    return { success: true, alreadyPaid: true };
  }

  // ❌ BUG: eventType.price no longer exists after the metadata refactor.
  //    The pricing is now at eventType.metadata.apps.stripe.price
  //    This line throws: TypeError: Cannot read properties of undefined (reading 'toFixed')
  const amount = eventType.price;
  const formattedAmount = amount.toFixed(2);

  if (!amount || amount <= 0) {
    return { success: true, isFreeEvent: true };
  }

  const paymentData = await handlePayment({
    booking,
    eventType,
    amount,
    currency: currency ?? "usd",
  });

  await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: "PENDING",
      payment: {
        create: {
          uid: paymentData.uid,
          amount: Math.round(amount * 100), // cents
          currency: currency ?? "usd",
          success: false,
          refunded: false,
          data: paymentData.data as Prisma.JsonValue,
          externalId: paymentData.externalId,
          paymentOption: "ON_BOOKING",
        },
      },
    },
  });

  return {
    success: true,
    paymentRequired: true,
    paymentUrl: paymentData.url,
    amount: formattedAmount,
  };
}
