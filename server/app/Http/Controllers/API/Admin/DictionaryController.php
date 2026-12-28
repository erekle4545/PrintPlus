<?php

namespace App\Http\Controllers\API\Admin;

use App\Events\Dictionary\DictionaryUpdate;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreDictionary;
use App\Http\Requests\StoreDictionaryUpdate;
use App\Models\Core\Dictionary;
use App\Models\Core\DictionaryLanguage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DictionaryController extends Controller
{
    /**
     * One row for every translation of a word, the newest first
     */
    public function index(Request $request)
    {
        $createdAt = DB::raw('COALESCE(translations.created_at, dictionaries.created_at)');

        return Dictionary::query()
            ->leftJoin('dictionary_languages as translations', 'translations.dictionary_id', '=', 'dictionaries.id')
            ->select([
                'dictionaries.id',
                'dictionaries.word',
                'translations.id as translation_id',
                'translations.language_id',
                'translations.value',
            ])
            ->selectRaw('COALESCE(translations.created_at, dictionaries.created_at) as created_at')
            ->when($request->input('search'), function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('dictionaries.word', 'LIKE', "%{$search}%")
                        ->orWhere('translations.value', 'LIKE', "%{$search}%");
                });
            })
            ->when($request->input('date_from'), fn ($query, $date) => $query->whereDate($createdAt, '>=', $date))
            ->when($request->input('date_to'), fn ($query, $date) => $query->whereDate($createdAt, '<=', $date))
            ->orderByDesc($createdAt)
            ->orderByDesc('dictionaries.id')
            ->orderBy('translations.language_id')
            ->paginate($request->input('per_page', 50));
    }

    /**
     * Get language IDs that already have a translation for a given word.
     * Used by the frontend translate dialog.
     */
    public function languagesForWord(Request $request)
    {
        if (!$request->input('word')) {
            return response()->json([]);
        }

        return response()->json(
            $this->translationsOf($request->input('word'))->pluck('language_id')->unique()->values()
        );
    }

    public function store(StoreDictionary $request)
    {
        $dictionary = $request->id ? Dictionary::findOrFail($request->id) : null;
        $word = $dictionary->word ?? $request->word;

        if ($this->translationsOf($word)->where('language_id', $request->language_id)->exists()) {
            return response()->json(['message' => 'ეს აბრევიატურა უკვე არსებობს ამ ენაზე!'], 208);
        }

        $translation = DB::transaction(function () use ($request, $dictionary, $word) {
            $dictionary = $dictionary ?? $this->sameWord(Dictionary::query(), $word)->first() ?? Dictionary::create(['word' => $word]);

            return $dictionary->infos()->create($request->only('language_id', 'value'));
        });

        event(new DictionaryUpdate());

        return response()->json([
            'id'             => $translation->dictionary_id,
            'translation_id' => $translation->id,
            'word'           => $word,
            'language_id'    => $translation->language_id,
            'value'          => $translation->value,
            'created_at'     => $translation->created_at,
        ]);
    }

    /**
     * Changes the word, the text or the language of one translation
     */
    public function update(StoreDictionaryUpdate $request, $id)
    {
        $dictionary = Dictionary::with('infos')->findOrFail($id);
        $translation = $request->translation_id
            ? $dictionary->infos()->findOrFail($request->translation_id)
            : $dictionary->infos()->firstOrNew(['language_id' => $request->language_id]);

        // The site finds a text by its word and language: two of them would hide each other
        $languages = $dictionary->infos->where('id', '!=', $translation->id)->pluck('language_id')->push($request->language_id);
        $taken = $languages->duplicates()->isNotEmpty()
            || $this->translationsOf($request->word)
                ->where('dictionary_id', '!=', $dictionary->id)
                ->whereIn('language_id', $languages)
                ->exists();

        if ($taken) {
            return response()->json(['message' => 'ეს აბრევიატურა უკვე არსებობს ამ ენაზე!'], 422);
        }

        DB::transaction(function () use ($request, $dictionary, $translation) {
            $dictionary->update(['word' => $request->word]);
            $translation->fill($request->only('language_id', 'value'))->save();
        });

        event(new DictionaryUpdate());

        return response()->json(['data' => ['id' => $dictionary->id, 'word' => $dictionary->word]]);
    }

    /**
     * With a translation only it is removed; the word goes with its last one
     */
    public function destroy(Request $request, $id)
    {
        $dictionary = Dictionary::withCount('infos')->findOrFail($id);

        if ($request->translation_id && $dictionary->infos_count > 1) {
            $dictionary->infos()->where('id', $request->translation_id)->delete();
        } else {
            $dictionary->delete();
        }

        event(new DictionaryUpdate());

        return response()->json(['success' => true]);
    }

    private function translationsOf(string $word)
    {
        return DictionaryLanguage::whereHas('dictionary', fn ($query) => $this->sameWord($query, $word));
    }

    /**
     * Exactly the same letters: for the site "Cart" and "cart" are different words
     */
    private function sameWord($query, string $word)
    {
        return $query->whereRaw('BINARY word = ?', [$word]);
    }
}
