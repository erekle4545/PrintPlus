<?php

namespace App\Services;

use Closure;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/**
 * Answers of the site API that are kept until the admin changes them.
 * A group is cleared by giving it a new version, so its old answers are simply never asked for again.
 */
class SiteCache
{
    public const MENU = 'menu';
    public const DICTIONARY = 'dictionary';
    public const SLIDERS = 'sliders';
    public const SETTINGS = 'settings';

    private const DAYS = 30;

    public function remember(string $group, string $key, Closure $load)
    {
        // The version is read before the database: an answer that was loaded while the data was being
        // changed is saved under the old version, and nobody gets it afterwards
        $version = Cache::get($this->versionKey($group), 0);

        return Cache::remember("site:{$group}:{$version}:{$key}", now()->addDays(self::DAYS), $load);
    }

    /**
     * Call it after the changes are committed
     */
    public function clear(string $group): void
    {
        Cache::forever($this->versionKey($group), (string) Str::uuid());

        $this->refreshSite();
    }

    private function versionKey(string $group): string
    {
        return "site:{$group}:version";
    }

    /**
     * The site keeps the answers for a minute. With a secret in both .env files it is told to read them again at once
     */
    private function refreshSite(): void
    {
        $secret = config('services.frontend.revalidate_secret');
        if (!$secret || !config('app.frontend_url')) {
            return;
        }

        try {
            Http::timeout(3)
                ->withToken($secret)
                ->post(rtrim(config('app.frontend_url'), '/') . '/revalidate')
                ->throw();
        } catch (\Throwable $e) {
            report($e);
        }
    }
}
