import {
  AuthorBox,
  BlockArea,
  defineTheme,
  EntryContent,
  FormattedDate,
  HeadTags,
  Image,
  Location,
  Menu,
  usePage,
  useThemeSettings,
  type LayoutProps,
  type Pagination,
  type PublicEntrySummary,
  type TemplateProps,
} from '@cleitext/theme-sdk';
import * as sdk from '@cleitext/theme-sdk';
import type { ReactNode } from 'react';
import { strings } from './strings.js';
import { AI_GUIDE } from './guide.js';
import { css as themeCss, editorCss } from './styles.js';
import { NETWORKS, profiles, settingName, type Profile } from './social.js';

/**
 * Canvas: a page-builder theme in the spirit of Elementor, made of blocks.
 * Pages are stacks of full-width sections (groups with `cv-*` classes, best
 * inserted from the site's patterns); everything stays editable in the block
 * editor. No JavaScript on the public site: the mobile menu is a <details>.
 */

/** The footer text, with `[text](address)` links (https, http, mailto, tel or a path of the site). */
function withLinks(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]{1,120})\]\(((?:https?:\/\/|mailto:|tel:|\/)[^\s)]{0,300})\)/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(
      <a key={m.index} href={m[2]}>
        {m[1]}
      </a>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

interface Settings extends Record<string, unknown> {
  logo?: string;
  favicon?: string;
  accentColor?: string;
  showTagline?: boolean;
  showPoweredBy?: boolean;
  footerText?: string;
  socialPlacement?: 'both' | 'footer' | 'none';
}

const FONTS =
  'https://fonts.bunny.net/css?family=inter:400,500,600,700,800|jetbrains-mono:400,600&display=swap';
const HEX = /^#[0-9a-f]{6}$/i;

/** The Cleitext mark, the default logo and site icon (unless the favicon setting is set). */
const MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="#0369a1"/><path d="M38.5 22.5 A13.5 13.5 0 1 0 38.5 41.5" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><rect x="43" y="19" width="5" height="26" rx="2.5" fill="#7dd3fc"/></svg>`;
const ICON = `data:image/svg+xml,${encodeURIComponent(MARK)}`;

/** Icon links to the site's social profiles; `className` says where (and when it fits, on small screens). */
function SocialLinks({ items, className }: { items: Profile[]; className: string }) {
  const page = usePage();
  const t = strings(page.locale);
  return (
    <ul className={`cv-social ${className}`} aria-label={t.socialProfiles}>
      {items.map(({ network, url }) => (
        <li key={network.key}>
          <a
            href={url}
            target="_blank"
            rel="me noopener"
            aria-label={t.socialOn(page.site.title, network.label)}
            title={network.label}
          >
            <svg viewBox={network.viewBox} aria-hidden="true" focusable="false">
              <path fill="currentColor" d={network.d} />
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** The theme SDK's language switcher (Cleitext 0.83), read as optional: older cores do not have it. */
const SharedSwitcher = (
  sdk as unknown as {
    LanguageSwitcher?: (props: {
      placement?: string;
      hint?: { style?: 'inline'; names?: 'code'; flags?: boolean };
      className?: string;
      fallback?: ReactNode;
    }) => ReactNode;
  }
).LanguageSwitcher;

function Layout({ head, css, children }: LayoutProps) {
  const page = usePage();
  const t = strings(page.locale);
  const settings = useThemeSettings<Settings>();
  const logo = settings.logo ? page.media.get(settings.logo) : undefined;
  const favicon = settings.favicon ? page.media.get(settings.favicon) : undefined;
  const accent =
    settings.accentColor && HEX.test(settings.accentColor) ? settings.accentColor : null;
  const primary = page.menus.primary ?? [];
  // Canvas's own list of language codes; with a language plugin (Cleitext 0.83) its switcher, in this look.
  const languages =
    page.locales.length > 1 ? (
      <ul className="cv-langs" aria-label={t.languages}>
        {page.locales.map((locale) => (
          <li key={locale.code}>
            <a
              href={locale.url}
              hrefLang={locale.code}
              lang={locale.code}
              aria-current={locale.current ? 'true' : undefined}
              title={locale.name}
            >
              {locale.code.slice(0, 2).toUpperCase()}
            </a>
          </li>
        ))}
      </ul>
    ) : null;
  const languageSwitcher = (placement: string) =>
    languages && typeof SharedSwitcher === 'function' ? (
      <SharedSwitcher
        placement={placement}
        hint={{ style: 'inline', names: 'code', flags: false }}
        className="cv-langs"
        fallback={languages}
      />
    ) : (
      languages
    );
  // Social profiles: in the header and the footer, the footer only, or nowhere.
  const social = settings.socialPlacement === 'none' ? [] : profiles(settings);
  const headerSocial = settings.socialPlacement === 'footer' ? [] : social;
  const hasMenu = primary.length > 0 || languages !== null;
  // Small screens: the icons stay in the bar when few enough fit, else they move into the menu panel.
  const fit =
    !hasMenu || headerSocial.length <= 2
      ? ' cv-fit-tablet cv-fit-phone'
      : headerSocial.length <= 4
        ? ' cv-fit-tablet'
        : '';

  return (
    <html lang={page.locale}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href={favicon?.url ?? ICON} />
        {favicon && <link rel="apple-touch-icon" href={favicon.url} />}
        <title>{head.title}</title>
        {head.description && <meta name="description" content={head.description} />}
        {head.robots && <meta name="robots" content={head.robots} />}
        {head.canonical && <link rel="canonical" href={head.canonical} />}
        {head.alternates.map((alt) => (
          <link key={alt.hreflang} rel="alternate" hrefLang={alt.hreflang} href={alt.href} />
        ))}
        {Object.entries(head.og).map(([property, content]) => (
          <meta key={property} property={property} content={content} />
        ))}
        <meta
          name="twitter:card"
          content={head.og['og:image'] ? 'summary_large_image' : 'summary'}
        />
        <meta name="theme-color" content="#ffffff" />
        <link rel="preconnect" href="https://fonts.bunny.net" />
        <link rel="stylesheet" href={FONTS} />
        <style dangerouslySetInnerHTML={{ __html: css }} />
        {accent && (
          // The lighter tones (gradients, eyebrows, soft backgrounds) follow the accent too.
          <style
            dangerouslySetInnerHTML={{
              __html: `:root{--cv-brand:${accent};--cv-brand-2:color-mix(in srgb,${accent} 70%,#fff);--cv-cursor:color-mix(in srgb,${accent} 45%,#fff);--cv-soft:color-mix(in srgb,${accent} 6%,#fff);--cv-tint:color-mix(in srgb,${accent} 14%,#fff);--cv-tint-2:color-mix(in srgb,${accent} 32%,#fff);--cv-deep:color-mix(in srgb,${accent} 70%,#000);--cv-deeper:color-mix(in srgb,${accent} 50%,var(--cv-navy))}`,
            }}
          />
        )}
        <HeadTags tags={head.tags} />
      </head>
      <body>
        <a className="cv-skip" href="#content">
          {t.skip}
        </a>
        <Location name="header">
          <header className="cv-header">
            <div className="cv-wrap cv-header-row">
              <a className="cv-brand" href={page.urls.home}>
                {logo ? (
                  <img className="cv-logo" src={logo.url} alt={page.site.title} />
                ) : (
                  <>
                    <span className="cv-mark" dangerouslySetInnerHTML={{ __html: MARK }} />
                    <span className="cv-sitename">{page.site.title}</span>
                  </>
                )}
              </a>
              {settings.showTagline === true && page.site.tagline && (
                <span className="cv-tagline">{page.site.tagline}</span>
              )}
              {/* Wide screens: a bar. Small screens: a panel that opens without JavaScript. */}
              <div className="cv-desktop">
                {primary.length > 0 && (
                  <nav className="cv-nav" aria-label={t.mainMenu}>
                    <Menu items={primary} />
                  </nav>
                )}
                {languageSwitcher('header')}
              </div>
              {headerSocial.length > 0 && (
                <SocialLinks items={headerSocial} className={`cv-social-head${fit}`} />
              )}
              {/* Blocks of the site in the header (Appearance → Areas), e.g. a shop's cart and search. */}
              <BlockArea name="header" className="cv-header-area" />
              {/* Small screens: the languages stay in the bar, beside the menu button (1.2.4). */}
              {languages && (
                <div className="cv-mobile cv-langs-bar">{languageSwitcher('mobile')}</div>
              )}
              {(primary.length > 0 || languages) && (
                <details className="cv-menu cv-mobile">
                  <summary>
                    <span className="cv-burger" aria-hidden="true" />
                    <span className="cv-sr">{t.menu}</span>
                  </summary>
                  <div className="cv-panel">
                    {primary.length > 0 && (
                      <nav className="cv-nav" aria-label={t.mainMenu}>
                        <Menu items={primary} />
                      </nav>
                    )}
                    {headerSocial.length > 0 && fit !== ' cv-fit-tablet cv-fit-phone' && (
                      <SocialLinks items={headerSocial} className={`cv-social-panel${fit}`} />
                    )}
                  </div>
                </details>
              )}
            </div>
            {/* A menu longer than the bar (long labels, many items): the panel, as on small screens. */}
            <script dangerouslySetInnerHTML={{ __html: FIT_MENU }} />
          </header>
        </Location>
        <main id="content">{children}</main>
        <Location name="footer">
          <footer className="cv-footer">
            <BlockArea name="footer" className="cv-wrap cv-footer-area" />
            <div className="cv-wrap cv-footer-bottom">
              {(page.menus.footer?.length ?? 0) > 0 && (
                <nav aria-label={t.footerMenu}>
                  <Menu items={page.menus.footer!} />
                </nav>
              )}
              <p>
                {settings.footerText
                  ? withLinks(settings.footerText)
                  : `© ${new Date().getFullYear()} ${page.site.title}`}
                {settings.showPoweredBy !== false && (
                  <>
                    {' '}
                    · {t.poweredBy} <a href="https://cleitext.com">Cleitext</a>
                  </>
                )}
              </p>
              {social.length > 0 && <SocialLinks items={social} className="cv-social-foot" />}
            </div>
          </footer>
        </Location>
      </body>
    </html>
  );
}

