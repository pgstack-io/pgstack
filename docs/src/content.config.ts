import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: (context) => docsSchema({
    extend: z.object({
      image: z.string().optional(),
      keywords: z.array(z.string()).optional(),
    }),
  })(context).transform((data) => ({
    ...data,
    head: [
      ...data.head,
      ...(data.image ? [{ tag: 'meta' as const, attrs: { property: 'og:image', content: new URL(data.image, 'https://pgstack.io/').href } }] : []),
      ...(data.keywords ? [{ tag: 'meta' as const, attrs: { name: 'keywords', content: data.keywords.join(', ') } }] : []),
    ],
  })) }),
};
