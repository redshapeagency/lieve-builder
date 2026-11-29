# Lieve Builder

[![Version 1.0.4](https://img.shields.io/badge/version-1.0.4-8044E3?style=flat-square)](#changelog)
[![WordPress 6.5+](https://img.shields.io/badge/WordPress-6.5%2B-21759B?style=flat-square&logo=wordpress&logoColor=white)](https://wordpress.org/)
[![PHP 7.4+](https://img.shields.io/badge/PHP-7.4%2B-777BB4?style=flat-square&logo=php&logoColor=white)](https://www.php.net/)
[![Original code license: GPL-2.0-or-later](https://img.shields.io/badge/Original_code-GPL--2.0--or--later-16C6C0?style=flat-square)](LICENSE.txt)
[![By TheOneWP](https://img.shields.io/badge/by-TheOneWP-8044E3?style=flat-square)](https://www.theonewp.com)

Lieve Builder is a WordPress theme by TheOneWP with a visual editor for pages, templates, and reusable components. Build responsive layouts with shared design libraries and WordPress content.

[Install](#quick-start) · [Builder](#the-builder) · [Templates](#templates-and-components) · [Updates and rollback](#github-updates) · [Changelog](#changelog)

> [!IMPORTANT]
> Use a test site and keep a backup before activating or updating the theme. Public distribution requires release acceptance.

## Quick start

1. In WordPress, open **Appearance → Themes → Add New → Upload Theme** and install `lieve-builder.zip`.
2. Activate **Lieve Builder**. Activation changes the site's presentation. Set up Header and Footer templates if your site uses them.
3. Open a page, choose **Edit with Lieve**, and add your content. Use **Save** to persist changes and **Preview** to inspect the full page.
4. Enable more content types in **LieveBuilder → Settings → Builder**. The editor is enabled for Pages by default. Templates are managed separately.

The theme requires **WordPress 6.5+** and **PHP 7.4+**. Release checks covered WordPress 6.5 with PHP 7.4 and 8.2, and WordPress 7.1.5 with PHP 8.2, 8.4, and 8.5. Browser automation covered Chromium, Firefox, and WebKit. Real Safari on desktop and iOS and touch behavior require separate confirmation.

## The builder

**LieveBuilder → Overview** links to recent work, shared libraries, and settings. In the editor, use **Elements** to find and pin widgets, **Structure** to rename and move them, and **SEO** or **Markup** for page-level settings. The Inspector organizes element controls under **Content**, **Style**, **Markup**, **Interact**, **Motion**, and **Condition**.

The default editor manages canvas selection, dragging, and keyboard focus from the builder workspace. Resize both sidebars, change the breakpoint, or adjust canvas zoom from the toolbar. Structure supports nested drag and drop, context menus, and copy and paste. Class pastes add assignments without duplicates.

The editor supports up to **400 elements per document**. Start with the native heading hierarchy and set your own spacing, typography, and layout. WordPress and integrations can supply their own styles. Responsive values cascade from the selected base breakpoint. Clearing an override restores the inherited value.

## Templates and components

Create templates from **LieveBuilder → Templates → Create New Template**. Types include Header, Footer, Single, Section, Component, Pop Up, Archive, Search Results, and Error Page. New templates and duplicates start inactive. Activate them when you are ready, including empty templates. Include rules match if any rule applies. A matching Exclude takes precedence. Sections can use a WordPress hook and priority.

Set conditions from the template list or the editor. In the editor, **Done** applies the dialog fields and **Save** persists them. Pages can assign Header and Footer templates directly.

Pop Ups have their own Style, Behavior, and Motion settings. The close button starts disabled. An automatic Pop Up needs matching conditions. A Pop Up set to **On interaction** opens through an Interact action. Enable Pop Ups in theme settings first.

For repeated layouts, right-click a container and choose **Create linked component…**. Save the page, then use **Edit shared model** to expose fields and add named slots. An instance can override exposed values and slot content. **Reset to model** and **Use model content** restore defaults. Saving the shared model updates linked instances and preserves their overrides. Missing or inactive models preserve instance data.

## Global libraries

| Library | What it manages |
| --- | --- |
| Responsive | Named breakpoints, viewport icons, and the base breakpoint |
| Variables | CSS variables, categories, responsive overrides, and linked scales |
| Colors | Palettes, light and dark values, variants, and contrast comparisons |
| Classes | Shared CSS, including responsive and state styles |
| Fonts | Local Google Fonts and custom WOFF2, WOFF, TTF, or OTF files |

Variables, Colors, and Classes have conditions, ordering, import and export, and recoverable Trash. Save changes in each manager. Export a backup before permanently deleting entries or replacing a library.

Assign classes in an element's **Markup** tab. Select an assigned class to edit its shared styles. Select **Element styles** to return to the current element. Visual class settings and CSS stay in sync.

## Queries, listings, and dynamic data

Use **LieveBuilder → Query Builder** to save and preview queries for posts, products, terms, authors, comments, or the current WordPress query. Use **Post ID** to filter a post's native ID. For custom fields, choose an available meta key or enter one manually.

Enable **Listing Builder** on a supported container and choose a saved query. Its children are the layout for one result. Bind supported fields, such as an element's Heading, to dynamic values. A listing can display a responsive grid or slider. Grid pagination and **Load more** use query totals for exact final-page detection.

Simple Tabs rows hold static text. Dynamic Data sources depend on the installed integrations and their adapters.

## Settings

Open **LieveBuilder → Settings**.

| Tab | Configuration |
| --- | --- |
| General | Native content widths and Pop Up defaults |
| Builder | Enabled content types and the editor's WordPress return link |
| Appearance | Interface accent colors |
| Markup | Default classes, identifiers, and Body or Main IDs |
| Head | Controls for tags from WordPress and integrations |
| Performance | CSS loading and font preloading |
| System | PHP execution, update checks, installation details, and Site Health |

**Save Settings** applies changes across tabs. **Cancel** restores saved values. Internal CSS is the default. Inline mode writes base declarations to element style attributes and uses stylesheets for rules such as breakpoints and states. External Files falls back to Internal CSS if storage is unavailable. Preload up to two local font faces.

## Custom Code and integrations

Custom Code provides separate fields for HTML/PHP, CSS, and JavaScript. The default canvas shows sanitized HTML and supported CSS. Authored JavaScript and PHP stay inactive there. An authorized user can choose **Isolated preview** to run the widget's JavaScript in a separate frame. Test page-wide styles and visitor interactions on the published page.

PHP execution on the public site starts disabled in **Settings → System**. It requires the appropriate administrator permissions, host policy, and an authorized save of the code. **PHP has full server access.** Full-page draft Preview keeps authored PHP disabled. Call-function interactions accept registered functions and JSON arguments.

WooCommerce widgets require WooCommerce and the expected page context. Configure WordPress email delivery for the contact form. Uploads, CAPTCHA, CRM, submissions storage, and payments need an integration.

## Save and recovery

**Cmd/Ctrl+S** saves the active page or manager. Shared libraries save separately. A pending shared class edit saves before the page. Private Recovery copies and WordPress Revisions provide additional recovery options. Session History supports Undo and Redo.

Full-page draft previews are account-private and expire after 15 minutes. SEO metadata output starts disabled. Lieve defers to supported active SEO plugins by default.

## Static Delivery beta

Static Delivery creates same-site snapshots for eligible anonymous requests. Generate a snapshot, have your host install the provided Nginx or Apache rules, then run **Verify Server**. The theme uses WP-Cron for regeneration. Dynamic requests, commerce pages, and unsupported output continue through WordPress.

## GitHub updates

Use **LieveBuilder → Settings → System → Check for updates** while Lieve or its child theme is active. The updater verifies GitHub's SHA-256 digest, the theme identity, the version, the ZIP layout, and the WordPress and PHP requirements. Each release uses one installable asset named `lieve-builder.zip`, with the root directory `lieve-builder/`. Use that asset for manual installation. Very old updaters that expect a versioned asset need a one-time manual update.

### Use the legacy editor

Save the page or confirm that Recovery has a copy. A site administrator can add this line to `wp-config.php`, before it loads `wp-settings.php`, and reopen the editor.

```php
define( 'LIEVE_LEGACY_EDITOR', true );
```

Both editors use the same saved documents and recovery copies. Remove the opt-out to return to the default. A boolean `false` in any of the former `LIEVE_EXPERIMENTAL_*` editor flags also selects legacy. Check those flags when switching back. On hosts with persistent PHP opcode caching, follow the host's procedure for reloading PHP configuration.

For a theme rollback, back up your files and database, then install the previous official ZIP through WordPress. Verify a representative page, its editor, and its Recovery state before resuming work.

## Release scope and licensing

Lieve Builder is licensed under [GPLv2 or later](LICENSE.txt). Motion uses Anime.js under the MIT license. The [notice](assets/vendor/animejs/NOTICE.md) and [license](assets/vendor/animejs/LICENSE.md) are included. Test integrations and hosting-specific features on your target environment.

## Changelog

### 1.0.4

- Updated: Made the parent-owned editor the default, including canvas selection, drag and drop, keyboard controls, and verified stylesheet loading.
- Updated: Made the Custom Code canvas passive. Authorized users can run widget JavaScript in an explicitly opened, isolated preview.
- Updated: Added a server-side opt-out to reopen the legacy editor with the same saved documents and recovery copies.
- Fixed: Preserved clicks on current canvas controls when another preview finishes loading after Undo.
- Fixed: Kept Offcanvas Close reachable by mouse when another widget follows the open panel.
- Fixed: Improved label contrast on Save and selected tabs in the editor.

### 1.0.3

- New: Branded builder startup screen with light/dark modes, reduced-motion support, loading recovery and a 900 ms minimum display time.
- Fixed: PHP 7.4 compatibility when rendering dynamic attributes in Custom Code.
- Fixed: Context menu access from Custom Code previews.
- Improved: Scrollable context menus with More actions and Back to top controls.
- Improved: Uniform widget cards with aligned labels and compact integration badges.
- Updated: GitHub release descriptions are fully user-managed, without mandatory migration notices.

### 1.0.2

- New: Standardized release packaging on lieve-builder.zip with GitHub SHA-256 verification and ZIP validation for WordPress updates.
- Fixed: Rendering delays in the visual editor.
- Fixed: Canvas scrolling while zoomed inside the builder.
- Fixed: Replaced GSAP with Anime.js for Lieve Motion, removing the GSAP dependency.

### 1.0.1

- Fixed: Custom Code preview initialization and dynamic data context after PHP queries.
- Improved: Draft recovery startup and consistent widget card sizing.
- Updated: Replaced the initial Overview with a permission-aware operational dashboard.
- New: Added verified GitHub release updates through WordPress.

### 1.0.0

- New: Initial commit.
