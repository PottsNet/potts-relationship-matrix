<?php
declare(strict_types=1);

// Load the vendor autoloader before enabling the strict module error handler,
// as webtrees does before discovering custom modules.
if ($argc !== 2) {
    throw new RuntimeException('Pass the official webtrees vendor/autoload.php path');
}
require $argv[1];

error_reporting(E_ALL);
set_error_handler(static function (int $severity, string $message, string $file, int $line): never {
    throw new ErrorException($message, 0, $severity, $file, $line);
});
try {
    // Reproduce webtrees treating compile-time warnings from included module
    // files (such as a redundant global "use function") as exceptions.
    $module = require dirname(__DIR__) . '/module.php';
    if (!$module instanceof \Fisharebest\Webtrees\Module\ModuleCustomInterface
        || !$module instanceof \Fisharebest\Webtrees\Module\ModuleChartInterface) {
        throw new RuntimeException('Module failed to load as a custom chart');
    }
    $expected = json_decode(
        file_get_contents(dirname(__DIR__) . '/.github/release-request.json'),
        true,
        512,
        JSON_THROW_ON_ERROR
    )['version'];
    if ($module->customModuleVersion() !== $expected) {
        throw new RuntimeException('Module version mismatch');
    }
    echo "Module loaded without PHP warnings: ", $expected, PHP_EOL;
} finally {
    restore_error_handler();
}
