/**
 * The title area of lists (Zenit 1.3.3): a category or tag shows its term's
 * description, the structure of Customize decides what is shown and in which
 * order, and the theme's English default texts (search texts, «By») follow
 * the page's language.
 *
 * Run from the Cleitext checkout: `node_modules/.bin/vitest run --root ../cleitext-catalog/themes/zenit`.
 */
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  PageProvider,
  type PageContext,
  type PublicEntrySummary,
  type TemplateProps,
} from '@cleitext/theme-sdk';
import theme from '../src/index.js';
import { strings } from '../src/strings.js';

const post: PublicEntrySummary = {
  id: '00000000-0000-4000-8000-000000000001',
  type: 'article',
  locale: 'it',
  title: 'Articolo',
  url: '/articolo',
  publishedAt: '2026-09-01T10:00:00Z',
  excerpt: 'Testo.',
  author: { id: 'u1', displayName: 'Serena', url: '/author/serena' },
  image: null,
};

/** A Customize structure: these elements shown, in this order. */
const shown = (...items: string[]) => items.map((item) => ({ item, enabled: true }));

const pagination = { page: 1, totalPages: 1, prevUrl: null, nextUrl: null };

function render(view: TemplateProps, options: Record<string, unknown> = {}, locale = 'it'): string {
  const themeSettings = Object.fromEntries(
    Object.entries(options).map(([key, value]) => [
      key.replace(/-([a-z0-9])/g, (_, ch: string) => ch.toUpperCase()),
      value,
    ]),
  );
  const page = {
    site: {
      id: 's1',
      title: 'Sito',
      tagline: '',
      origin: 'https://example.com',
      timezone: 'Europe/Rome',
      dateStyle: 'long',
    },
    locale,
    locales: [],
    menus: {},
    urls: { home: '/', search: '/search' },
    view,
    media: new Map(),
    themeSettings,
  } as unknown as PageContext;
  const Index = theme.templates!.index!;
  return renderToStaticMarkup(
    <PageProvider value={page}>
      <theme.Layout head={{ title: 'x', alternates: [], og: {}, tags: [] } as never} css="">
        <Index {...(view as never)} />
      </theme.Layout>
    </PageProvider>,
  );
}

const category = (description: string | null): TemplateProps =>
  ({
    kind: 'archive',
    title: 'Islam',
    term: { taxonomy: 'category', slug: 'islam', name: 'Islam', description },
    entries: [post],
    pagination,
  }) as never;

const area = (html: string) =>
  /<section class="zn-archive-description">(.*?)<\/section>/s.exec(html)?.[1] ?? '';

describe('Zenit title area', () => {
  it("shows a category's description under its title", () => {
    const html = area(render(category('Il Corano e il sufismo.\n\nSeconda parte.')));
    expect(html).toBe(
      '<h1 class="page-title zn-archive-title">Islam</h1><p>Il Corano e il sufismo.</p><p>Seconda parte.</p>',
    );
  });

  it('shows no empty paragraph without a description', () => {
    expect(area(render(category(null)))).toBe('<h1 class="page-title zn-archive-title">Islam</h1>');
  });

  it("follows the structure's order and leaves out what is turned off", () => {
    const only = render(category('Testo.'), {
      'zn-dynamic-archive-post-structure': [
        ...shown('zn-dynamic-archive-post-description'),
        { item: 'zn-dynamic-archive-post-title', enabled: false },
      ],
    });
    expect(area(only)).toBe('<p>Testo.</p>');
    const swapped = render(category('Testo.'), {
      'zn-dynamic-archive-post-structure': shown(
        'zn-dynamic-archive-post-description',
        'zn-dynamic-archive-post-title',
      ),
    });
    expect(area(swapped)).toBe('<p>Testo.</p><h1 class="page-title zn-archive-title">Islam</h1>');
  });

  const search = (found: boolean): TemplateProps =>
    ({ kind: 'search', query: 'dao', entries: found ? [post] : [], pagination }) as never;
  const withDescription = {
    'section-search-page-title-structure': shown(
      'section-search-page-title-title',
      'section-search-page-title-description',
    ),
  };

  it('translates the default search texts into the page language', () => {
    const zh = area(render(search(true), withDescription, 'zh-CN'));
    expect(zh).toContain('搜索结果： <span>dao</span>');
    expect(zh).toContain('<p>以下是您的搜索结果。</p>');
    const it_ = area(render(search(false), withDescription, 'it'));
    expect(it_).toContain(strings('it').searchNotFoundText);
    const en = area(render(search(true), withDescription, 'en'));
    expect(en).toContain('Search Results for: <span>dao</span>');
    expect(en).toContain('<p>Here are the search results for your search.</p>');
  });

  it("keeps the site's own search texts", () => {
    const html = area(
      render(
        search(true),
        {
          ...withDescription,
          'section-search-page-title-custom-title': 'Trovato:',
          'section-search-page-title-found-custom-description': 'Buona lettura.',
        },
        'zh-CN',
      ),
    );
    expect(html).toContain('Trovato: <span>dao</span>');
    expect(html).toContain('<p>Buona lettura.</p>');
  });

  it('knows Chinese, French, German and Spanish besides English and Italian', () => {
    expect(strings('zh-CN').by).toBe('作者');
    expect(strings('fr').by).toBe('Par');
    expect(strings('de-DE').by).toBe('Von');
    expect(strings('es').by).toBe('Por');
    expect(strings('pt').by).toBe('By');
  });
});