/**
 * Whether the content has its own h1 (a level 1 heading, an opening of a visual
 * editor, an h1 in HTML): then the page's title is not a second h1 (1.2.5).
 */
export function hasOwnH1(document: unknown): boolean {
  return /"level":1[,}]|"(?:tag|header_size|html_tag|titleTag|titleTagName)":"h1"|<h1[\s>]/i.test(
    JSON.stringify(document ?? null),
  );
}

function Index(props: TemplateProps) {
  const page = usePage();
  const t = strings(page.locale);
  switch (props.kind) {
    case 'entry': {
      const { entry } = props;
      const isPost = entry.type === 'article' || entry.type === 'post';
      // A visual editor (Fresco) may hide the title: then no header, and no second h1.
      const editorData = entry.document.editor?.data as
        { hideTitle?: unknown; hideFeatured?: unknown; layout?: unknown } | undefined;
      const hideTitle = editorData?.hideTitle === true;
      // Nor the featured image when the editor asks, or on its full-width and canvas layouts.
      const hideFeatured =
        editorData?.hideFeatured === true ||
        editorData?.layout === 'full' ||
        editorData?.layout === 'canvas';
      return (
        <Location name="single" entry={entry}>
          <article className="cv-entry">
            {!hideTitle && (
              <header className="cv-page-header cv-wrap">
                {isPost && entry.publishedAt && (
                  <p className="cv-meta">
                    <FormattedDate iso={entry.publishedAt} />
                    {entry.author && (
                      <>
                        {' · '}
                        {entry.author.url ? (
                          <a href={entry.author.url} rel="author">
                            {entry.author.displayName}
                          </a>
                        ) : (
                          entry.author.displayName
                        )}
                      </>
                    )}
                    {/* Its categories, so their archives are reachable from the post (1.2.1). */}
                    {(entry.terms.category ?? []).map((term, i) => (
                      <span key={term.slug}>
                        {i === 0 ? ' · ' : ', '}
                        <a href={term.url} rel="category tag">
                          {term.name}
                        </a>
                      </span>
                    ))}
                  </p>
                )}
                {hasOwnH1(entry.document) ? (
                  <p className="cv-title">{entry.title}</p>
                ) : (
                  <h1>{entry.title}</h1>
                )}
                {isPost && entry.excerpt && <p className="cv-page-lead">{entry.excerpt}</p>}
              </header>
            )}
            {entry.featuredImage && !hideFeatured && (
              <figure className="cv-featured cv-wrap">
                <Image media={entry.featuredImage} eager sizes="(min-width: 72rem) 72rem, 100vw" />
              </figure>
            )}
            <div className="entry-content">
              <EntryContent document={entry.document} />
            </div>
          </article>
        </Location>
      );
    }
    case 'archive':
      return (
        <Location name="archive">
          <div className="cv-listing">
            <header className="cv-page-header cv-wrap">
              <h1>{props.title}</h1>
              {props.description && !props.author && (
                <p className="cv-page-lead">{props.description}</p>
              )}
            </header>
            {props.author && (
              <div className="cv-wrap">
                <AuthorBox author={props.author} variant="page" />
              </div>
            )}
            <EntryList entries={props.entries} empty={t.nothingYet} more={t.readMore} />
            <PageLinks pagination={props.pagination} />
          </div>
        </Location>
      );
    case 'search':
      return (
        <Location name="archive">
          <div className="cv-listing">
            <header className="cv-page-header cv-wrap">
              <h1>{props.query ? t.resultsFor(props.query) : t.search}</h1>
              <form className="cv-search" role="search" action={page.urls.search} method="get">
                <label className="cv-sr" htmlFor="cv-q">
                  {t.search}
                </label>
                <input
                  id="cv-q"
                  type="search"
                  name="q"
                  defaultValue={props.query ?? ''}
                  placeholder={t.searchPlaceholder}
                />
                <button type="submit">{t.search}</button>
              </form>
            </header>
            <EntryList
              entries={props.entries}
              empty={props.query ? t.noResults : t.typeToSearch}
              more={t.readMore}
            />
            <PageLinks pagination={props.pagination} />
          </div>
        </Location>
      );
    case '404':
      return (
        <div className="cv-wrap cv-message">
          <p className="cv-big">404</p>
          <h1>{t.notFoundTitle}</h1>
          <p>{t.notFoundText}</p>
          <p>
            <a className="cv-button" href={page.urls.home}>
              {t.backHome}
            </a>
          </p>
        </div>
      );
    case 'maintenance':
      return (
        <div className="cv-wrap cv-message">
          <h1>{t.maintenanceTitle}</h1>
          <p>{t.maintenanceText}</p>
        </div>
      );
  }
}

