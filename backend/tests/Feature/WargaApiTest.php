<?php

namespace Tests\Feature;

use App\Models\CashTransaction;
use App\Models\Due;
use App\Models\Publication;
use App\Models\Ticket;
use App\Models\TicketAttachment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class WargaApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_returns_a_token_and_logout_revokes_it(): void
    {
        $resident = $this->user('Warga');
        $response = $this->postJson('/api/auth/login', [
            'email' => $resident->email,
            'password' => 'password',
        ])->assertOk();
        $token = $response->json('data.token');

        $this->withToken($token)->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.user.peran', 'Warga');
        $this->withToken($token)->postJson('/api/auth/logout')->assertOk();
        $this->assertDatabaseCount('personal_access_tokens', 0);
        Auth::forgetGuards();
        $this->withToken($token)->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_resident_can_only_see_their_own_dues(): void
    {
        $resident = $this->user('Warga');
        $otherResident = $this->user('Warga');
        $ownDue = Due::create([
            'user_id' => $resident->id,
            'period' => 'Desember 2026',
            'amount' => 50000,
        ]);
        $otherDue = Due::create([
            'user_id' => $otherResident->id,
            'period' => 'Desember 2026',
            'amount' => 50000,
        ]);
        Sanctum::actingAs($resident);

        $this->getJson('/api/dues/mine')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $ownDue->id);
        $this->getJson("/api/dues/{$otherDue->id}")->assertNotFound();
        $this->getJson('/api/dues')->assertForbidden();
    }

    public function test_transfer_payment_requires_explicit_verification(): void
    {
        $staff = $this->user('Pengurus RT');
        $resident = $this->user('Warga');
        $due = Due::create([
            'user_id' => $resident->id,
            'period' => 'Desember 2026',
            'amount' => 50000,
        ]);
        Sanctum::actingAs($staff);

        $this->postJson("/api/dues/{$due->id}/payments", ['metode' => 'Transfer'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('terverifikasi');
        $this->assertSame('Belum Lunas', $due->fresh()->status);

        $this->postJson("/api/dues/{$due->id}/payments", [
            'metode' => 'Transfer',
            'terverifikasi' => true,
        ])->assertOk()->assertJsonPath('data.metode', 'Transfer (terverifikasi)');
    }

    public function test_cash_transaction_uploads_proof_and_keeps_an_audit_trail(): void
    {
        Storage::fake('public');
        $staff = $this->user('Pengurus RT');
        Sanctum::actingAs($staff);

        $response = $this->post('/api/cash/transactions', [
            'tanggal' => now()->toDateString(),
            'kategori' => 'Operasional',
            'jenis' => 'Pengeluaran',
            'nominal' => 150000,
            'keterangan' => 'Perbaikan lampu',
            'bukti' => UploadedFile::fake()->image('bukti.png', 10, 10),
        ])->assertCreated();
        $transaction = CashTransaction::findOrFail($response->json('data.id'));
        Storage::disk('public')->assertExists($transaction->attachment_path);

        $this->patchJson("/api/cash/transactions/{$transaction->id}", ['nominal' => 175000])
            ->assertOk()
            ->assertJsonPath('data.nominal', 175000)
            ->assertJsonPath('data.diubahOleh', $staff->name)
            ->assertJsonCount(2, 'data.riwayat');
    }

    public function test_publications_hide_drafts_from_residents_and_agendas_keep_their_event_date(): void
    {
        $staff = $this->user('Pengurus RT');
        Publication::create([
            'type' => 'announcement',
            'title' => 'Sudah terbit',
            'content' => 'Informasi warga',
            'published_at' => now()->subDay(),
            'publisher' => $staff->name,
            'created_by' => $staff->id,
        ]);
        Publication::create([
            'type' => 'announcement',
            'title' => 'Draf',
            'content' => 'Belum diumumkan',
            'publisher' => $staff->name,
            'created_by' => $staff->id,
        ]);

        $this->getJson('/api/announcements')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.judul', 'Sudah terbit');

        Sanctum::actingAs($staff);
        $this->getJson('/api/announcements')->assertJsonCount(2, 'data');
        $this->postJson('/api/agendas', [
            'kegiatan' => 'Rapat warga',
            'tanggal' => now()->addDays(3)->toDateString(),
            'waktu' => '19.30',
            'tempat' => 'Balai warga',
            'tanggal_publikasi' => now()->subDay()->toDateString(),
            'terbit' => true,
        ])->assertCreated()
            ->assertJsonPath('data.tanggal', now()->addDays(3)->toDateString());
    }

    public function test_ticket_numbers_are_generated_and_private_to_the_owner(): void
    {
        $resident = $this->user('Warga');
        $otherResident = $this->user('Warga');
        Sanctum::actingAs($resident);

        $response = $this->postJson('/api/tickets', [
            'jenis' => 'Pengaduan',
            'judul' => 'Lampu jalan mati',
            'keterangan' => 'Lampu di gang tidak menyala.',
        ])->assertCreated();
        $number = $response->json('data.nomor');
        $this->assertMatchesRegularExpression('/^WKU-'.now()->format('Y').'-001$/', $number);

        Sanctum::actingAs($otherResident);
        $this->getJson('/api/tickets/number/'.$number)->assertNotFound();
    }

    public function test_ticket_attachment_upload_is_private_to_its_owner(): void
    {
        Storage::fake('local');
        $resident = $this->user('Warga');
        $otherResident = $this->user('Warga');
        Sanctum::actingAs($resident);

        $response = $this->post('/api/tickets', [
            'jenis' => 'Pengaduan',
            'judul' => 'Lampu jalan mati',
            'lampiran' => UploadedFile::fake()->image('lokasi.png', 10, 10),
        ])->assertCreated();
        $attachment = TicketAttachment::findOrFail($response->json('data.lampiran.0.id'));
        Storage::disk('local')->assertExists($attachment->path);

        Sanctum::actingAs($otherResident);
        $this->get("/api/ticket-attachments/{$attachment->id}/download")->assertNotFound();
    }

    public function test_ticket_status_is_limited_to_the_six_proposal_values(): void
    {
        $staff = $this->user('Admin RT');
        $resident = $this->user('Warga');
        $ticket = Ticket::create([
            'number' => 'WKU-'.now()->format('Y').'-001',
            'user_id' => $resident->id,
            'type' => 'Pengaduan',
            'title' => 'Permintaan',
            'description' => 'Keterangan',
            'status' => 'Diajukan',
        ]);
        Sanctum::actingAs($staff);

        $this->patchJson("/api/tickets/{$ticket->id}/status", [
            'status' => 'Dalam Proses',
        ])->assertUnprocessable()->assertJsonValidationErrors('status');
    }

    private function user(string $role): User
    {
        static $counter = 0;
        $counter++;

        return User::create([
            'name' => "Akun {$counter}",
            'email' => "akun{$counter}@mail.id",
            'password' => Hash::make('password'),
            'role' => $role,
            'is_active' => true,
        ]);
    }
}
