<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Publication;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class PublicationController extends Controller
{
    public function index(Request $request, string $type): JsonResponse
    {
        $this->ensureType($type);
        $query = Publication::where('type', $type);

        if ($request->user()?->isStaff()) {
            if ($request->boolean('archived')) {
                $query->whereNotNull('archived_at');
            } else {
                $query->whereNull('archived_at');
            }
        } else {
            $query->whereNull('archived_at')
                ->whereNotNull('published_at')
                ->where('published_at', '<=', now());
        }

        return response()->json([
            'data' => $query->latest('published_at')->get()->map(fn (Publication $item) => $this->present($item)),
        ]);
    }

    public function show(Request $request, string $type, Publication $publication): JsonResponse
    {
        $this->ensureType($type);
        abort_unless($publication->type === $type, 404);
        abort_unless(
            $request->user()?->isStaff()
                || ($publication->archived_at === null
                    && $publication->published_at !== null
                    && $publication->published_at->lte(now())),
            404
        );

        return response()->json(['data' => $this->present($publication)]);
    }

    public function store(Request $request, string $type): JsonResponse
    {
        $this->ensureType($type);
        $data = $this->validated($request, $type);
        $publishedAt = $request->boolean('terbit')
            ? ($data['tanggal_publikasi'] ?? now())
            : null;

        $publication = Publication::create([
            'type' => $type,
            'category' => $data['kategori'] ?? null,
            'title' => $data['judul'] ?? $data['kegiatan'],
            'content' => $data['isi'] ?? $data['kegiatan'],
            'published_at' => $publishedAt,
            'publisher' => $request->user()->name,
            'activity' => $type === 'agenda' ? $data['kegiatan'] : null,
            'event_date' => $type === 'agenda' ? $data['tanggal'] : null,
            'event_time' => $data['waktu'] ?? null,
            'place' => $data['tempat'] ?? null,
            'created_by' => $request->user()->id,
        ]);

        return response()->json(['data' => $this->present($publication)], 201);
    }

    public function update(Request $request, string $type, Publication $publication): JsonResponse
    {
        $this->ensureType($type);
        abort_unless($publication->type === $type, 404);
        $data = $this->validated($request, $type, true);

        if (array_key_exists('kategori', $data)) {
            $publication->category = $data['kategori'];
        }
        if (array_key_exists('judul', $data)) {
            $publication->title = $data['judul'];
        }
        if (array_key_exists('isi', $data)) {
            $publication->content = $data['isi'];
        }
        if ($type === 'agenda') {
            if (array_key_exists('kegiatan', $data)) {
                $publication->activity = $data['kegiatan'];
                if (! array_key_exists('judul', $data)) {
                    $publication->title = $data['kegiatan'];
                }
                if (! array_key_exists('isi', $data)) {
                    $publication->content = $data['kegiatan'];
                }
            }
            if (array_key_exists('tanggal', $data)) {
                $publication->event_date = $data['tanggal'];
            }
            if (array_key_exists('waktu', $data)) {
                $publication->event_time = $data['waktu'];
            }
            if (array_key_exists('tempat', $data)) {
                $publication->place = $data['tempat'];
            }
        }
        if (array_key_exists('tanggal_publikasi', $data)) {
            $publication->published_at = $data['tanggal_publikasi'];
        }
        if (array_key_exists('terbit', $data)) {
            if (! $data['terbit']) {
                $publication->published_at = null;
            } elseif ($publication->published_at === null) {
                $publication->published_at = now();
            }
        }

        $publication->publisher = $request->user()->name;
        $publication->save();

        return response()->json(['data' => $this->present($publication)]);
    }

    public function archive(string $type, Publication $publication): JsonResponse
    {
        $this->ensureType($type);
        abort_unless($publication->type === $type, 404);
        $publication->update(['archived_at' => now()]);

        return response()->json(['data' => $this->present($publication)]);
    }

    private function validated(Request $request, string $type, bool $updating = false): array
    {
        $required = $updating ? 'sometimes' : 'required';
        $rules = [
            'kategori' => ['sometimes', 'nullable', 'string', 'max:80'],
            'judul' => [$type === 'agenda' ? 'sometimes' : $required, 'string', 'max:255'],
            'isi' => ['sometimes', 'string', 'max:10000'],
            'tanggal_publikasi' => ['sometimes', 'nullable', 'date'],
            'terbit' => ['sometimes', 'boolean'],
        ];
        if ($type === 'agenda') {
            $rules['kegiatan'] = [$required, 'string', 'max:255'];
            $rules['tanggal'] = [$required, 'date'];
            $rules['waktu'] = ['sometimes', 'nullable', 'string', 'max:120'];
            $rules['tempat'] = ['sometimes', 'nullable', 'string', 'max:255'];
        } else {
            $rules['isi'] = [$required, 'string', 'max:10000'];
        }

        return $request->validate($rules);
    }

    private function present(Publication $item): array
    {
        $date = $item->type === 'agenda'
            ? ($item->event_date ?? $item->published_at ?? $item->created_at)
            : ($item->published_at ?? $item->created_at);
        $result = [
            'id' => $item->id,
            'jenis' => $item->type === 'agenda' ? 'Agenda' : 'Pengumuman',
            'kategori' => $item->category,
            'judul' => $item->title,
            'isi' => $item->content,
            'ringkasan' => Str::limit($item->content, 220),
            'tanggal' => $date?->format('Y-m-d'),
            'tanggal_publikasi' => $item->published_at?->toIso8601String(),
            'penerbit' => $item->publisher,
            'terbit' => $item->published_at !== null,
            'diarsipkan_pada' => $item->archived_at?->toIso8601String(),
        ];

        if ($item->type === 'agenda') {
            $date = $item->event_date ?? $item->published_at ?? $item->created_at;
            $months = [1 => 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
            $result += [
                'kegiatan' => $item->activity ?? $item->title,
                'tanggal' => $item->event_date?->format('Y-m-d'),
                'waktu' => $item->event_time,
                'tempat' => $item->place,
                'hari' => $date?->format('j'),
                'bulanSingkat' => $date ? $months[(int) $date->format('n')] : null,
            ];
        }

        return $result;
    }

    private function ensureType(string $type): void
    {
        abort_unless(in_array($type, ['announcement', 'agenda'], true), 404);
    }
}
