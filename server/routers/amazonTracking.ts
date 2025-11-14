import { protectedProcedure, publicProcedure, router } from "../_core/trpc";
import * as db from "../db";
import { z } from "zod";

export const amazonTrackingRouter = router({
  // Crear un nuevo Tracking ID
  create: protectedProcedure
    .input(
      z.object({
        region: z.string(),
        trackingId: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return await db.createAmazonTrackingId({
        userId: ctx.user.id,
        region: input.region,
        trackingId: input.trackingId,
      });
    }),

  // Obtener los mejores Tracking IDs por región
  getByRegion: protectedProcedure
    .input(z.object({ region: z.string() }))
    .query(async ({ input, ctx }) => {
      return await db.getAmazonTrackingIdsByRegion(ctx.user.id, input.region);
    }),

  // Obtener el mejor Tracking ID para una región específica
  getBestForRegion: protectedProcedure
    .input(z.object({ region: z.string() }))
    .query(async ({ input, ctx }) => {
      return await db.getBestTrackingIdForRegion(ctx.user.id, input.region);
    }),

  // Actualizar el rendimiento de un Tracking ID
  updatePerformance: protectedProcedure
    .input(
      z.object({
        trackingIdId: z.number(),
        clicks: z.number(),
        conversions: z.number(),
        earnings: z.number(),
      })
    )
    .mutation(async ({ input }) => {
      return await db.updateTrackingIdPerformance(
        input.trackingIdId,
        input.clicks,
        input.conversions,
        input.earnings
      );
    }),

  // Obtener todos los Tracking IDs del usuario
  getAll: protectedProcedure.query(async ({ ctx }) => {
    return await db.getAllTrackingIdsForUser(ctx.user.id);
  }),

  // Obtener métricas de Tracking IDs
  getMetrics: protectedProcedure.query(async ({ ctx }) => {
    return await db.getTrackingIdMetrics(ctx.user.id);
  }),
});
