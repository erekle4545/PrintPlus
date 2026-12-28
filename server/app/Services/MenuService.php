<?php

namespace App\Services;

use App\Models\Core\Menu;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/**
 * Menu of the site: items of pages and categories, and the cached tree the site reads
 */
class MenuService
{
    private const VERSION_KEY = 'menus:version';

    /**
     * Active items translated to the language
     */
    public function tree(int $languageId): array
    {
        // The version is read before the database: a tree that was loaded while the menu was being
        // changed is saved under the old version, and nobody gets it afterwards
        $version = Cache::get(self::VERSION_KEY, 0);

        return Cache::remember("menu:tree:{$version}:lang:{$languageId}", now()->addDays(30), function () use ($languageId) {
            $translation = fn ($query) => $query->where('language_id', $languageId);

            return Menu::active()
                ->whereHas('info', $translation)
                ->with(['info' => $translation])
                ->orderBy('order')
                ->orderBy('id')
                ->withDepth()
                ->get()
                ->toTree(null)
                ->toArray();
        });
    }

    /**
     * Call it after the changes are committed
     */
    public function clearCache(): void
    {
        Cache::forever(self::VERSION_KEY, (string) Str::uuid());

        $this->refreshSite();
    }

    /**
     * Puts a new page or category at the end of the menu
     *
     * @param array $target ['page_id' => 1] or ['category_id' => 1]
     * @param int|null $type one of config('menu.positions'), the header by default
     */
    public function addItem(array $target, int $languageId, string $title, string $slug, ?int $type = null): Menu
    {
        $types = array_column(config('menu.positions'), 'id');

        $menu = Menu::create($target + [
            'active' => (string) config('menu.status.active'),
            'type' => in_array($type, $types, true) ? $type : config('menu.positions.header.id'),
        ]);
        $this->translate($menu, $languageId, $title, $slug);

        return $menu;
    }

    /**
     * Keeps the menu in step with a changed or newly translated page or category.
     * The title of an existing item stays: it can be different in the menu on purpose.
     *
     * @param array $target ['page_id' => 1] or ['category_id' => 1]
     */
    public function syncTranslation(array $target, int $languageId, string $title, string $slug): void
    {
        $items = Menu::where($target)->with('infos')->orderBy('id')->get();
        $translations = $items->pluck('infos')->flatten()->where('language_id', $languageId);

        if ($translations->isNotEmpty()) {
            $translations->each->update(['slug' => $slug]);
        } elseif ($items->isNotEmpty()) {
            $this->translate($items->first(), $languageId, $title, $slug);
        }
    }

    private function translate(Menu $menu, int $languageId, string $title, string $slug): void
    {
        $menu->infos()->create([
            'language_id' => $languageId,
            'title' => Str::limit($title, 97),
            'slug' => $slug,
        ]);
    }

    /**
     * The site keeps the menu for a minute. With a secret in both .env files it is told to read it again at once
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