function EntryList({
  entries,
  empty,
  more,
}: {
  entries: PublicEntrySummary[];
  empty: string;
  more: string;
}) {
  if (entries.length === 0) return <p className="cv-wrap cv-empty">{empty}</p>;
  return (
    <ul className="cv-wrap cv-posts">
      {entries.map((entry, index) => (
        <li key={entry.id} className="cv-post">
          {entry.image && (
            <a href={entry.url} tabIndex={-1} aria-hidden="true" className="cv-post-image">
              <Image
                media={entry.image}
                alt=""
                eager={index === 0}
                sizes="(max-width: 760px) 100vw, 400px"
              />
            </a>
          )}
          <div className="cv-post-body">
            {entry.publishedAt && (
              <p className="cv-meta">
                <FormattedDate iso={entry.publishedAt} />
              </p>
            )}
            <h2>
              <a href={entry.url}>{entry.title}</a>
            </h2>
            {entry.highlight ? (
              <p>
                {entry.highlight.map((part, i) =>
                  part.match ? <mark key={i}>{part.text}</mark> : <span key={i}>{part.text}</span>,
                )}
              </p>
            ) : (
              entry.excerpt && <p>{entry.excerpt}</p>
            )}
            <a className="cv-more" href={entry.url} aria-hidden="true" tabIndex={-1}>
              {more} →
            </a>
          </div>
        </li>
      ))}
    </ul>
  );
}

