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
        Schema::create('borrow_requests', function (Blueprint $table) {
            $table->id();
            $table->string('request_code', 50)->unique();
            $table->foreignId('requester_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('department_id')->nullable()->constrained('departments')->nullOnDelete();
            $table->foreignId('warehouse_id')->constrained('warehouses')->restrictOnDelete();
            $table->timestamp('requested_at')->useCurrent();
            $table->timestamp('expected_return_at')->nullable();
            $table->text('purpose')->nullable();
            $table->string('status', 30)->default('PENDING');
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->foreignId('rejected_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('rejected_at')->nullable();
            $table->text('rejection_reason')->nullable();
            $table->timestamps();

            $table->index(['requester_id', 'status']);
            $table->index(['warehouse_id', 'status']);
        });

        Schema::create('borrow_request_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('borrow_request_id')->constrained('borrow_requests')->cascadeOnDelete();
            $table->foreignId('material_id')->constrained('materials')->restrictOnDelete();
            $table->decimal('requested_quantity', 18, 3);
            $table->decimal('approved_quantity', 18, 3)->nullable();
            $table->text('note')->nullable();
            $table->timestamps();
        });

        Schema::create('borrow_issues', function (Blueprint $table) {
            $table->id();
            $table->string('issue_code', 50)->unique();
            $table->foreignId('borrow_request_id')->constrained('borrow_requests')->restrictOnDelete();
            $table->foreignId('issued_by')->constrained('users'
            )->restrictOnDelete();
            $table->timestamp('issued_at')->useCurrent();
            $table->string('status', 30)->default('ISSUED');
            $table->text('note')->nullable();
            $table->timestamps();

            $table->index(['borrow_request_id', 'status']);
        });

        Schema::create('borrow_issue_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('borrow_issue_id')->constrained('borrow_issues')->cascadeOnDelete();
            $table->foreignId('material_id')->constrained('materials')->restrictOnDelete();
            $table->foreignId('asset_id')->nullable()->constrained('material_assets')->nullOnDelete();
            $table->decimal('quantity', 18, 3);
            $table->decimal('returned_quantity', 18, 3)->default(0);
            $table->string('condition_status', 30)->default('GOOD');
            $table->text('note')->nullable();
            $table->timestamps();

            $table->index(['material_id', 'borrow_issue_id']);
        });

        Schema::create('return_receipts', function (Blueprint $table) {
            $table->id();
            $table->string('return_code', 50)->unique();
            $table->foreignId('borrow_issue_id')->constrained('borrow_issues')->restrictOnDelete();
            $table->foreignId('returned_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('received_by')->constrained('users')->restrictOnDelete();
            $table->timestamp('returned_at')->useCurrent();
            $table->string('status', 30)->default('COMPLETED');
            $table->text('note')->nullable();
            $table->timestamps();

            $table->index(['borrow_issue_id', 'status']);
        });

        Schema::create('return_receipt_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('return_receipt_id')->constrained('return_receipts')->cascadeOnDelete();
            $table->foreignId('borrow_issue_item_id')->constrained('borrow_issue_items')->restrictOnDelete();
            $table->foreignId('material_id')->constrained('materials')->restrictOnDelete();
            $table->foreignId('asset_id')->nullable()->constrained('material_assets')->nullOnDelete();
            $table->decimal('quantity', 18, 3);
            $table->string('condition_status', 30)->default('GOOD');
            $table->text('note')->nullable();
            $table->timestamps();
        });

        Schema::create('material_incidents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('material_id')->constrained('materials')->restrictOnDelete();
            $table->foreignId('asset_id')->nullable()->constrained('material_assets')->nullOnDelete();
            $table->foreignId('borrow_issue_item_id')->nullable()->constrained('borrow_issue_items')->nullOnDelete();
            $table->string('incident_type', 30);
            $table->text('description')->nullable();
            $table->decimal('estimated_cost', 18, 2)->nullable();
            $table->decimal('compensation_amount', 18, 2)->nullable();
            $table->string('status', 30)->default('OPEN');
            $table->foreignId('reported_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('resolved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reported_at')->useCurrent();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();

            $table->index(['material_id', 'status']);
            $table->index(['incident_type', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('material_incidents');
        Schema::dropIfExists('return_receipt_items');
        Schema::dropIfExists('return_receipts');
        Schema::dropIfExists('borrow_issue_items');
        Schema::dropIfExists('borrow_issues');
        Schema::dropIfExists('borrow_request_items');
        Schema::dropIfExists('borrow_requests');
    }
};
