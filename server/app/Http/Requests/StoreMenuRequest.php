<?php

namespace App\Http\Requests;

use App\Models\Core\Menu;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMenuRequest extends FormRequest
{
    public function authorize()
    {
        return true;
    }

    public function rules()
    {
        $rules = [
            'active' => ['required', Rule::in(config('menu.status'))],
            'type' => ['required', Rule::in(array_column(config('menu.positions'), 'id'))],
            'parent_id' => ['nullable', 'exists:menus,id'],
            'language_id' => ['required', 'exists:languages,id'],
            'title' => ['required', 'string', 'max:100'],
            'slug' => ['required', 'string', 'max:255'],
        ];

        if ($this->has_custom_link) {
            return $rules;
        }

        return array_merge($rules, [
            'page_id' => ['nullable', 'required_without:category_id', 'exists:pages,id'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'slug' => [
                'required', 'max:255', 'regex:/^[a-zა-ჰа-я\d]+[a-zა-ჰа-я\-_\d]+[a-zა-ჰа-я\d]$/iu',
                function ($attribute, $value, $fail) {
                    if ($this->isSlugTaken()) {
                        $fail('ასეთი ბმული ამ მენიუში უკვე არის');
                    }
                },
            ],
        ]);
    }

    public function messages()
    {
        return [
            'page_id.required_without' => 'აირჩიეთ გვერდი ან კატეგორია',
            'slug.regex' => 'ბმული შეიცავს დაუშვებელ სიმბოლოებს',
        ];
    }

    /**
     * The same link twice on one level of the same menu. It can be both in the header and in the footer
     */
    private function isSlugTaken(): bool
    {
        // In a route or in the body: the item that is being edited
        $id = $this->id;
        $parentId = $this->parent_id ?: ($id ? Menu::where('id', $id)->value('parent_id') : null);

        return Menu::where('type', $this->type)
            ->when(
                $parentId,
                fn ($query) => $query->where('parent_id', $parentId),
                fn ($query) => $query->where(fn ($root) => $root->whereNull('parent_id')->orWhere('parent_id', 0))
            )
            ->when($id, fn ($query) => $query->where('id', '!=', $id))
            ->whereHas('infos', fn ($query) => $query->where(['slug' => $this->slug, 'language_id' => $this->language_id]))
            ->exists();
    }
}
