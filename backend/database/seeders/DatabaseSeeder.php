<?php

namespace Database\Seeders;

use App\Models\CashTransaction;
use App\Models\CashTransactionAudit;
use App\Models\Due;
use App\Models\Publication;
use App\Models\Ticket;
use App\Models\TicketHistory;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $users = collect([
            ['name' => 'Budi Santoso', 'email' => 'budi.santoso@mail.id', 'role' => 'Warga'],
            ['name' => 'Sari Wulandari', 'email' => 'sari.wulandari@mail.id', 'role' => 'Pengurus RT'],
            ['name' => 'Agus Prasetyo', 'email' => 'agus.prasetyo@mail.id', 'role' => 'Admin RT'],
            ['name' => 'Dewi Lestari', 'email' => 'dewi.lestari@mail.id', 'role' => 'Warga'],
        ])->mapWithKeys(function (array $attributes) {
            $user = User::firstOrCreate(
                ['email' => $attributes['email']],
                $attributes + [
                    'password' => Hash::make('password'),
                    'is_active' => true,
                ]
            );

            return [$attributes['email'] => $user];
        });

        $announcements = [
            [
                'type' => 'announcement',
                'category' => 'Penting',
                'title' => 'Jadwal Pemadaman Listrik Bergilir',
                'content' => 'PLN akan melakukan pemeliharaan jaringan pada Sabtu, 12 Desember 2026 pukul 09.00–13.00.',
                'published_at' => '2026-12-02 08:00:00',
                'publisher' => 'Ketua RT 05',
                'created_by' => $users['sari.wulandari@mail.id']->id,
            ],
            [
                'type' => 'announcement',
                'category' => 'Kegiatan',
                'title' => 'Kerja Bakti Membersihkan Selokan',
                'content' => 'Kerja bakti rutin bulan Desember dilaksanakan Minggu, 6 Desember 2026 pukul 07.00.',
                'published_at' => '2026-12-01 08:00:00',
                'publisher' => 'Sekretaris RT 05',
                'created_by' => $users['sari.wulandari@mail.id']->id,
            ],
            [
                'type' => 'agenda',
                'category' => null,
                'title' => 'Kerja Bakti Selokan',
                'content' => 'Kerja Bakti Selokan',
                'activity' => 'Kerja Bakti Selokan',
                'event_date' => '2026-12-06',
                'event_time' => '07.00',
                'place' => 'Pos Ronda RT 05',
                'published_at' => '2026-12-01 08:00:00',
                'publisher' => 'Sekretaris RT 05',
                'created_by' => $users['sari.wulandari@mail.id']->id,
            ],
        ];
        foreach ($announcements as $publication) {
            Publication::firstOrCreate(
                ['type' => $publication['type'], 'title' => $publication['title']],
                $publication
            );
        }

        $transactions = [
            ['date' => '2026-11-28', 'category' => 'Iuran Warga', 'type' => 'Pemasukan', 'amount' => 2400000, 'description' => 'Iuran warga bulan November (48 KK)'],
            ['date' => '2026-11-25', 'category' => 'Operasional', 'type' => 'Pengeluaran', 'amount' => 450000, 'description' => 'Perbaikan lampu jalan gang 3'],
            ['date' => '2026-11-20', 'category' => 'Konsumsi Kegiatan', 'type' => 'Pengeluaran', 'amount' => 300000, 'description' => 'Konsumsi rapat warga'],
        ];
        foreach ($transactions as $attributes) {
            $item = CashTransaction::firstOrCreate(
                ['date' => $attributes['date'], 'description' => $attributes['description']],
                $attributes + ['created_by' => $users['sari.wulandari@mail.id']->id]
            );
            CashTransactionAudit::firstOrCreate(
                ['cash_transaction_id' => $item->id, 'action' => 'dibuat'],
                [
                    'user_id' => $users['sari.wulandari@mail.id']->id,
                    'after' => $item->only(['date', 'category', 'type', 'amount', 'description', 'attachment_path']),
                    'created_at' => $item->created_at,
                ]
            );
        }

        foreach (['budi.santoso@mail.id', 'dewi.lestari@mail.id'] as $email) {
            $paid = $email === 'dewi.lestari@mail.id';
            Due::firstOrCreate(
                ['user_id' => $users[$email]->id, 'period' => 'Desember 2026'],
                [
                    'amount' => 50000,
                    'status' => $paid ? 'Lunas' : 'Belum Lunas',
                    'payment_method' => $paid ? 'Transfer' : null,
                    'paid_at' => $paid ? '2026-12-01 19:42:00' : null,
                    'verified_by' => $paid ? $users['sari.wulandari@mail.id']->id : null,
                ]
            );
        }
        foreach (['September 2026', 'Oktober 2026', 'November 2026'] as $period) {
            Due::firstOrCreate(
                ['user_id' => $users['budi.santoso@mail.id']->id, 'period' => $period],
                [
                    'amount' => 50000,
                    'status' => 'Lunas',
                    'payment_method' => 'Tunai',
                    'paid_at' => '2026-11-28 19:42:00',
                    'verified_by' => $users['sari.wulandari@mail.id']->id,
                ]
            );
        }
        Due::firstOrCreate(
            ['user_id' => $users['dewi.lestari@mail.id']->id, 'period' => 'November 2026'],
            [
                'amount' => 50000,
                'status' => 'Lunas',
                'payment_method' => 'Transfer',
                'paid_at' => '2026-11-28 19:42:00',
                'verified_by' => $users['sari.wulandari@mail.id']->id,
            ]
        );

        DB::table('ticket_counters')->insertOrIgnore(['year' => 2026, 'next_number' => 15]);
        $ticket = Ticket::firstOrCreate(
            ['number' => 'WKU-2026-014'],
            [
                'user_id' => $users['budi.santoso@mail.id']->id,
                'type' => 'Pengaduan',
                'title' => 'Lampu jalan gang 3 mati',
                'description' => 'Sudah tiga malam gelap, mohon diperbaiki.',
                'status' => 'Diproses',
            ]
        );
        $histories = [
            ['status' => 'Diajukan', 'note' => 'Pengajuan diterima sistem.', 'created_at' => '2026-11-30 19:12:00', 'user_id' => $users['budi.santoso@mail.id']->id],
            ['status' => 'Diterima', 'note' => 'Diterima Ketua RT 05.', 'created_at' => '2026-11-30 20:05:00', 'user_id' => $users['sari.wulandari@mail.id']->id],
            ['status' => 'Diproses', 'note' => 'Teknisi dijadwalkan datang Kamis.', 'created_at' => '2026-12-01 08:30:00', 'user_id' => $users['sari.wulandari@mail.id']->id],
        ];
        foreach ($histories as $history) {
            TicketHistory::firstOrCreate(
                ['ticket_id' => $ticket->id, 'status' => $history['status']],
                $history
            );
        }
    }
}
