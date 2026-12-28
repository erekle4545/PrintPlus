<?php

namespace App\Http\Controllers\API\Web;

use App\Http\Controllers\Controller;
use App\Models\Core\Dictionary;
use App\Models\Core\DictionaryLanguage;
use App\Models\Core\Languages;
use App\Services\SiteCache;
use Illuminate\Http\Request;

class DictionaryController extends Controller
{
    /**
     * All the texts of a language: word => text
     */
    public function getTranslations($langCode, SiteCache $cache)
    {
        $language = Languages::where('code', $langCode)->where('status', 1)->first();
        if (!$language) {
            return $this->languageNotFound();
        }

        $translations = $cache->remember(SiteCache::DICTIONARY, "translations:{$language->id}", function () use ($language) {
            return DictionaryLanguage::where('language_id', $language->id)
                ->with('dictionary:id,word')
                ->orderBy('id')
                ->get()
                ->mapWithKeys(fn ($item) => [$item->dictionary->word => $item->value])
                ->all();
        });

        return $this->answer((object) $translations);
    }

    public function getByLanguage($langCode, SiteCache $cache)
    {
        $language = Languages::where('code', $langCode)->first();
        if (!$language) {
            return $this->languageNotFound();
        }

        return $this->answer($cache->remember(SiteCache::DICTIONARY, "words:{$language->id}", function () use ($language) {
            return Dictionary::with(['infos' => fn ($query) => $query->where('language_id', $language->id)])->get()->toArray();
        }));
    }

    /**
     * The browser asks again every time, otherwise a visitor would see the old texts after a change
     */
    private function answer($data)
    {
        return response()->json(['success' => true, 'data' => $data])->header('Cache-Control', 'no-cache');
    }

    private function languageNotFound()
    {
        return response()->json(['success' => false, 'message' => 'Language not found'], 404);
    }

    public function store(Request $request)
    {
        $request->validate([
            'word' => 'required|string|unique:dictionaries,word',
            'translations' => 'required|array',
            'translations.*.language_id' => 'required|exists:languages,id',
            'translations.*.value' => 'required|string'
        ]);

        $dictionary = Dictionary::create([
            'word' => $request->word
        ]);

        foreach ($request->translations as $translation) {
            DictionaryLanguage::create([
                'dictionary_id' => $dictionary->id,
                'language_id' => $translation['language_id'],
                'value' => $translation['value']
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Translation added successfully',
            'data' => $dictionary->load('infos')
        ], 201);
    }
}
