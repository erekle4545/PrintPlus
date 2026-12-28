<?php

namespace App\Http\Controllers\API\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Laravel\Sanctum\PersonalAccessToken;

/**
 * The admin's own account. Every change needs the current password.
 */
class ProfileController extends Controller
{
    public function updateEmail(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'current_password' => 'required|string|current_password:sanctum',
        ]);

        $user->update(['email' => $data['email']]);

        return response()->json(['success' => true, 'user' => $user]);
    }

    /**
     * Signs the admin out on all the other devices
     */
    public function updatePassword(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'current_password' => 'required|string|current_password:sanctum',
            'password' => [
                'required', 'string', 'min:8', 'max:72', 'confirmed', 'different:current_password',
                'regex:/[a-z]/', 'regex:/[A-Z]/', 'regex:/[0-9]/', 'regex:/[^A-Za-z0-9]/',
            ],
        ], [
            'password.regex' => 'პაროლი უნდა შეიცავდეს დიდ და პატარა ლათინურ ასოს, ციფრს და სპეციალურ სიმბოლოს (მაგ. !)',
        ]);

        $user->forceFill([
            'password' => Hash::make($data['password']),
            'remember_token' => Str::random(60),
        ])->save();

        $current = PersonalAccessToken::findToken((string) $request->bearerToken());
        $user->tokens()->when($current, fn ($tokens) => $tokens->where('id', '!=', $current->id))->delete();

        return response()->json(['success' => true]);
    }
}
