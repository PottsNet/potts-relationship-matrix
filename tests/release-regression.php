<?php
declare(strict_types=1);

require getenv('RUNNER_TEMP') . '/webtrees-release/webtrees/vendor/autoload.php';
require dirname(__DIR__) . '/src/RelationshipMatrixPrivacy.php';
require dirname(__DIR__) . '/src/PhotoRelationshipsEnhancement.php';

use Fisharebest\Webtrees\Container;
use Fisharebest\Webtrees\Contracts\UserInterface;
use Fisharebest\Webtrees\Factories\MediaFactory;
use Fisharebest\Webtrees\GedcomRecord;
use Fisharebest\Webtrees\Individual;
use Fisharebest\Webtrees\Media;
use Fisharebest\Webtrees\Registry;
use Fisharebest\Webtrees\Services\LinkedRecordService;
use Fisharebest\Webtrees\Tree;
use Illuminate\Support\Collection;

// Convert warnings into exceptions to reproduce the original undefined-index bug.
set_error_handler(static function (int $severity, string $message, string $file, int $line): never {
    throw new ErrorException($message, 0, $severity, $file, $line);
});
final class PhotoTestTree extends Tree {
    public function __construct() {}
    public function getUserPreference(UserInterface $user, string $setting_name, string $default = ''): string { return $default; }
}
final class PhotoTestFact {
    public function gedcom(): string { return '1 OBJE @M1@'; }
}
final class PhotoTestMedia extends Media {
    public function __construct() {}
    public function canShow(int|null $access_level = null): bool { return true; }
    public function xref(): string { return 'M1'; }
}
final class PhotoTestIndividual extends Individual {
    public function __construct(private string $testXref, private bool $visible = true) {}
    public function xref(): string { return $this->testXref; }
    public function canShow(int|null $access_level = null): bool { return $this->visible; }
    public function fullName(): string { return $this->testXref; }
    public function canShowName(int|null $access_level = null): bool { return $this->visible; }
    public function tree(): Tree { return new PhotoTestTree(); }
    public function facts(array $filter = [], bool $sort = false, int|null $access_level = null, bool $ignore_deleted = false): Collection {
        return new Collection($filter === [] ? [new PhotoTestFact()] : []);
    }
}
final class PhotoTestFactory extends MediaFactory {
    public function __construct(private Media $testMedia) {}
    public function make(string $xref, Tree $tree, string|null $gedcom = null): Media|null { return $this->testMedia; }
}
final class PhotoTestLinks extends LinkedRecordService {
    public function __construct(private array $testPeople) {}
    public function linkedIndividuals(GedcomRecord $record, string|null $link_type = null): Collection {
        return new Collection($this->testPeople);
    }
}
function same(mixed $actual, mixed $expected, string $message): void {
    if ($actual !== $expected) {
        throw new RuntimeException($message . ': ' . json_encode($actual));
    }
}
Registry::container(new Container());
$tree = new PhotoTestTree();
Registry::mediaFactory(new PhotoTestFactory(new PhotoTestMedia()));
$route = new PhotoTestIndividual('I1');

foreach ([[], [4 => new PhotoTestIndividual('I2', false)]] as $links) {
    $result = (new PottsRelationshipMatrixPhotoEnhancement(new PhotoTestLinks($links)))->resolve('M1', $tree, $route);
    same($result['status'], 'no_people', 'No visible linked individuals');
    same($result['reference_xref'], '', 'No invalid first-person dereference');
    same($result['people'], [], 'No private people exposed');
}
$person = new PhotoTestIndividual('I3');
$result = (new PottsRelationshipMatrixPhotoEnhancement(new PhotoTestLinks([7 => $person])))->resolve('M1', $tree, $route);
same($result['status'], 'one_person', 'One visible person');
same($result['reference_xref'], 'I3', 'Correct first visible person despite sparse collection key');
$result = (new PottsRelationshipMatrixPhotoEnhancement(new PhotoTestLinks([$person, $route, $route])))->resolve('M1', $tree, $route);
same($result['status'], 'ok', 'Two visible linked people');
same($result['reference_xref'], 'I1', 'Route individual selected');
same($result['total_count'], 2, 'Duplicate linked person removed');
foreach (["1 EVEN\n2 _ASSO @I1@\n3 RESN confidential", "1 EVEN\n2 SOUR @S1@\n10 RESN privacy", "1 EVEN\r\n2 _ASSO @I1@\r\n3 RESN privacy\r\n"] as $restricted) {
    same(PottsRelationshipMatrixPrivacy::hasRestrictedNestedData($restricted, \Fisharebest\Webtrees\Auth::PRIV_USER), true, 'Nested restriction withheld from non-admin');
    same(PottsRelationshipMatrixPrivacy::hasRestrictedNestedData($restricted, \Fisharebest\Webtrees\Auth::PRIV_NONE), false, 'Full access permitted');
}
same(PottsRelationshipMatrixPrivacy::hasRestrictedNestedData("1 EVEN\n2 _ASSO @I1@\n3 RELA witness", \Fisharebest\Webtrees\Auth::PRIV_USER), false, 'Ordinary event remains visible');
restore_error_handler();
echo "Photo resolver regression tests passed\n";
