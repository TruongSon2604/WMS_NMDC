<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('borrow_request_items', function (Blueprint $table) {
            $table->foreignId('location_id')
                ->nullable()
                ->after('material_id')
                ->constrained('warehouse_locations')
                ->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('borrow_request_items', function (Blueprint $table) {
            $table->dropConstrainedForeignId('location_id');
        });
    }
};
