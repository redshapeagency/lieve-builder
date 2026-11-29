=== Lieve Builder ===
Contributors: lieve-builder
Requires at least: 6.5
Requires PHP: 7.4
Stable tag: 1.0.4
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

WordPress theme by TheOneWP with an integrated visual builder for pages, templates and linked components.

== Description ==

Build WordPress pages, templates, and reusable components with the visual editor by TheOneWP. Arrange widgets in Structure, style them at responsive breakpoints, and use shared classes, color palettes, variables, and locally hosted fonts.

* Assign templates with display conditions and reuse linked component models with exposed fields and slots.
* Build listings from saved queries and bind supported fields to WordPress data.
* Configure element interactions, Motion timelines, page SEO, and markup.
* Review changes with private previews, Recovery copies, and WordPress Revisions.

The editor supports up to 400 elements per document. Simple Tabs rows hold static text. Lieve Builder requires WordPress 6.5 and PHP 7.4. Release testing also covered newer PHP versions through 8.5 and the Chromium, Firefox, and WebKit engines. Real Safari and touch behavior need separate confirmation.

Use a test site and keep backups. Public distribution requires release acceptance.

== Installation ==

1. In Appearance > Themes > Add New > Upload Theme, install lieve-builder.zip and activate Lieve Builder.
2. Open a page, choose Edit with Lieve, then add content and Save.
3. Use Preview to inspect the full page. Configure other content types in LieveBuilder > Settings > Builder.

== Frequently Asked Questions ==

= What does Custom Code run in the editor? =

The default canvas shows sanitized HTML and supported CSS. Authored PHP and JavaScript stay inactive in the canvas. Authorized users can run widget JavaScript in Isolated preview. Public PHP execution starts disabled in Settings > System and requires approved code. PHP has full server access.

= How do I use the legacy editor? =

Save or check Recovery before leaving the editor. A site administrator can set LIEVE_LEGACY_EDITOR to the boolean true in wp-config.php and reopen the editor. Both modes share saved documents and recovery copies. See README.MD for earlier flag behavior and host caching.

= How do I update or roll back? =

Use LieveBuilder > Settings > System > Check for updates. WordPress verifies the release SHA-256 digest. Very old updaters need a one-time manual update. For a full rollback, make a backup, install the previous official ZIP, and check your page and Recovery state.

= Does Static Delivery require host configuration? =

Yes. Have your host install the site-specific server rules, generate a snapshot, and run Verify Server. Only eligible anonymous requests can use snapshots.

== License and Third-Party Assets ==

Lieve Builder uses GPLv2 or later. Motion bundles Anime.js under MIT. See LICENSE.txt and assets/vendor/animejs/NOTICE.md.

== Changelog ==

= 1.0.4 =
* Updated: Made the parent-owned editor the default, including canvas selection, drag and drop, keyboard controls, and verified stylesheet loading.
* Updated: Made the Custom Code canvas passive. Authorized users can run widget JavaScript in an explicitly opened, isolated preview.
* Updated: Added a server-side opt-out to reopen the legacy editor with the same saved documents and recovery copies.
* Fixed: Preserved clicks on current canvas controls when another preview finishes loading after Undo.
* Fixed: Kept Offcanvas Close reachable by mouse when another widget follows the open panel.
* Fixed: Improved label contrast on Save and selected tabs in the editor.

= 1.0.3 =
* New: Branded builder startup screen with light/dark modes, reduced-motion support, loading recovery and a 900 ms minimum display time.
* Fixed: PHP 7.4 compatibility when rendering dynamic attributes in Custom Code.
* Fixed: Context menu access from Custom Code previews.
* Improved: Scrollable context menus with More actions and Back to top controls.
* Improved: Uniform widget cards with aligned labels and compact integration badges.
* Updated: GitHub release descriptions are fully user-managed, without mandatory migration notices.

= 1.0.2 =
* New: Standardized release packaging on lieve-builder.zip with GitHub SHA-256 verification and ZIP validation for WordPress updates.
* Fixed: Rendering delays in the visual editor.
* Fixed: Canvas scrolling while zoomed inside the builder.
* Fixed: Replaced GSAP with Anime.js for Lieve Motion, removing the GSAP dependency.

= 1.0.1 =
* Fixed: Custom Code preview initialization and dynamic data context after PHP queries.
* Improved: Draft recovery startup and consistent widget card sizing.
* Updated: Replaced the initial Overview with a permission-aware operational dashboard.
* New: Added verified GitHub release updates through WordPress.

= 1.0.0 =
* New: Initial commit.
