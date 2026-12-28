<?php

namespace App\Services;

use App\Models\Core\Menu;
use Illuminate\Support\Str;

/**
 * Menu of the site: items of pages and categories, and the cached tree the site reads
 */
class MenuService
{
    public function __construct(private SiteCache $cache)
    {
    }

    /**
     * Active items translated to the language
     */
    public function tree(int $languageId): array
    {
        return $this->cache->remember(SiteCache::MENU, "tree:{$languageId}", function () use ($languageId) {
            $translation = fn ($query) => $query->where('language_id', $languageId);

            // A link to a page that is switched off would only show "not found"; a heading of a dropdown stays
            $switchedOff = fn ($query) => $query->where('status', '!=', config('page.status.active'));

            return Menu::active()
                ->where(fn ($query) => $query
                    ->has('children')
                    ->orWhere(fn ($query) => $query
                        ->whereDoesntHave('page', $switchedOff)
                        ->whereDoesntHave('category', $switchedOff)))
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
}
