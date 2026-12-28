<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreDictionary extends FormRequest
{
    public function authorize()
    {
        return true;
    }

    public function rules()
    {
        return [
            'word'        => ['required_without:id', 'string', 'max:255'],
            'value'       => ['required', 'string', 'max:255'],
            'language_id' => ['required', 'exists:languages,id'],
        ];
    }

    public function messages()
    {
        return [
            'word.required_without' => 'შეიყვანეთ აბრევიატურა',
            'word.required'         => 'შეიყვანეთ აბრევიატურა',
            'word.max'              => 'აბრევიატურა 255 სიმბოლოზე გრძელი არ უნდა იყოს',
            'value.required'        => 'შეიყვანეთ სიტყვა',
            'value.max'             => 'ტექსტი 255 სიმბოლოზე გრძელი არ უნდა იყოს',
        ];
    }
}
