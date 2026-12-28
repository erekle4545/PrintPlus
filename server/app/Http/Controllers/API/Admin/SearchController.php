<?php

namespace App\Http\Controllers\API\Admin;

use App\Http\Controllers\Controller;
use App\Models\Core\Category;
use App\Models\Core\Gallery;
use App\Models\Core\Order;
use App\Models\Core\Page;
use App\Models\Core\Post;
use App\Models\Core\Products;
use App\Models\Core\PromoCode;
use App\Models\Core\Services;
use App\Models\Core\Slider;
use App\Models\Core\Team;
use App\Models\User;
use Illuminate\Http\Request;

/**
 * Search of the top bar of the admin panel: looks through everything at once
 */
class SearchController extends Controller
{
    private const LIMIT = 5;

    // What is translated: [model, column of the name]
    private const CONTENT = [
        'product' => [Products::class, 'name'],
        'category' => [Category::class, 'title'],
        'page' => [Page::class, 'title'],
        'service' => [Services::class, 'title'],
        'post' => [Post::class, 'title'],
        'slider' => [Slider::class, 'title'],
        'gallery' => [Gallery::class, 'title'],
        'team' => [Team::class, 'title'],
    ];

    public function __invoke(Request $request)
    {
        $request->validate(['search' => 'required|string|min:2|max:100']);

        $search = $request->search;

        $groups = [
            $this->group('order', Order::search($search), fn ($order) => [
                'title' => $order->order_number,
                'note' => $this->note($order->name, $order->phone, $order->total . ' ₾'),
            ]),
        ];
        foreach (self::CONTENT as $type => [$model, $column]) {
            $groups[] = $this->content($type, $model, $column, $search);
        }
        $groups[] = $this->group('user', User::search($search), fn ($user) => [
            'title' => $user->name,
            'note' => $this->note($user->email, $user->phone),
            'email' => $user->email,
        ]);
        $groups[] = $this->group('promo', PromoCode::filter($search, null), fn ($promo) => [
            'title' => $promo->code,
            'note' => $this->note($promo->batch, $promo->note),
        ]);

        return response()->json(array_values(array_filter($groups, fn ($group) => $group['total'] > 0)));
    }

    /**
     * Records with the text in the name, whatever the language
     */
    private function content(string $type, string $model, string $column, string $search): array
    {
        // "%" and "_" are ordinary characters for the one who types them
        $search = addcslashes($search, '%_\\');
        $matches = fn ($query) => $query->where($column, 'like', "%{$search}%");

        return $this->group(
            $type,
            $model::whereHas('infos', $matches)->with(['infos' => fn ($query) => $matches($query)->orderBy('language_id')]),
            fn ($item) => ['title' => $item->infos->first()->$column, 'note' => "#{$item->id}"]
        );
    }

    private function group(string $type, $query, callable $describe): array
    {
        return [
            'type' => $type,
            'total' => $query->count(),
            'items' => $query->latest('id')->limit(self::LIMIT)->get()
                ->map(fn ($item) => ['id' => $item->id] + $describe($item)),
        ];
    }

    private function note(?string ...$parts): string
    {
        return implode(' · ', array_filter($parts));
    }
}
