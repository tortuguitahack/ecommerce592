import { z } from "zod";
import { publicProcedure, protectedProcedure, router } from "../_core/trpc";

// Simulated products data
const MOCK_PRODUCTS = [
  { id: 1, name: "Apollo IA Workflow Premium 1000", price: "99.99", category: "Apollo IA Workflow", description: "Producto digital premium Apollo Peak – Gana pasivo con IA", isActive: true, totalSales: 45, totalRevenue: "4499.55", createdAt: new Date(), stripeProductId: "prod_TfHL7fegK1Ly5S", stripePriceId: "price_1", currency: "USD" },
  { id: 2, name: "Apollo IA Workflow Premium 999", price: "109.99", category: "Apollo IA Workflow", description: "Producto digital premium Apollo Peak – Gana pasivo con IA", isActive: true, totalSales: 32, totalRevenue: "3519.68", createdAt: new Date(), stripeProductId: "prod_TfHLwPYiqoC2Qz", stripePriceId: "price_2", currency: "USD" },
  { id: 3, name: "Apollo IA Workflow Premium 998", price: "119.99", category: "Apollo IA Workflow", description: "Producto digital premium Apollo Peak – Gana pasivo con IA", isActive: true, totalSales: 28, totalRevenue: "3359.72", createdAt: new Date(), stripeProductId: "prod_TfHLEiwNUTu6TE", stripePriceId: "price_3", currency: "USD" },
  { id: 4, name: "Apollo IA Workflow Premium 997", price: "129.99", category: "Apollo IA Workflow", description: "Producto digital premium Apollo Peak – Gana pasivo con IA", isActive: true, totalSales: 25, totalRevenue: "3249.75", createdAt: new Date(), stripeProductId: "prod_TfHLXGqZU4ClLh", stripePriceId: "price_4", currency: "USD" },
  { id: 5, name: "Apollo IA Workflow Premium 996", price: "139.99", category: "Apollo IA Workflow", description: "Producto digital premium Apollo Peak – Gana pasivo con IA", isActive: true, totalSales: 22, totalRevenue: "3079.78", createdAt: new Date(), stripeProductId: "prod_TfHLVrpfSmg51o", stripePriceId: "price_5", currency: "USD" },
];

export const ecommerceRouter = router({
  // Get all products with pagination
  getProducts: publicProcedure
    .input(
      z.object({
        limit: z.number().default(20),
        offset: z.number().default(0),
        category: z.string().optional(),
        search: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      let filtered = MOCK_PRODUCTS;

      if (input.category) {
        filtered = filtered.filter((p) => p.category === input.category);
      }

      if (input.search) {
        filtered = filtered.filter(
          (p) =>
            p.name.toLowerCase().includes(input.search!.toLowerCase()) ||
            p.description.toLowerCase().includes(input.search!.toLowerCase())
        );
      }

      const result = filtered.slice(input.offset, input.offset + input.limit);

      return {
        products: result,
        total: filtered.length,
      };
    }),

  // Get single product
  getProduct: publicProcedure
    .input(z.number())
    .query(async ({ input }) => {
      return MOCK_PRODUCTS.find((p) => p.id === input) || null;
    }),

  // Add to cart
  addToCart: protectedProcedure
    .input(
      z.object({
        productId: z.number(),
        quantity: z.number().default(1),
      })
    )
    .mutation(async () => {
      return { success: true };
    }),

  // Get cart items
  getCart: protectedProcedure.query(async () => {
    return {
      items: [],
      total: "0.00",
    };
  }),

  // Remove from cart
  removeFromCart: protectedProcedure
    .input(z.number())
    .mutation(async () => {
      return { success: true };
    }),

  // Create order
  createOrder: protectedProcedure
    .input(
      z.object({
        items: z.array(
          z.object({
            productId: z.number(),
            quantity: z.number(),
            price: z.string(),
          })
        ),
        total: z.string(),
        paymentMethod: z.enum(["stripe", "qr", "link", "crypto"]),
      })
    )
    .mutation(async () => {
      return {
        orderId: 1,
        success: true,
      };
    }),

  // Get user orders
  getOrders: protectedProcedure.query(async () => {
    return [];
  }),

  // Get downloads for user
  getDownloads: protectedProcedure.query(async () => {
    return [];
  }),

  // Record download
  recordDownload: protectedProcedure
    .input(
      z.object({
        downloadId: z.number(),
      })
    )
    .mutation(async () => {
      return {
        url: "https://example.com/download",
        success: true,
      };
    }),

  // Create payment
  createPayment: protectedProcedure
    .input(
      z.object({
        orderId: z.number(),
        stripePaymentId: z.string(),
        amount: z.string(),
        method: z.string(),
      })
    )
    .mutation(async () => {
      return { success: true };
    }),

  // Confirm payment
  confirmPayment: protectedProcedure
    .input(
      z.object({
        orderId: z.number(),
        stripePaymentId: z.string(),
      })
    )
    .mutation(async () => {
      return { success: true };
    }),
});
