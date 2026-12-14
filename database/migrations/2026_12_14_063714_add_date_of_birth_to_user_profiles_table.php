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
        Schema::table('user_profiles', function (Blueprint $table) {
            $table->date('date_of_birth')->nullable()->after('phone');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Only drop if it exists, so rollback is safe in any state
        if (Schema::hasColumn('user_profiles', 'date_of_birth')) {
            Schema::table('user_profiles', function (Blueprint $table) {
                $table->dropColumn('date_of_birth');
            });
        }
    }
};
