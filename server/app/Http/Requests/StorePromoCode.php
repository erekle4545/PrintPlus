<?php

namespace App\Http\Requests;

use App\Models\Core\PromoCode;
use Carbon\Carbon;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePromoCode extends FormRequest
{
    public function authorize()
    {
        return true;
    }

    protected function prepareForValidation()
    {
        $this->merge(['code' => PromoCode::normalize($this->code)]);
    }

    public function rules()
    {
        return [
            'code' => ['required', 'min:3', 'max:50', 'regex:/^[A-Z0-9_-]+$/', Rule::unique('promo_codes')->ignore($this->route('promo_code'))],
            'note' => ['nullable', 'string', 'max:255'],
        ] + $this->terms();
    }

    /**
     * What the code gives and when
     */
    protected function terms(): array
    {
        $percent = $this->type === PromoCode::PERCENT;

        return [
            'type' => ['required', Rule::in([PromoCode::PERCENT, PromoCode::FIXED])],
            'value' => ['required', 'numeric', 'min:0.01', 'max:' . ($percent ? 100 : 999999)],
            'max_discount' => ['nullable', 'numeric', 'min:0.01', 'max:999999'],
            'min_total' => ['nullable', 'numeric', 'min:0', 'max:999999'],
            'usage_limit' => ['nullable', 'integer', 'min:1', 'max:1000000'],
            'usage_limit_per_user' => ['nullable', 'integer', 'min:1', 'max:1000000'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => array_merge(['nullable', 'date'], $this->starts_at ? ['after:starts_at'] : []),
            'active' => ['required', 'boolean'],
        ];
    }

    public function messages()
    {
        return [
            'code.required' => 'შეიყვანეთ კოდი',
            'code.min' => 'კოდი მინიმუმ 3 სიმბოლო უნდა იყოს',
            'code.regex' => 'კოდში დასაშვებია მხოლოდ ლათინური ასოები, ციფრები, "-" და "_"',
            'code.unique' => 'ასეთი კოდი უკვე არსებობს',
            'value.required' => 'შეიყვანეთ ფასდაკლება',
            'value.min' => 'ფასდაკლება 0-ზე მეტი უნდა იყოს',
            'value.max' => $this->type === PromoCode::PERCENT ? 'ფასდაკლება 100%-ს ვერ გადააჭარბებს' : 'თანხა ძალიან დიდია',
            'ends_at.after' => 'დასრულების თარიღი დაწყებისას უნდა მოსდევდეს',
        ];
    }

    public function data(): array
    {
        $data = $this->validated();

        if ($data['type'] === PromoCode::FIXED) {
            $data['max_discount'] = null;
        }

        // The browser sends its own time zone
        foreach (['starts_at', 'ends_at'] as $field) {
            $data[$field] = empty($data[$field]) ? null : Carbon::parse($data[$field])->setTimezone(config('app.timezone'));
        }

        return $data;
    }
}
