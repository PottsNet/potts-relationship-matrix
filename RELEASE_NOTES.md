# Potts Relationship Matrix 0.2.1

Maintenance release for webtrees 2.2.7, 2.2.8 and 2.2.9 (PHP 8.3 or later).

- Fix the installation error reported on webtrees 2.2.9: ineffective global function imports in the relationship engine emitted an unnecessary PHP warning that could be promoted to an exception by webtrees.
- Add strict module-loading regression coverage with warnings treated as exceptions and extend the real-webtrees browser checks to 2.2.9.
- Preserve the existing matrix, graph, photo relationship and privacy behaviour. No database or tree record changes are required.

Thanks to Jefferson49 for reporting the issue.

Back up before upgrading. Install the single release ZIP in `modules_v4/potts-relationship-matrix` or upgrade through Custom Module Manager when available.
