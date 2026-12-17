import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

const defaultPreviewImage = '/images/preview.png';

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: (context) => docsSchema({
    extend: z.object({
      image: z.string().optional(),
      keywords: z.array(z.string()).optional(),
    }),
  })(context).transform((data) => {
    const previewImage = new URL(data.image ?? defaultPreviewImage, 'https://pgstack.io/').href;

    return {
      ...data,
      head: [
        ...data.head,
        { tag: 'meta' as const, attrs: { property: 'og:image', content: previewImage } },
        { tag: 'meta' as const, attrs: { name: 'twitter:image', content: previewImage } },
        ...(data.keywords ? [{ tag: 'meta' as const, attrs: { name: 'keywords', content: data.keywords.join(', ') } }] : []),
      ],
    };
  }) }),
};
