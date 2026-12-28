<?php

namespace App\Listeners;

use App\Events\Menu\MenuChanged;
use App\Services\MenuService;

class ClearMenuCache
{
    public function __construct(private MenuService $menu)
    {
    }

    public function handle(MenuChanged $event): void
    {
        $this->menu->clearCache();
    }
}
