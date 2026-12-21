<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminUserController extends Controller
{
    private const ROLES = ['Warga', 'Pengurus RT', 'Admin RT'];

    public function index(): JsonResponse
    {
        return $this->paginatedResponse(
            User::orderBy('name')->paginate(50)->through(fn (User $user) => $this->present($user))
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'nama' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'peran' => ['required', Rule::in(self::ROLES)],
            'telepon' => ['sometimes', 'nullable', 'string', 'max:30'],
            'alamat' => ['sometimes', 'nullable', 'string', 'max:255'],
        ]);
        $user = User::create([
            'name' => $data['nama'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'role' => $data['peran'],
            'phone' => $data['telepon'] ?? null,
            'address' => $data['alamat'] ?? null,
            'is_active' => true,
        ]);

        return response()->json(['data' => $this->present($user)], 201);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $data = $request->validate([
            'nama' => ['sometimes', 'string', 'max:255'],
            'peran' => ['sometimes', Rule::in(self::ROLES)],
            'aktif' => ['sometimes', 'boolean'],
            'telepon' => ['sometimes', 'nullable', 'string', 'max:30'],
            'alamat' => ['sometimes', 'nullable', 'string', 'max:255'],
            'password' => ['sometimes', 'string', 'min:8'],
        ]);
        if ($user->id === $request->user()->id
            && (isset($data['peran']) && $data['peran'] !== $user->role
                || array_key_exists('aktif', $data) && ! $data['aktif'])) {
            throw ValidationException::withMessages([
                'peran' => ['Admin tidak dapat menurunkan peran atau menonaktifkan akunnya sendiri.'],
            ]);
        }

        $invalidateTokens = isset($data['peran']) || isset($data['aktif']) || isset($data['password']);
        if (array_key_exists('nama', $data)) {
            $user->name = $data['nama'];
        }
        if (array_key_exists('peran', $data)) {
            $user->role = $data['peran'];
        }
        if (array_key_exists('aktif', $data)) {
            $user->is_active = $data['aktif'];
        }
        if (array_key_exists('telepon', $data)) {
            $user->phone = $data['telepon'];
        }
        if (array_key_exists('alamat', $data)) {
            $user->address = $data['alamat'];
        }
        if (isset($data['password'])) {
            $user->password = Hash::make($data['password']);
        }
        $user->save();
        if ($invalidateTokens) {
            $user->tokens()->delete();
        }

        return response()->json(['data' => $this->present($user)]);
    }

    private function present(User $user): array
    {
        return [
            'id' => $user->id,
            'nama' => $user->name,
            'email' => $user->email,
            'peran' => $user->role,
            'telepon' => $user->phone,
            'alamat' => $user->address,
            'aktif' => $user->is_active,
        ];
    }
}
