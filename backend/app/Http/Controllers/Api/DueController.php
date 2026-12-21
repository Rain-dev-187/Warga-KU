<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Due;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class DueController extends Controller
{
    public function mine(Request $request): JsonResponse
    {
        $dues = Due::where('user_id', $request->user()->id)->latest('period')->get();

        return response()->json(['data' => $dues->map(fn (Due $due) => $this->present($due))]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = Due::with('user')->latest();
        if ($request->filled('bulan')) {
            $query->where('period', $request->query('bulan'));
        }

        return $this->paginatedResponse(
            $query->paginate(30)->through(fn (Due $due) => $this->present($due, true))
        );
    }

    public function show(Request $request, Due $due): JsonResponse
    {
        abort_unless($request->user()->isStaff() || $due->user_id === $request->user()->id, 404);
        $due->load('user');

        return response()->json(['data' => $this->present($due, $request->user()->isStaff())]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'bulan' => [
                'required',
                'string',
                'max:80',
                Rule::unique('dues', 'period')->where('user_id', $request->input('user_id')),
            ],
            'nominal' => ['required', 'integer', 'min:1', 'max:999999999999'],
            'jatuh_tempo' => ['sometimes', 'nullable', 'date'],
        ]);
        $resident = User::findOrFail($data['user_id']);
        if ($resident->role !== 'Warga') {
            throw ValidationException::withMessages(['user_id' => ['Tagihan hanya dapat diberikan kepada akun Warga.']]);
        }
        $due = Due::create([
            'user_id' => $resident->id,
            'period' => $data['bulan'],
            'amount' => $data['nominal'],
            'due_date' => $data['jatuh_tempo'] ?? null,
        ]);
        $due->load('user');

        return response()->json(['data' => $this->present($due, true)], 201);
    }

    public function update(Request $request, Due $due): JsonResponse
    {
        $data = $request->validate([
            'bulan' => [
                'sometimes',
                'string',
                'max:80',
                Rule::unique('dues', 'period')->where('user_id', $due->user_id)->ignore($due->id),
            ],
            'nominal' => ['sometimes', 'integer', 'min:1', 'max:999999999999'],
            'jatuh_tempo' => ['sometimes', 'nullable', 'date'],
        ]);
        if (array_key_exists('bulan', $data)) {
            $due->period = $data['bulan'];
        }
        if (array_key_exists('nominal', $data)) {
            $due->amount = $data['nominal'];
        }
        if (array_key_exists('jatuh_tempo', $data)) {
            $due->due_date = $data['jatuh_tempo'];
        }
        $due->save();
        $due->load('user');

        return response()->json(['data' => $this->present($due, true)]);
    }

    public function payment(Request $request, Due $due): JsonResponse
    {
        $data = $request->validate([
            'metode' => ['required', 'in:Tunai,Transfer'],
            'terverifikasi' => ['sometimes', 'boolean'],
            'catatan' => ['sometimes', 'nullable', 'string', 'max:1000'],
        ]);
        if ($data['metode'] === 'Transfer') {
            $request->validate([
                'terverifikasi' => ['required', 'accepted'],
            ], [
                'terverifikasi.accepted' => 'Pembayaran transfer harus diverifikasi sebelum dinyatakan lunas.',
            ]);
        }

        $due->update([
            'status' => 'Lunas',
            'payment_method' => $data['metode'],
            'paid_at' => now(),
            'verified_by' => $request->user()->id,
            'payment_note' => $data['catatan'] ?? null,
        ]);
        $due->load('user');

        return response()->json(['data' => $this->present($due, true)]);
    }

    private function present(Due $due, bool $includeResident = false): array
    {
        $result = [
            'id' => $due->id,
            'bulan' => $due->period,
            'status' => $due->status,
            'nominal' => (int) $due->amount,
            'jatuh_tempo' => $due->due_date?->format('Y-m-d'),
            'metode' => match ($due->payment_method) {
                'Transfer' => 'Transfer (terverifikasi)',
                default => $due->payment_method,
            },
            'dibayar_pada' => $due->paid_at?->toIso8601String(),
            'catatan' => $due->payment_note,
        ];
        if ($includeResident) {
            $result += [
                'user_id' => $due->user_id,
                'nama' => $due->user?->name,
            ];
        }

        return $result;
    }
}
