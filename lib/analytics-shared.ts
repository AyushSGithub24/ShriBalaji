import { z } from "zod";

export const campaignValue = z
  .string()
  .regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/i)
  .max(64)
  .refine((value) => !/\d{8,}/.test(value));
export const attribution = z.object({
  visit: z.string().uuid(),
  source: campaignValue,
  medium: campaignValue,
  campaign: campaignValue,
});

export const shopPath = z
  .string()
  .max(130)
  .regex(
    /^\/$|^\/(?:wallpaper|collections|product|awards|category|business-printing|featured)(?:\/[a-z0-9-]+)?$|^\/(?:shop|cart|checkout|contact|wall-sets)$/,
  );

export const eventInput = attribution.extend({
  type: z.enum(["view", "click", "bag"]),
  page: shopPath,
  target: z
    .union([
      shopPath,
      z.enum([
        "add-to-bag",
        "wall-preview",
        "wall-studio",
        "checkout",
        "pay-online",
        "place-cod",
        "menu",
        "collection",
      ]),
    ])
    .optional(),
});
export type Attribution = z.infer<typeof attribution>;
