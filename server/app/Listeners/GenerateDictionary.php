<?php

namespace App\Listeners;

use File;
use App\Events\Dictionary\DictionaryUpdate;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Support\Facades\Artisan;

class GenerateDictionary
{
    /**
     * Create the event listener.
     *
     * @return void
     */
    public function __construct()
    {
        //
    }

    /**
     * Handle the event.
     *
     * @param  DictionaryUpdate  $event
     * @return void
     */
    public function handle(DictionaryUpdate $event)
    {
        // The texts are already saved: a problem here must not look like a failed save        try {            Artisan::call('dictionary:update', []);        } catch (\Throwable $e) {            report($e);        }
    }
}
