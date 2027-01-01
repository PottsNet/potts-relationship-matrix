# Potts Relationship Matrix

**Version 0.2.1:** fixes a module-loading warning that can prevent installation on webtrees 2.2.9. Retains direct photo relationship actions and viewer-specific privacy checks.

Potts Relationship Matrix is a custom module for webtrees 2.2.x that explores multiple relationships between a selected group of people.

The project is inspired by GeneWeb's Relation Matrix, but is implemented natively for webtrees and uses webtrees records, privacy rules and relationship naming.

## Features

- Select up to eight visible individuals manually from a webtrees tree.
- Build an N × N relationship matrix.
- Calculate blood/ancestral relationships through common ancestors.
- Group the two members of an ancestral couple into one genealogical relationship route where they lead through the same descendant path.
- Preserve genuinely different relationship routes caused by pedigree collapse or independent ancestral connections.
- Calculate broader family-link paths, including spouses, using the webtrees relationship graph.
- Show the closest relationship, relationship-route count, common-ancestor count and generation information in matrix cells.
- Open a pair analysis showing grouped relationship routes.
- Display pair relationships as a merged pedigree-style graphical relationship chart.
- **Graph selected people** from an ancestor or ancestral family shared by everyone.
- **Graph connected relationships** even when no single ancestor is shared by every selected person.
- **Relationships in a photo** from the individuals explicitly linked to a webtrees media record.
- Draw multi-person and connected graphs top-down and reuse webtrees' native person cards.
- Merge overlapping descendant branches and repeated family connections.
- Label selected people relative to **Person 1**, for example `elder brother`, `first cousin` or `second cousin`.
- Distinguish parent-child descent from spouse/partner links in the connected graph.
- Display explicit GEDCOM event associations as separate historical/context links when the associated person is present in the connected graph.
- Toggle photos, dates/places, relationship labels, ancestor highlighting and fit-to-width.
- Use webtrees relationship labels and privacy checks rather than maintaining a separate genealogy database.

## Relationship modes

### Blood / common ancestors

This mode builds ancestor paths for each selected person and combines paths that meet at a common ancestor. Paths that reduce to the same descendant-family sequence are grouped into one **relationship route**.

For example, two full siblings normally have two common ancestors — their two parents — but only one sibling relationship route. Likewise, ordinary first cousins may share two grandparents while still having one cousin relationship route. A second independent ancestral branch remains a separate route.

### All family links

This mode searches the visible webtrees family graph and may include spouse links. It is useful for finding connections that are genealogically meaningful even when two people do not share a known common ancestor.

## Pair graphical relationship view

Click a non-diagonal relationship-matrix cell to open the pair analysis. The graphical relationship view uses webtrees' own `chart-box` renderer, so cards follow the active webtrees theme and the tree's chart-box settings.

Shared people are merged where practical. Selected people receive endpoint highlighting and common ancestors receive separate highlighting. Where two common ancestors form the same grouped route, they are treated as one shared ancestral family.

The default presentation keeps person cards at their normal readable size and allows scrolling where necessary. **Fit chart to width** can still be enabled manually when an overview is more useful than full-size cards.

## Multi-person shared ancestry graph

Select at least three people and choose **Graph selected people**. The module calculates the ancestors shared by every selected person before drawing the graph.

The default **Nearest shared ancestor** mode selects the closest shared ancestor or ancestral family according to the generation distances from all selected people. If two ancestors are reached through the same descendant-family paths, they are grouped as one shared ancestral family — for example, a shared grandparent couple.

The graph is drawn top-down. Shared ancestor cards appear at the top, subsequent generations are arranged on rows below them and selected people appear further down the descendant branches. Intermediate people and overlapping branches are merged so the result behaves like one pedigree network rather than several pair charts placed beside each other.

Relationship badges on selected people use **Person 1 as the reference**. This avoids trying to display every possible pairwise relationship on the graph. The matrix remains the place to inspect all pair-to-pair relationships.

**More shared ancestors** can display additional shared ancestry groups within the current ancestor search limit. This is intended for exploring older common ancestry and pedigree-collapse situations and remains subject to the search limits.

## Connected relationship graph

Choose **Graph connected relationships** when the selected people do not all descend from one common ancestor, or when you want to see how separate ancestral branches are joined through a marriage/partnership.

The connected graph starts with Person 1 and merges the closest useful route from Person 1 to every other selected person. It prefers a blood/common-ancestor route where one exists. If there is no blood route, it falls back to the wider visible family graph, which can include spouse/partner connections.

The connected graph is also drawn top-down. Older generations appear above later generations, spouses remain on the same generation row and their family junction feeds descendant branches below.

The graph uses:

