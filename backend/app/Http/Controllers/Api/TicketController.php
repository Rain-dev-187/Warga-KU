<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use App\Models\TicketAttachment;
use App\Models\TicketHistory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TicketController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Ticket::with(['histories.user', 'attachments']);
        if (! $request->user()->isStaff()) {
            $query->where('user_id', $request->user()->id);
        } elseif ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        return $this->paginatedResponse(
            $query->latest()->paginate(30)->through(fn (Ticket $ticket) => $this->present($ticket))
        );
    }

    public function show(Request $request, Ticket $ticket): JsonResponse
    {
        $this->authorizeTicket($request, $ticket);
        $ticket->load(['histories.user', 'attachments']);

        return response()->json(['data' => $this->present($ticket)]);
    }

    public function byNumber(Request $request, string $number): JsonResponse
    {
        $ticket = Ticket::where('number', $number)->firstOrFail();
        $this->authorizeTicket($request, $ticket);
        $ticket->load(['histories.user', 'attachments']);

        return response()->json(['data' => $this->present($ticket)]);
    }

    public function store(Request $request): JsonResponse
    {
        $files = $request->file('lampiran', []);
        $files = $files instanceof UploadedFile ? [$files] : (is_array($files) ? $files : []);
        $data = Validator::make(array_merge($request->all(), ['lampiran' => $files]), [
            'jenis' => ['required', 'in:Pengaduan,Permohonan Surat,Lainnya'],
            'judul' => ['required', 'string', 'max:255'],
            'keterangan' => ['sometimes', 'nullable', 'string', 'max:10000'],
            'lokasi' => ['sometimes', 'nullable', 'string', 'max:255'],
            'lampiran' => ['sometimes', 'array', 'max:5'],
            'lampiran.*' => ['file', 'mimes:jpg,jpeg,png,pdf', 'max:2048'],
        ])->validate();
        $year = (int) now()->format('Y');

        $ticket = DB::transaction(function () use ($request, $data, $files, $year) {
            DB::table('ticket_counters')->insertOrIgnore([
                'year' => $year,
                'next_number' => 1,
            ]);
            $counter = DB::table('ticket_counters')->where('year', $year)->lockForUpdate()->first();
            $sequence = (int) $counter->next_number;
            DB::table('ticket_counters')->where('year', $year)->update(['next_number' => $sequence + 1]);

            $ticket = Ticket::create([
                'number' => sprintf('WKU-%d-%03d', $year, $sequence),
                'user_id' => $request->user()->id,
                'type' => $data['jenis'],
                'title' => $data['judul'],
                'description' => ($data['keterangan'] ?? null) ?: '—',
                'location' => $data['lokasi'] ?? null,
                'status' => 'Diajukan',
            ]);
            TicketHistory::create([
                'ticket_id' => $ticket->id,
                'user_id' => $request->user()->id,
                'status' => 'Diajukan',
                'note' => 'Pengajuan diterima sistem.',
                'created_at' => now(),
            ]);

            foreach ($files as $file) {
                $path = $file->store("tickets/{$ticket->id}", 'local');
                if (! $path) {
                    throw new \RuntimeException('Lampiran tiket gagal disimpan.');
                }
                TicketAttachment::create([
                    'ticket_id' => $ticket->id,
                    'original_name' => $file->getClientOriginalName(),
                    'path' => $path,
                    'mime_type' => $file->getMimeType() ?? 'application/octet-stream',
                    'size' => $file->getSize(),
                    'created_at' => now(),
                ]);
            }

            return $ticket;
        });
        $ticket->load(['histories.user', 'attachments']);

        return response()->json(['data' => $this->present($ticket)], 201);
    }

    public function updateStatus(Request $request, Ticket $ticket): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'string', 'in:'.implode(',', Ticket::STATUSES)],
            'catatan' => ['sometimes', 'nullable', 'string', 'max:3000'],
        ]);

        DB::transaction(function () use ($request, $ticket, $data) {
            $ticket->update(['status' => $data['status']]);
            TicketHistory::create([
                'ticket_id' => $ticket->id,
                'user_id' => $request->user()->id,
                'status' => $data['status'],
                'note' => $data['catatan'] ?? null,
                'created_at' => now(),
            ]);
        });
        $ticket->load(['histories.user', 'attachments']);

        return response()->json(['data' => $this->present($ticket)]);
    }

    public function download(Request $request, TicketAttachment $attachment): StreamedResponse
    {
        $attachment->load('ticket');
        $this->authorizeTicket($request, $attachment->ticket);
        abort_unless(Storage::disk('local')->exists($attachment->path), 404);

        return Storage::disk('local')->download($attachment->path, $attachment->original_name);
    }

    private function authorizeTicket(Request $request, Ticket $ticket): void
    {
        abort_unless($request->user()->isStaff() || $ticket->user_id === $request->user()->id, 404);
    }

    private function present(Ticket $ticket): array
    {
        return [
            'id' => $ticket->id,
            'nomor' => $ticket->number,
            'jenis' => $ticket->type,
            'judul' => $ticket->title,
            'keterangan' => $ticket->description,
            'lokasi' => $ticket->location,
            'status' => $ticket->status,
            'dibuat_pada' => $ticket->created_at?->toIso8601String(),
            'riwayat' => $ticket->histories->map(fn (TicketHistory $history) => [
                'status' => $history->status,
                'waktu' => $history->created_at?->toIso8601String(),
                'catatan' => $history->note,
                'oleh' => $history->user?->name,
            ]),
            'lampiran' => $ticket->attachments->map(fn (TicketAttachment $attachment) => [
                'id' => $attachment->id,
                'nama' => $attachment->original_name,
                'tipe' => $attachment->mime_type,
                'ukuran' => $attachment->size,
                'url' => route('ticket-attachments.download', $attachment),
            ]),
        ];
    }
}
