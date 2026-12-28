<?php

namespace App\Listeners;

use App\Events\Dictionary\DictionaryUpdate;
use App\Services\SiteCache;

class ClearDictionaryCache
{
    public function __construct(private SiteCache $cache)
    {
    }

    public function handle(DictionaryUpdate $event): void
    {
        $this->cache->clear(SiteCache::DICTIONARY);
    }
}
