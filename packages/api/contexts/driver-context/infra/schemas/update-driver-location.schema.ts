
import { z } from 'zod';

export const UpdateDriverLocationSchema = z.object({
  latitude: z.number().min(-90).max(90).or(z.string()),
  longitude: z.number().min(-180).max(180).or(z.string()),
}).strict();
