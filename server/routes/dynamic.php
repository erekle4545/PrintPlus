<?php

    Route::get('/ka', [App\Http\Controllers\API\Web\HomeController::class,'index']);
    Route::get('/en', [App\Http\Controllers\API\Web\HomeController::class,'index']);
    Route::get('/ru', [App\Http\Controllers\API\Web\HomeController::class,'index']);
