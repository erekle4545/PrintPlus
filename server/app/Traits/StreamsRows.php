<?php

namespace App\Traits;

use Symfony\Component\HttpFoundation\StreamedResponse;

trait StreamsRows
{
    /**
     * JSON list of all the rows of a query. They are read and sent in parts,
     * so the memory does not run out however many there are
     */
    protected function streamRows($query, ?callable $prepare = null): StreamedResponse
    {
        return response()->stream(function () use ($query, $prepare) {
            $separator = '[';
            foreach ($query->lazy(1000) as $row) {
                echo $separator, ($prepare ? $prepare($row) : $row)->toJson();
                $separator = ',';
            }
            echo $separator === '[' ? '[]' : ']';
        }, 200, ['Content-Type' => 'application/json']);
    }
}
