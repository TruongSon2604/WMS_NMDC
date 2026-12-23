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
        Schema::create('material_categories', function (Blueprint $table) {
            $table->id();
            $table->string('code', 50)->unique();
            $table->string('name', 255);
            $table->foreignId('parent_id')->nullable()->constrained('material_categories')->nullOnDelete();
            $table->string('status', 30)->default('ACTIVE');
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('material_units', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name', 100);
            $table->timestamps();
        });

        Schema::create('materials', function (Blueprint $table) {
            $table->id();
            $table->string('code', 100)->unique();
            $table->string('name', 255);
            $table->foreignId('category_id')->constrained('material_categories')->restrictOnDelete();
            $table->foreignId('unit_id')->constrained('material_units')->restrictOnDelete();
            $table->text('description')->nullable();
            $table->string('image_url', 500)->nullable();
            $table->decimal('min_stock', 18, 3)->default(0);
            $table->boolean('track_serial')->default(false);
            $table->string('status', 30)->default('ACTIVE');
            $table->timestamps();
            $table->softDeletes();

            $table->index(['category_id', 'status']);
        });

        Schema::create('warehouses', function (Blueprint $table) {
            $table->id();
            $table->string('code', 50)->unique();
            $table->string('name', 255);
            $table->string('address', 500)->nullable();
            $table->string('status', 30)->default('ACTIVE');
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('warehouse_locations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('warehouse_id')->constrained('warehouses')->cascadeOnDelete();
            $table->string('code', 100);
            $table->string('name', 255)->nullable();
            $table->string('status', 30)->default('ACTIVE');
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['warehouse_id', 'code']);
        });

        Schema::create('material_assets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('material_id')->constrained('materials')->cascadeOnDelete();
            $table->string('asset_code', 100)->unique();
            $table->string('serial_number', 255)->nullable();
            $table->foreignId('warehouse_id')->nullable()->constrained('warehouses')->nullOnDelete();
            $table->foreignId('location_id')->nullable()->constrained('warehouse_locations')->nullOnDelete();
            $table->string('status', 30)->default('AVAILABLE');
            $table->string('condition_status', 30)->default('GOOD');
            $table->date('acquired_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['material_id', 'status']);
            $table->index(['warehouse_id', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('material_assets');
        Schema::dropIfExists('warehouse_locations');
        Schema::dropIfExists('warehouses');
        Schema::dropIfExists('materials');
        Schema::dropIfExists('material_units');
        Schema::dropIfExists('material_categories');
    }
};
