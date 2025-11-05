import { z } from 'zod';

export const DriverIdSchema = z.object({
  id: z.uuidv4()
});
