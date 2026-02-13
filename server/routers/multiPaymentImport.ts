import { publicProcedure, protectedProcedure, router } from "../_core/trpc";
import { MultiPaymentImporter } from "../integrations/multiPaymentImporter";
import { z } from "zod";

export const multiPaymentImportRouter = router({
  /**
   * Import products from CSV file
   */
  importFromCSV: protectedProcedure
    .input(
      z.object({
        csvPath: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      return await MultiPaymentImporter.importFromCSV(input.csvPath);
    }),

  /**
   * Get import statistics
   */
  getStatistics: publicProcedure.query(async () => {
    return await MultiPaymentImporter.getStatistics();
  }),

  /**
   * Validate payment links
   */
  validatePaymentLinks: protectedProcedure.query(async () => {
    return await MultiPaymentImporter.validatePaymentLinks();
  }),

  /**
   * Export products to CSV
   */
  exportToCSV: protectedProcedure
    .input(
      z.object({
        outputPath: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      await MultiPaymentImporter.exportToCSV(input.outputPath);
      return { success: true, message: "Products exported successfully" };
    }),

  /**
   * Sync payment links
   */
  syncPaymentLinks: protectedProcedure.mutation(async () => {
    return await MultiPaymentImporter.syncPaymentLinks();
  }),
});
