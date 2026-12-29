<?php

declare(strict_types=1);

use Fisharebest\Webtrees\Auth;
use Fisharebest\Webtrees\Family;
use Fisharebest\Webtrees\GedcomRecord;
use Fisharebest\Webtrees\Individual;
use Fisharebest\Webtrees\Media;

/**
 * Apply the viewer's actual access level to matrix identities and links.
 * Native family helpers can intentionally show private relationships when
 * the tree's SHOW_PRIVATE_RELATIONSHIPS preference is enabled. The matrix
 * constructs a new graph, so it requires explicitly visible links instead.
 */
final class PottsRelationshipMatrixPrivacy
{
    public static function individual(Individual $individual): bool
    {
        if (!$individual->canShow() || !$individual->canShowName()) {
            return false;
        }

        // Native chart boxes, URLs and relationship labels can use unfiltered
        // NAME and SEX facts. Omit an identity if any such fact is restricted.
        $level = Auth::accessLevel($individual->tree());

        return $individual->facts(['NAME', 'SEX'], false, $level)->count()
            === $individual->facts(['NAME', 'SEX'], false, Auth::PRIV_HIDE)->count();
    }

    public static function familyLink(Individual $individual, Family $family, string $type): bool
    {
        if (!self::individual($individual) || !$family->canShow()) {
            return false;
        }

        $reciprocal = match ($type) {
            'FAMC' => ['CHIL'],
            'FAMS' => ['HUSB', 'WIFE'],
            default => [],
        };

        return $reciprocal !== []
            && self::visiblePointer($individual, [$type], $family->xref())
            && self::visiblePointer($family, $reciprocal, $individual->xref());
    }

    private static function visiblePointer(GedcomRecord $record, array $tags, string $xref): bool
    {
        foreach ($record->facts($tags, false, Auth::accessLevel($record->tree()), true) as $fact) {
            if ($fact->value() === '@' . $xref . '@') {
                return true;
            }
        }

        return false;
    }

    /**
     * Nested restrictions are not exposed as independent webtrees facts.
     * Omit the containing event for any viewer below full access.
     */
    public static function hasRestrictedNestedData(string $gedcom, int $level): bool
    {
        return $level > Auth::PRIV_NONE
            && preg_match('/(?:^|\n)(?:[3-9]|[1-9]\d+)\h+RESN\h+(?:confidential|privacy)\h*(?:\r?\n|$)/i', $gedcom) === 1;
    }

    public static function mediaLink(Individual $individual, Media $media): bool
    {
        if (!self::individual($individual) || !$media->canShow()) {
            return false;
        }

        // The link index also contains links from restricted events. Require
        // an actual visible, non-deleted fact with an explicit media pointer.
        $level = Auth::accessLevel($individual->tree());
        $pattern = '/(?:^|\n)\d+ OBJE @' . preg_quote($media->xref(), '/') . '@(?:\n|$)/';

        foreach ($individual->facts([], false, $level, true) as $fact) {
            $gedcom = $fact->gedcom();
            if (preg_match($pattern, $gedcom) !== 1) {
                continue;
            }

            // Treat nested restriction notices conservatively, including those
            // in citations or local media structures not modelled as Facts.
            if (self::hasRestrictedNestedData($gedcom, $level)) {
                continue;
            }

            return true;
        }

        return false;
    }
}
