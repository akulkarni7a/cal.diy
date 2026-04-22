/**
 * GOAL 2: Team availability handler with an N+1 query.
 *
 * Add to fork at: packages/trpc/server/routers/viewer/availability/teamAvailability.handler.ts
 *
 * This was added for the "show team member availability on booking page" feature,
 * shipped ~7 days ago. The bug: it loops over every team member and runs a
 * separate Prisma query for each one, instead of fetching all schedules in
 * a single batched query.
 *
 * For a team of 15, that's 15 DB round trips. p95 went from 200ms → 850ms.
 *
 * Jules's fix: replace the loop with a single WHERE userId IN (...) query.
 */

import type { TrpcSessionUser } from "../../../types";

import { prisma } from "@calcom/prisma";

type TeamAvailabilityOptions = {
  ctx: {
    user: Pick<NonNullable<TrpcSessionUser>, "id" | "email">;
  };
  input: {
    teamId: number;
    dateFrom: string;
    dateTo: string;
    eventTypeId?: number;
  };
};

export const teamAvailabilityHandler = async ({ ctx, input }: TeamAvailabilityOptions) => {
  const { teamId, dateFrom, dateTo, eventTypeId } = input;

  const team = await prisma.team.findUniqueOrThrow({
    where: { id: teamId },
    include: {
      members: {
        include: {
          user: {
            select: { id: true, name: true, email: true, avatar: true },
          },
        },
      },
    },
  });

  const startDate = new Date(dateFrom);
  const endDate = new Date(dateTo);

  // ❌ N+1 QUERY: This loops over every team member and runs a separate
  //    query for each one. With 15 team members, that's 15 sequential
  //    database round trips. This is why p95 latency spiked.
  //
  //    FIX: Use a single query with `WHERE userId IN (memberIds)`
  //    and group the results in application code.
  const memberAvailability = [];

  for (const member of team.members) {
    const schedules = await prisma.schedule.findMany({
      where: {
        userId: member.user.id,
      },
      include: {
        availability: {
          where: {
            startTime: { gte: startDate },
            endTime: { lte: endDate },
          },
        },
      },
    });

    // For each schedule, also fetch bookings to find conflicts
    const existingBookings = await prisma.booking.findMany({
      where: {
        userId: member.user.id,
        startTime: { gte: startDate },
        endTime: { lte: endDate },
        status: { in: ["ACCEPTED", "PENDING"] },
      },
      select: {
        id: true,
        startTime: true,
        endTime: true,
        title: true,
      },
    });

    const availableSlots = schedules.flatMap((schedule) =>
      schedule.availability.filter((slot) => {
        // Filter out slots that conflict with existing bookings
        return !existingBookings.some(
          (booking) =>
            booking.startTime < slot.endTime && booking.endTime > slot.startTime
        );
      })
    );

    memberAvailability.push({
      userId: member.user.id,
      userName: member.user.name,
      userEmail: member.user.email,
      userAvatar: member.user.avatar,
      availableSlots,
      totalSlots: schedules.flatMap((s) => s.availability).length,
      conflictCount: existingBookings.length,
    });
  }

  return {
    teamId: team.id,
    teamName: team.name,
    memberCount: team.members.length,
    dateRange: { from: dateFrom, to: dateTo },
    members: memberAvailability,
  };
};
