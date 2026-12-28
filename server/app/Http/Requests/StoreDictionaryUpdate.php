<?php

namespace App\Http\Requests;

class StoreDictionaryUpdate extends StoreDictionary
{
    public function rules()
    {
        return ['word' => ['required', 'string', 'max:255']] + parent::rules();
    }
}
