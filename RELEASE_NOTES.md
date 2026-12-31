# Potts Relationship Matrix 0.2.0

For webtrees 2.2.7 and 2.2.8 (PHP 8.3 or later).

- Open **Show relationships in photo** directly from eligible media record pages and individual header photographs. The existing chart opens with the selected photo and reference person, including visible family links.
- On pages containing multiple photographs, the action identifies the actual image's media record instead of inferring it from a name or caption.
- Respect the configured chart access level and current viewer's explicit media associations. The action is omitted when fewer than two eligible people can be compared.
- Prevent empty, unavailable or privacy-filtered photo selections from displaying stale manual selections or unrelated graphs.

The shortcuts use the native webtrees footer extension point and compatible page markup. If a custom theme does not provide that markup, the chart's existing media selector remains available. Photo mode supports up to 16 visible linked people; manual selection supports eight. Back up before upgrading and review privacy on your own tree.

Install the single ZIP in `modules_v4/potts-relationship-matrix` or upgrade via Custom Module Manager.

