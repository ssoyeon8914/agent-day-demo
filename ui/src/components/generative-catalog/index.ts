import { defineCatalog } from '@json-render/core';
import { schema } from '@json-render/react/schema';
import { z } from 'zod';

export const blocks = {
  Stack: z.strictObject({}),
  Card: z.strictObject({}),
  Metric: z.strictObject({
    ref: z.string().regex(/^result-[1-9]\d?$/),
    label: z.string().max(100).nullable(),
    value: z.number().nullable(),
    unit: z.string().max(50).nullable(),
  }),
  Badge: z.strictObject({ text: z.string().max(100) }),
  Text: z.strictObject({ text: z.string().max(200) }),
  DataTable: z.strictObject({ query: z.string() }),
};

export const catalog = defineCatalog(schema, {
  components: {
    Stack: { props: blocks.Stack, description: 'Vertical group of answer blocks.' },
    Card: { props: blocks.Card, description: 'Container around answer blocks.' },
    Metric: { props: blocks.Metric, description: 'One numeric result. Use the result ref; label, value, and unit must be null.' },
    Badge: { props: blocks.Badge, description: 'A short label supplied by the app.' },
    Text: { props: blocks.Text, description: 'An explanatory message supplied by the app.' },
    DataTable: { props: blocks.DataTable, description: 'Paginated results. Set query to the tool result ref, not SQL.' },
  },
  actions: {},
});
