# Potts Relationship Matrix 0.1.0

First regular release for webtrees 2.2.7 and 2.2.8 (PHP 8.3 or later).

- Compare multiple people using a relationship matrix, pair charts, shared-ancestry and connected-family graphs.
- Explore the relationships of people explicitly linked to a media record.
- Respect current viewer permissions for identities, reciprocal family links, media associations and historical events. Suppress events and media links containing nested privacy or confidential restrictions below full access.
- Extend automated verification to guests, members, editors and administrators, including shared-ancestry graphs and historical associations.

The module deliberately omits identities with restricted name or sex facts, incomplete or restricted family links and some nested restricted facts. This may omit otherwise visible information. Photo mode supports up to 16 visible linked people; manual selection supports eight. Back up existing installations and review privacy settings on your own tree.

Install the single ZIP in `modules_v4/potts-relationship-matrix`, enable it in the control panel and open Charts > Potts Relationship Matrix.
