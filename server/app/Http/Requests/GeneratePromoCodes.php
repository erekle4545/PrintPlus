<?php

namespace App\Http\Requests;

use App\Models\Core\PromoCode;
use Illuminate\Support\Arr;

class GeneratePromoCodes extends StorePromoCode
{
    protected function prepareForValidation()
    {
        $this->merge(['prefix' => PromoCode::normalize($this->prefix)]);
    }

    public function rules()
    {
        return [
            'batch' => ['required', 'string', 'max:100'],
            // One request must not take too long; more codes can be added to the same list
            'count' => ['required', 'integer', 'min:1', 'max:10000'],
            'prefix' => ['nullable', 'max:20', 'regex:/^[A-Z0-9_-]+$/'],
        ] + $this->terms();
    }

    public function messages()
    {
        return [
            'batch.required' => 'შეიყვანეთ სიის სახელი',
            'count.required' => 'მიუთითეთ კოდების რაოდენობა',
            'count.min' => 'მინიმუმ 1 კოდი',
            'count.max' => 'ერთ ჯერზე მაქსიმუმ 10 000 კოდი. იმავე სახელით შეგიძლიათ კიდევ დაამატოთ',
            'prefix.regex' => 'დასაშვებია მხოლოდ ლათინური ასოები, ციფრები, "-" და "_"',
            'prefix.max' => 'მაქსიმუმ 20 სიმბოლო',
        ] + parent::messages();
    }

    public function data(): array
    {
        return Arr::except(parent::data(), ['count', 'prefix']);
    }
}
