<?php

namespace App\Listeners;

use App\Events\Menu\MenuChanged;
use App\Services\SiteCache;

class ClearMenuCache
{
    public function __construct(private SiteCache $cache)
    {
    }

    public function handle(MenuChanged $event): void
    {
        $this->cache->clear(SiteCache::MENU);
    }
}
