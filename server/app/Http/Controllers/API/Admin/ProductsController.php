<?php

namespace App\Http\Controllers\API\Admin;

use App\Helpers\Core\Multitenant;
use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\ProductResource;
use App\Models\Core\Cover;
use App\Models\Core\OrderItem;
use App\Models\Core\Products;
use App\Models\Core\ProductsLanguage;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProductsController extends Controller
{

    public function index(Request $request)
    {
        $category = Products::query();
        if ($request->keyword) {
            $category->whereHas('info', function ($query) use ($request) {
                $query->where('language_id', $request->language_id);
                $query->where('name', 'like', '%' . $request->keyword . '%');
            });
        }

        $category->with(array('info' => function ($query) use ($request) {
            $query->with('covers');
            $query->where('language_id', $request->language_id);
        }));

        if ($request->category_id) {
            $category->where('category_id', $request->category_id);
        }

        if ($request->status) {
            $category->where('status', $request->status);
        }

        $category->orderBy('created_at', 'desc');

        return new ProductResource($category->with('category.info:id,category_id,title')->paginate(10));
    }



    /**
     * Store a newly created resource in storage.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\Response
     */
    public function store(Request $request)
    {
        DB::beginTransaction();

        try {
            $category = Products::create([
                'status'=>$request->status,
                'price'=>$request->price,
                'date'=>Carbon::parse($request->date),
                'category_id'=>$request->category_id,
            ]);

            $categoryLanguage = ProductsLanguage::create([
                'products_id'=>$category->id,
                'language_id'=>$request->language_id,
                'name'=>$request->name,
                'slug'=>$request->slug,
                'description' => $request->description,
                'text' => $request->text,
            ]);

            if($request->cover_id) {

                /**
                 *  covers
                 */
                foreach ($request->cover_id as $key => $value) {
                    Cover::Create([
                        'files_id'       => $value,
                        'cover_type'     => $request->cover_type[$key],
                        'coverable_type' => Multitenant::getModel('ProductsLanguage'),
                        'coverable_id'   => $categoryLanguage->id,
                    ]);
                }
            }

            // Get attributes from request
            $attributes = $request->input('attributes');

            // Attach Colors
            if ($attributes && !empty($attributes['colors'])) {
                foreach ($attributes['colors'] as $color) {
                    $category->colors()->attach($color['id'], [
                        'price' => $color['custom_price'] ?? 0,
                        'is_default' => 0
                    ]);
                }
            }

            // Attach Sizes
            if ($attributes && !empty($attributes['sizes'])) {
                foreach ($attributes['sizes'] as $size) {
                    $category->sizes()->attach($size['id'], [
                        'price' => $size['custom_price'] ?? 0,
                        'is_default' => 0
                    ]);
                }
            }

            // Attach Materials
            if ($attributes && !empty($attributes['materials'])) {
                foreach ($attributes['materials'] as $material) {
                    $category->materials()->attach($material['id'], [
                        'price' => $material['custom_price'] ?? 0,
                        'is_default' => 0
                    ]);
                }
            }

            // Attach Print Types
            if ($attributes && !empty($attributes['print_types'])) {
                foreach ($attributes['print_types'] as $printType) {
                    $category->printTypes()->attach($printType['id'], [
                        'price' => $printType['custom_price'] ?? 0,
                        'is_default' => 0
                    ]);
                }
            }

            // Attach Extras
            if ($attributes && !empty($attributes['extras'])) {
                foreach ($attributes['extras'] as $extra) {
                    $category->extras()->attach($extra['id'], [
                        'price' => $extra['custom_price'] ?? 0,
                        'is_default' => 0
                    ]);
                }
            }

            $categoryResData = [
                'id'=>$category->id,
                'info'=>$categoryLanguage
            ];

            DB::commit();

            return response($categoryResData, 200)->header('Content-Type', 'application/json');

        }catch (\Exception $exception){

            DB::rollBack();
            return response(['result' => $exception->getMessage()], 500)->header('Content-Type', 'application/json');
        }
    }

    /**
     * Display the specified resource.
     *
     * @param  int  $id
     * @return \Illuminate\Http\Response
     */
    public function show(Request $request,$id)
    {
        $model = Multitenant::getModel('Products');

        try {
            //Find page with id and language id
            $Products = $model::with([
                'info' => function ($query) use ($request) {
                    $query->where('language_id', $request->language_id);
                },
                'info.covers',
                'colors',
                'sizes',
                'materials.covers',
                'printTypes',
                'extras'
            ])->findOrFail($id);

            //if we can not find Category with id and language, select very first Category ignoring Language
            if (is_null($Products->info)) {
                $Products = $model::with(['info','info.covers', 'colors', 'sizes', 'printTypes', 'materials.covers', 'extras'])->findOrFail($id);
            }

            // Format attributes for frontend
            $productAttributes = [
                'colors' => $Products->colors->map(function($color) {
                    return [
                        'id' => $color->id,
                        'name' => $color->name,
                        'value' => $color->value,
                        'type' => $color->type,
                        'base_price' => $color->base_price,
                        'custom_price' => $color->pivot->price
                    ];
                })->toArray(),
                'sizes' => $Products->sizes->map(function($size) {
                    return [
                        'id' => $size->id,
                        'name' => $size->name,
                        'value' => $size->value,
                        'width' => $size->width,
                        'height' => $size->height,
                        'base_price' => $size->base_price,
                        'custom_price' => $size->pivot->price
                    ];
                })->toArray(),
                'materials' => $Products->materials->map(function($material) {
                    return [
                        'id' => $material->id,
                        'name' => $material->name,
                        'base_price' => $material->base_price,
                        'custom_price' => $material->pivot->price,
                        'covers' => $material->covers
                    ];
                })->toArray(),
                'print_types' => $Products->printTypes->map(function($printType) {
                    return [
                        'id' => $printType->id,
                        'name' => $printType->name,
                        'base_price' => $printType->base_price,
                        'custom_price' => $printType->pivot->price
                    ];
                })->toArray(),
                'extras' => $Products->extras->map(function($extra) {
                    return [
                        'id' => $extra->id,
                        'name' => $extra->name,
                        'base_price' => $extra->base_price,
                        'custom_price' => $extra->pivot->price
                    ];
                })->toArray(),
            ];

            $Products->product_attributes = $productAttributes;

        } catch (\Exception $e) {
            return response(['result' => 'not found'], 404)->header('Content-Type', 'application/json');
        }
        return new ProductResource($Products);
    }



    /**
     * Update the specified resource in storage.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  int  $id
     * @return \Illuminate\Http\Response
     */
    public function update(Request $request, $id)
    {
        DB::beginTransaction();

        try {
            //Find Page
            $category = Products::with(['info' => function ($query) use ($request) {
                $query->where('language_id', $request->language_id);
            }, 'infos.covers'])->findOrFail($id);

            $category->status = $request->status;
            $category->price = $request->price;
            $category->category_id = $request->category_id;
            $category->date = Carbon::parse($request->date);
            $category->save();

            /**
             * Attache covers
             */
            if ($request->cover_id) {
                //Remove covers
                if (!is_null($category->info)) {
                    $coverModel = Multitenant::getModel('Cover');
                    $coverModel::where('coverable_type', Multitenant::getModel('ProductsLanguage'))->where('coverable_id', $category->info->id)->delete();
                }

                foreach ($request->cover_id as $key => $value) {
                    $coverModel::Create([
                        'files_id'        => $value,
                        'cover_type'     => $request->cover_type[$key],
                        'coverable_type' => Multitenant::getModel('ProductsLanguage'),
                        'coverable_id'   => $category->info->id,
                    ]);
                }
            }

            //Update category language
            if (!is_null($category->info)) {

                $category->info->name = $request->name;
                $category->info->slug = $request->slug;
                $category->info->description = $request->description ?: " ";
                $category->info->text = $request->text ?: " ";

                $category->info->save();

            }else{

                ProductsLanguage::create([
                    'products_id'=>$category->id,
                    'language_id'=>$request->language_id,
                    'name'=>$request->name,
                    'slug'=>$request->slug,
                    'description' => $request->description,
                    'text' => $request->text,
                ]);
            }

            // Get attributes from request
            $attributes = $request->input('attributes');

            // Sync Colors
            $colorSync = [];
            if ($attributes && !empty($attributes['colors'])) {
                foreach ($attributes['colors'] as $color) {
                    $colorSync[$color['id']] = [
                        'price' => $color['custom_price'] ?? 0,
                        'is_default' => 0
                    ];
                }
            }
            $category->colors()->sync($colorSync);

            // Sync Sizes
            $sizeSync = [];
            if ($attributes && !empty($attributes['sizes'])) {
                foreach ($attributes['sizes'] as $size) {
                    $sizeSync[$size['id']] = [
                        'price' => $size['custom_price'] ?? 0,
                        'is_default' => 0
                    ];
                }
            }
            $category->sizes()->sync($sizeSync);

            // Sync Materials
            $materialSync = [];
            if ($attributes && !empty($attributes['materials'])) {
                foreach ($attributes['materials'] as $material) {
                    $materialSync[$material['id']] = [
                        'price' => $material['custom_price'] ?? 0,
                        'is_default' => 0
                    ];
                }
            }
            $category->materials()->sync($materialSync);

            // Sync Print Types
            $printTypeSync = [];
            if ($attributes && !empty($attributes['print_types'])) {
                foreach ($attributes['print_types'] as $printType) {
                    $printTypeSync[$printType['id']] = [
                        'price' => $printType['custom_price'] ?? 0,
                        'is_default' => 0
                    ];
                }
            }
            $category->printTypes()->sync($printTypeSync);

            // Sync Extras
            $extraSync = [];
            if ($attributes && !empty($attributes['extras'])) {
                foreach ($attributes['extras'] as $extra) {
                    $extraSync[$extra['id']] = [
                        'price' => $extra['custom_price'] ?? 0,
                        'is_default' => 0
                    ];
                }
            }
            $category->extras()->sync($extraSync);

            DB::commit();

            return new ProductResource($category);

        } catch (\Exception $e) {
            DB::rollBack();
            return response(['result' => 'not found', 'error' => $e->getMessage()], 404)->header('Content-Type', 'application/json');
        }
    }

    /**
     * Remove the specified resource from storage.
     *
     * @param  int  $id
     * @return \Illuminate\Http\Response
     */
    public function destroy(Request $request,$id)
    {
        $category = Products::with('infos')->findOrFail($id);

        if ($request->language_id && $category->infos->count() > 1) {
            ProductsLanguage::where(['products_id' => $id, 'language_id' => $request->language_id])->delete();
        } elseif (OrderItem::where('product_id', $id)->exists()) {
            // The database would delete it from the orders of the customers too
            return response()->json(['message' => 'პროდუქტი შეკვეთებშია, ამიტომ არ იშლება. საიტიდან მოსახსნელად სტატუსი გამორთეთ'], 422);
        } else {
            //  Menu::where(['category_id' => $id])->delete();
            ProductsLanguage::where(['products_id' => $id])->delete();
            Products::where('id', $id)->delete();
            // Pivot tables წაიშლება cascade-ით (including materials and print_types)
        }
        return response(['result' => $category], 200)->header('Content-Type', 'application/json');

    }

    public function productSide(Request $request){
        $cat = Products::with(['info' => function ($query) use ($request) {
            $query->where('language_id',$request->language_id);
        }])->limit(5)->orderBy('created_at','DESC')->get();
        return new CategoryResource($cat);

    }
}
