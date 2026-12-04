import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import sitemap from '@astrojs/sitemap';
import externalLinks from './src/utils/external-links.mjs';

export default defineConfig({
  site: 'https://pgstack.io',
  base: '/docs',
  trailingSlash: 'never',
  markdown: { processor: unified({ smartypants: false, rehypePlugins: [externalLinks] }) },
  integrations: [
    sitemap({ serialize: (item) => ({ ...item, url: item.url.replace(/\/$/, '') }) }),
    starlight({
    title: 'PgStack',
    logo: { src: './public/images/brand/pgstack-logo.png', alt: 'PgStack', replacesTitle: true },
    favicon: '/images/brand/favicon.ico',
    customCss: ['./src/styles/custom.css'],
    components: { Head: './src/components/Head.astro', PageTitle: './src/components/PageTitle.astro', Footer: './src/components/Footer.astro', SocialIcons: './src/components/SocialIcons.astro' },
    social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/pgstack-io/pgstack' }],
    sidebar: [
      { slug: 'index', label: 'PgStack Docs' },
      { label: 'Access', items: [
        { slug: 'access', label: 'Overview' }, { slug: 'access/quickstart' },
        { slug: 'access/configuration' }, { slug: 'access/sessions' },
        { slug: 'access/ai-agents' }, { slug: 'access/cli' }, { slug: 'access/faq' },
      ] },
      { label: 'Audit', items: [
        { slug: 'audit', label: 'Overview' },
        { slug: 'audit/quickstart' },
        { slug: 'audit/upstream-postgresql' },
        { label: 'Hosting platforms', collapsed: false, items: [
          { slug: 'audit/hosting/supabase' }, { slug: 'audit/hosting/neon' }, { slug: 'audit/hosting/aws' },
          { slug: 'audit/hosting/gcp' }, { slug: 'audit/hosting/render' }, { slug: 'audit/hosting/digitalocean' },
          { slug: 'audit/hosting/self-managed' },
        ] },
        { label: 'ORM integrations', collapsed: false, items: [
          { slug: 'audit/orms/prisma' }, { slug: 'audit/orms/drizzle' }, { slug: 'audit/orms/typeorm' },
          { slug: 'audit/orms/supabase-js' }, { slug: 'audit/orms/mikro-orm' },
          { slug: 'audit/orms/rails' }, { slug: 'audit/orms/sqlalchemy' }, { slug: 'audit/orms/django' },
        ] },
        { slug: 'audit/query-change-history' },
        { slug: 'audit/faq' },
      ] },
      { slug: 'alternatives', attrs: { class: 'pg-sidebar-page' } },
      { slug: 'self-hosting', attrs: { class: 'pg-sidebar-page' } },
      { slug: 'changelog', attrs: { class: 'pg-sidebar-page' } },
    ],
  })],
});