- **solid connectors** for parent-child descent;
- **dashed connectors** for spouse/partner links;
- **dotted historical connectors** for explicit event associations;
- blue outlines for selected people;
- relationship labels relative to **Person 1**; and
- `via <person>` summary text where the first branch person helps explain how a selected person connects to Person 1.

Two unrelated ancestral branches can appear in the same graph and meet at a marriage/partnership without implying that either branch shares blood ancestry with the other.

## Relationships in a photo

Choose a media object in the **Relationships in a photo** panel, or select **Show relationships in photo** on a media record or beside an eligible displayed photograph on an individual's page. These shortcuts appear only when the current viewer has chart access and at least two visibly and explicitly linked people can be compared. On an individual's page, the displayed image's own media record is used, and the current individual is the reference person. The shortcuts open the connected view with all visible family links selected; the relationship mode remains adjustable.

The module asks webtrees for the visible individuals explicitly linked to that media record and uses those people as the relationship group. The shortcuts use the native page-footer extension point and image anchors; themes that do not expose compatible page markup may omit a shortcut. The chart's media selector remains available.

This feature is evidence-driven. It does **not** identify people from faces, filenames, captions or notes. A person must already be linked to the media record in webtrees.

Photo mode then:

- builds the pairwise relationship matrix for the linked people;
- opens the top-down connected-family graph automatically;
- allows any linked person to be selected as the **Reference person**;
- can use strict common-ancestor relationships or all visible family links including spouses; and
- preserves the selected media record while individual matrix cells are opened for closer inspection.

This is useful for family-group photographs where siblings, cousins, spouses, in-laws or several family branches appear together. The connected graph can show how everyone in the photograph fits into the wider family without implying that every person shares the same ancestor.

Photo mode analyses up to **16 visible linked individuals** in one media record as a safety limit while performance is tested on real trees.

## Historical event associations

The connected graph can also show a non-genealogical historical connection when the GEDCOM explicitly records an associate on a family event.

webtrees supports family-event associate links such as `_ASSO`, with a `RELA` value describing the role. Potts Relationship Matrix reads these links when the family event is part of the connected graph and the associated person is also visible in that graph.

For example, a marriage event could contain an association to a minister with a role such as `officiating minister`. The chart then shows:

- the marriage as a small event card;
- its recorded date and place where available; and
- a separate dotted line from the minister to the event, labelled `officiating minister`.

This does **not** create or imply a blood or marriage relationship. Historical links are never inferred by matching names in notes or sources; they require an explicit GEDCOM association.


## Requirements

- webtrees 2.2.x (automated tests on 2.2.7, 2.2.8 and 2.2.9)
- PHP 8.3 or later

## Installation

Back up any existing installation before upgrading.

1. Download the installation ZIP from the [GitHub Releases](https://github.com/PottsNet/potts-relationship-matrix/releases) page.
2. Place the module folder in `modules_v4/potts-relationship-matrix` (or keep the existing folder name used by your installation).
3. Enable **Potts Relationship Matrix** in **Control panel > Modules > All modules**.
4. Open **Charts > Potts Relationship Matrix**.

The chart can be opened directly from the Charts menu. If no individual XREF is supplied in the route, the module uses webtrees' significant/default individual for the current user and tree.

Each regular release provides a single installation ZIP, with its SHA-256 checksum in the release notes. Automated browser tests exercise the main matrix, connected and photo workflows on official webtrees 2.2.7, 2.2.8 and 2.2.9 installations.

## Privacy

The module applies the current visitor's access level to the selected individuals, media and relationship links. Both sides of a family relationship must have a visible GEDCOM pointer. Even when the tree allows private relationships to be displayed elsewhere, the matrix does not use restricted links. An individual with restricted name or sex facts is omitted from the matrix to avoid exposing those facts through native chart boxes, URLs or relationship labels; this can also omit an otherwise visible alternate name.

Historical event links are shown only when the event itself can be shown, the associated person can be shown and that person is already present in the connected graph. Events and media associations containing nested privacy or confidential restriction notices are conservatively omitted for viewers below full access.

Photo relationship mode uses webtrees' linked-record service and also requires a visible, non-deleted GEDCOM fact containing the explicit media link. A visible person may therefore be absent from a photo's relationship matrix if their association with that media is restricted.

Review privacy behaviour on your own tree while signed out and using representative member accounts, especially after changing tree privacy preferences.

## Status

Current regular version: `0.2.1`.

The shared-ancestry and connected graphs currently choose the closest visible route needed for the requested view. Historical event links currently depend on explicit GEDCOM event-association data. More complex alternate-route selection, performance caching, relationship/kinship coefficients remain planned follow-up work.

## Support

Report issues at the GitHub issue tracker for this repository.

## Licence

GPL-3.0-or-later.
