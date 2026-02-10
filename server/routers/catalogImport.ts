import { publicProcedure, protectedProcedure, router } from "../_core/trpc";
import { CatalogImporter } from "../integrations/catalogImporter";
import { z } from "zod";

export const catalogImportRouter = router({
  /**
   * Import products from CSV file
   */
  importFromCSV: protectedProcedure
    .input(z.object({ filePath: z.string() }))
    .mutation(async ({ input }) => {
      const result = await CatalogImporter.importFromCSV(input.filePath);
      return result;
    }),

  /**
   * Get import statistics
   */
  getStatistics: publicProcedure.query(async () => {
    return await CatalogImporter.getStatistics();
  }),

  /**
   * Sync products with Stripe
   */
  syncWithStripe: protectedProcedure.mutation(async () => {
    return await CatalogImporter.syncWithStripe();
  }),

  /**
   * Validate product data integrity
   */
  validateIntegrity: publicProcedure.query(async () => {
    return await CatalogImporter.validateIntegrity();
  }),

  /**
   * Export products to CSV
   */
  exportToCSV: protectedProcedure
    .input(z.object({ outputPath: z.string() }))
    .mutation(async ({ input }) => {
      await CatalogImporter.exportToCSV(input.outputPath);
      return { success: true, message: "Products exported successfully" };
    }),

  /**
   * Clear all products
   */
  clearAll: protectedProcedure.mutation(async () => {
    const count = await CatalogImporter.clearAll();
    return { success: true, clearedCount: count };
  }),
});