function PageLinks({ pagination }: { pagination: Pagination }) {
  const t = strings(usePage().locale);
  if (pagination.totalPages <= 1) return null;
  return (
    <nav className="cv-wrap cv-pages" aria-label={t.pagination}>
      {pagination.prevUrl ? <a href={pagination.prevUrl}>← {t.newer}</a> : <span />}
      <span>{t.pageOf(pagination.page, pagination.totalPages)}</span>
      {pagination.nextUrl ? <a href={pagination.nextUrl}>{t.older} →</a> : <span />}
    </nav>
  );
}

export const theme = defineTheme({
  slug: 'canvas',
  name: 'Canvas',
  version: '1.1.1',
  description:
    'A page-builder theme: full-width sections, cards, icons and ready-made patterns, edited with blocks.',
  menuLocations: { primary: 'Main menu', footer: 'Footer menu' },
  settingsSections: [
    { id: 'site', label: { en: 'Site', it: 'Sito' } },
    {
      id: 'social',
      label: { en: 'Social profiles', it: 'Profili social' },
      description: {
        en: 'Full addresses of your profiles, starting with https://. Networks left empty get no icon.',
        it: 'Gli indirizzi completi dei tuoi profili, che iniziano con https://. I social lasciati vuoti non hanno icona.',
      },
    },
  ],
  settings: [
    { name: 'logo', type: 'media', section: 'site', label: { en: 'Logo', it: 'Logo' } },
    {
      name: 'favicon',
      type: 'media',
      section: 'site',
      label: { en: 'Site icon (favicon)', it: 'Icona del sito (favicon)' },
      help: {
        en: 'A square PNG, at least 512×512 px. Empty: the Cleitext mark.',
        it: 'Un PNG quadrato, almeno 512×512 px. Vuoto: il marchio di Cleitext.',
      },
    },
    {
      name: 'accentColor',
      type: 'text',
      section: 'site',
      label: { en: 'Brand color', it: 'Colore del marchio' },
      help: { en: 'Hexadecimal, e.g. #0369a1', it: 'Esadecimale, es. #0369a1' },
      maxLength: 7,
    },
    {
      name: 'showTagline',
      type: 'boolean',
      section: 'site',
      label: { en: 'Show the tagline next to the logo', it: 'Mostra il motto accanto al logo' },
      default: false,
    },
    {
      name: 'footerText',
      type: 'text',
      section: 'site',
      label: { en: 'Footer text', it: 'Testo del piè di pagina' },
      help: {
        en: 'A link is written as [text](https://address).',
        it: 'Un link si scrive [testo](https://indirizzo).',
      },
      maxLength: 300,
    },
    {
      name: 'showPoweredBy',
      type: 'boolean',
      section: 'site',
      label: {
        en: 'Show “Made with Cleitext” in the footer',
        it: 'Mostra «Realizzato con Cleitext» nel piè di pagina',
      },
      default: true,
    },
    ...NETWORKS.map((network) => ({
      name: settingName(network),
      type: 'url' as const,
      section: 'social',
      label: network.label,
    })),
    {
      name: 'socialPlacement',
      type: 'choice',
      section: 'social',
      label: { en: 'Show the icons', it: 'Mostra le icone' },
      display: 'buttons',
      options: [
        { value: 'both', label: { en: 'Header and footer', it: 'Testata e piè di pagina' } },
        { value: 'footer', label: { en: 'Footer only', it: 'Solo piè di pagina' } },
        { value: 'none', label: { en: 'Off', it: 'No' } },
      ],
      default: 'both',
    },
  ],
  areas: { header: 'Header (right side)', footer: 'Footer' },
  templates: { index: Index },
  Layout,
  css: themeCss,
  editorCss,
  aiGuide: AI_GUIDE,
});

/**
 * The header's bar folds into the menu panel when it does not fit the width,
 * not only below 960px: e.g. French or German labels at 1024px. Measured
 * with the bar shown, on load, on resize and once the fonts are in.
 */
const FIT_MENU =
  "(function(){var h=document.currentScript&&document.currentScript.parentElement;if(!h)return;var r=h.querySelector('.cv-header-row');if(!r)return;function f(){h.classList.remove('cv-folded');if(window.innerWidth>960&&r.scrollWidth>r.clientWidth+1)h.classList.add('cv-folded')}f();window.addEventListener('resize',f);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(f)})();";

export default theme;
