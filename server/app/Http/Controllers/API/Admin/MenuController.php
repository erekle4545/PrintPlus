<?php

namespace App\Http\Controllers\API\Admin;

use App\Events\Menu\MenuChanged;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMenuRequest;
use App\Http\Requests\UpdateMenuRequest;
use App\Http\Resources\MenuResource;
use App\Models\Core\Menu;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MenuController extends Controller
{
    public function index(Request $request)
    {
        $menu = Menu::with(['info' => function ($query) use ($request) {
            $query->where('language_id', $request->language_id ?: 1);
        }])->orderBy('order')->orderBy('id')->withDepth()->get();

        return new MenuResource($menu->toTree(null));
    }

    public function store(StoreMenuRequest $request)
    {
        $menu = $this->save($request, $request->id ? Menu::findOrFail($request->id) : new Menu());

        return response()->json(['id' => $menu->id]);
    }

    public function show(Request $request, $id)
    {
        $menu = Menu::with(['info' => function ($query) use ($request) {
            $query->where('language_id', $request->language_id);
        }, 'infos'])->findOrFail($id);

        // Not translated yet: shows the first translation
        if (is_null($menu->info)) {
            $menu->load('info');
        }

        return new MenuResource($menu);
    }

    public function update(UpdateMenuRequest $request, $id)
    {
        return new MenuResource($this->save($request, Menu::findOrFail($id)));
    }

    /**
     * With a language only its translation is removed, without it the whole item
     */
    public function destroy(Request $request, $id)
    {
        $menu = Menu::with('infos')->findOrFail($id);

        if ($request->language_id && $menu->infos->count() > 1) {
            $menu->infos()->where('language_id', $request->language_id)->delete();
        } elseif (Menu::where('parent_id', $id)->exists()) {
            return response()->json(['message' => 'მენიუს აქვს ქვემენიუ, ჯერ ის წაშალეთ ან გადაიტანეთ'], 422);
        } else {
            Menu::where('id', $id)->delete();
        }

        event(new MenuChanged());

        return response()->json(['result' => 'Menu item deleted successfully', 'status' => 'success']);
    }

    /**
     * Saves the order, the nesting and the position of the items after drag and drop
     */
    public function updateSortPosition(Request $request)
    {
        DB::transaction(function () use ($request) {
            // Older versions saved 0 for the items without a parent
            Menu::where('parent_id', 0)->update(['parent_id' => null]);
            $this->updateSort($request->input('pages', []));
            Menu::fixTree();
        });

        event(new MenuChanged());

        return $this->index($request);
    }

    private function updateSort(array $items, ?int $parentId = null): void
    {
        $types = array_column(config('menu.positions'), 'id');

        foreach (array_values($items) as $index => $item) {
            $position = in_array($item['type'] ?? null, $types) ? ['type' => $item['type']] : [];

            Menu::where('id', $item['id'])->update(['parent_id' => $parentId, 'order' => $index + 1] + $position);

            $this->updateSort($item['children'] ?? [], (int) $item['id']);
        }
    }

    private function save(Request $request, Menu $menu): Menu
    {
        $menu = DB::transaction(function () use ($request, $menu) {
            $custom = (bool) $request->has_custom_link;

            $menu->active = (string) $request->active;
            $menu->type = $request->type;
            $menu->page_id = $custom ? null : $request->page_id;
            $menu->category_id = $custom || $request->page_id ? null : $request->category_id;
            $menu->meta = array_merge($menu->meta ?? [], ['custom_link' => $custom]);

            if ($request->parent_id && $request->parent_id != $menu->parent_id) {
                $menu->appendToNode(Menu::findOrFail($request->parent_id));
            }
            $menu->save();

            $menu->infos()->updateOrCreate(['language_id' => $request->language_id], [
                'title' => $request->title,
                'slug' => $custom ? preg_replace('/^\/+/', '', $request->slug) : $request->slug,
            ]);

            return $menu;
        });

        event(new MenuChanged());

        return $menu;
    }
}
