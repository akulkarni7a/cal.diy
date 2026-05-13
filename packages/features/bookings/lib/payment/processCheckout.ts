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

  // Extract metadata safely
  const metadata = eventType.metadata as any;
  
  // Safely extract price
  const stripePrice = metadata?.apps?.stripe?.price;
  const paypalPrice = metadata?.apps?.paypal?.price;
  const albyPrice = metadata?.apps?.alby?.price;
  
  let amount = stripePrice ?? paypalPrice ?? albyPrice ?? (eventType as any).price;
  
  // Ensure amount is a valid number to prevent toFixed crash
  amount = Number(amount);
  if (isNaN(amount)) {
    amount = 0;
  }

  const formattedAmount = amount.toFixed(2);

  if (!amount || amount <= 0) {
    return { success: true, isFreeEvent: true };
  }

  // Safely extract currency
  const stripeCurrency = metadata?.apps?.stripe?.currency;
  const paypalCurrency = metadata?.apps?.paypal?.currency;
  const albyCurrency = metadata?.apps?.alby?.currency;
  const eventCurrency = (eventType as any).currency;

  const finalCurrency = currency ?? stripeCurrency ?? paypalCurrency ?? albyCurrency ?? eventCurrency ?? "usd";

  const paymentData = await handlePayment({
    booking,
    eventType,
    amount,
    currency: finalCurrency,
  });

  await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: "PENDING",
      payment: {
        create: {
          uid: paymentData.uid,
          amount: Math.round(amount * 100), // cents
          currency: finalCurrency,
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
