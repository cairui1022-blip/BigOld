import { z } from 'zod';
import { DATE_KINDS } from './viewpointDates.ts';

export const DateDetailsSchema = z.object({
  kind: z.enum(DATE_KINDS).optional(),
  firstPublishedOn: z.iso.date().optional(),
  republishedOn: z.iso.date().optional(),
});
