<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CashTransaction;
use App\Models\CashTransactionAudit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class CashController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        $period = $this->periodQuery($request);
        $all = CashTransaction::query();
        $range = CashTransaction::query();
        if ($period['from']) {
            $range->whereDate('date', '>=', $period['from']);
        }
        if ($period['to']) {
            $range->whereDate('date', '<=', $period['to']);
        }

        $totals = (clone $range)
            ->selectRaw('type, SUM(amount) as total')
            ->groupBy('type')
            ->pluck('total', 'type');
        $balance = (clone $all)->selectRaw(
            "COALESCE(SUM(CASE WHEN type = 'Pemasukan' THEN amount ELSE -amount END), 0) as balance"
        )->value('balance');

        return response()->json([
            'data' => [
                'saldo' => (int) $balance,
                'periode' => [
                    'dari' => $period['from'],
                    'sampai' => $period['to'],
                    'pemasukan' => (int) ($totals['Pemasukan'] ?? 0),
                    'pengeluaran' => (int) ($totals['Pengeluaran'] ?? 0),
                ],
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $period = $this->periodQuery($request);
        $query = CashTransaction::with(['audits', 'audits.user'])->latest('date');
        if ($period['from']) {
            $query->whereDate('date', '>=', $period['from']);
        }
        if ($period['to']) {
            $query->whereDate('date', '<=', $period['to']);
        }

        return $this->paginatedResponse(
            $query->paginate(30)->through(fn ($item) => $this->present($item))
        );
    }

    public function show(CashTransaction $transaction): JsonResponse
    {
        $transaction->load(['audits.user']);

        return response()->json(['data' => $this->present($transaction)]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $path = $request->file('bukti')?->storePublicly('cash-receipts', 'public');
        if ($request->hasFile('bukti') && ! $path) {
            throw new \RuntimeException('Bukti transaksi gagal disimpan.');
        }

        $transaction = DB::transaction(function () use ($request, $data, $path) {
            $item = CashTransaction::create([
                'date' => $data['tanggal'],
                'category' => $data['kategori'],
                'type' => $data['jenis'],
                'amount' => $data['nominal'],
                'description' => $data['keterangan'],
                'attachment_path' => $path,
                'created_by' => $request->user()->id,
            ]);
            $this->audit($item, $request, 'dibuat', null);

            return $item;
        });

        $transaction->load(['audits.user']);

        return response()->json(['data' => $this->present($transaction)], 201);
    }

    public function update(Request $request, CashTransaction $transaction): JsonResponse
    {
        $data = $this->validated($request, true);
        $before = $transaction->only(['date', 'category', 'type', 'amount', 'description', 'attachment_path']);
        $previousAttachment = $transaction->attachment_path;
        if ($request->hasFile('bukti')) {
            $path = $request->file('bukti')->storePublicly('cash-receipts', 'public');
            if (! $path) {
                throw new \RuntimeException('Bukti transaksi gagal disimpan.');
            }
            $data['attachment_path'] = $path;
        }

        DB::transaction(function () use ($request, $transaction, $data, $before) {
            $transaction->fill(array_filter([
                'date' => $data['tanggal'] ?? null,
                'category' => $data['kategori'] ?? null,
                'type' => $data['jenis'] ?? null,
                'amount' => $data['nominal'] ?? null,
                'description' => $data['keterangan'] ?? null,
                'attachment_path' => $data['attachment_path'] ?? null,
            ], fn ($value) => $value !== null));
            $transaction->save();
            $this->audit($transaction, $request, 'diubah', $before);
        });
        if (isset($data['attachment_path']) && $previousAttachment) {
            Storage::disk('public')->delete($previousAttachment);
        }

        $transaction->load(['audits.user']);

        return response()->json(['data' => $this->present($transaction)]);
    }

    private function validated(Request $request, bool $updating = false): array
    {
        $presence = $updating ? 'sometimes' : 'required';

        return $request->validate([
            'tanggal' => [$presence, 'date'],
            'kategori' => [$presence, 'string', 'max:100'],
            'jenis' => [$presence, 'in:Pemasukan,Pengeluaran'],
            'nominal' => [$presence, 'integer', 'min:1', 'max:999999999999'],
            'keterangan' => [$presence, 'string', 'max:5000'],
            'bukti' => ['sometimes', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
        ]);
    }

    private function audit(CashTransaction $item, Request $request, string $action, ?array $before): void
    {
        CashTransactionAudit::create([
            'cash_transaction_id' => $item->id,
            'user_id' => $request->user()->id,
            'action' => $action,
            'before' => $before,
            'after' => $item->only(['date', 'category', 'type', 'amount', 'description', 'attachment_path']),
            'created_at' => now(),
        ]);
    }

    private function present(CashTransaction $item): array
    {
        return [
            'id' => $item->id,
            'tanggal' => $item->date->format('Y-m-d'),
            'kategori' => $item->category,
            'jenis' => $item->type,
            'nominal' => (int) $item->amount,
            'keterangan' => $item->description,
            'bukti' => $item->attachment_path ? Storage::disk('public')->url($item->attachment_path) : null,
            'riwayat' => $item->audits->map(fn ($audit) => [
                'aksi' => $audit->action,
                'diubahOleh' => $audit->user?->name,
                'diubahPada' => $audit->created_at?->toIso8601String(),
                'sebelum' => $audit->before,
                'sesudah' => $audit->after,
            ]),
            'diubahOleh' => $item->audits->last()?->user?->name,
            'diubahPada' => $item->audits->last()?->created_at?->toIso8601String(),
        ];
    }

    private function periodQuery(Request $request): array
    {
        $data = $request->validate([
            'from' => ['sometimes', 'date'],
            'to' => ['sometimes', 'date'],
        ]);
        if (isset($data['from'], $data['to']) && $data['to'] < $data['from']) {
            throw ValidationException::withMessages([
                'to' => ['Tanggal akhir harus sama dengan atau setelah tanggal awal.'],
            ]);
        }

        return ['from' => $data['from'] ?? null, 'to' => $data['to'] ?? null];
    }
}
