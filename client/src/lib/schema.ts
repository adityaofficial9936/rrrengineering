import { z } from "zod";
export const schema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z
    .string()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  email: z.union([z.literal(""), z.string().email().max(254)]).optional(),
  interest: z.string().trim().min(2).max(140),
  requirement: z.string().max(240).optional(),
  city: z.string().trim().min(2).max(80),
  message: z.string().max(1500).optional(),
  website: z.literal("").optional(),
});
export type Lead = z.infer<typeof schema>;
