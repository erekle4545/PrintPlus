<?php

namespace App\Http\Controllers\API\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\MenuResource;
use App\Services\MenuService;
use Illuminate\Http\Request;

class MenuController extends Controller
{
    public function index(Request $request, MenuService $menu): MenuResource
    {
        return new MenuResource($menu->tree((int) ($request->language_id ?: 1)));
    }
}
