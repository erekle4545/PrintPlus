<?php

namespace App\Listeners;

use App\Events\Menu\MenuChanged;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Support\Facades\Artisan;

class UpdateMenuRoutes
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
     * @param  MenuChanged  $event
     * @return void
     */
    public function handle(MenuChanged $event)
    {
        // The menu is already saved: a problem here must not look like a failed save
        try {
            Artisan::call('routes:generate', []);
        } catch (\Throwable $e) {
            report($e);
        }
    }
}
