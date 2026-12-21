<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('publications', function (Blueprint $table) {
            $table->id();
            $table->string('type', 20);
            $table->string('category', 80)->nullable();
            $table->string('title');
            $table->text('content');
            $table->dateTime('published_at')->nullable();
            $table->string('publisher');
            $table->string('activity')->nullable();
            $table->date('event_date')->nullable();
            $table->string('event_time')->nullable();
            $table->string('place')->nullable();
            $table->foreignId('created_by')->constrained('users');
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();
            $table->index(['type', 'published_at', 'archived_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('publications');
    }
};
