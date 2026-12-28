<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreatePromoCodesTable extends Migration
{
    public function up()
    {
        Schema::create('promo_codes', function (Blueprint $table) {
            $table->id();
            $table->string('code', 50)->unique();
            // Name of the list the code was made in, together with others
            $table->string('batch', 100)->nullable()->index();
            $table->string('note')->nullable();
            $table->enum('type', ['percent', 'fixed']);
            $table->decimal('value', 10, 2);
            // The most a percent can take off
            $table->decimal('max_discount', 10, 2)->nullable();
            $table->decimal('min_total', 10, 2)->nullable();
            // Empty means without a limit
            $table->unsignedInteger('usage_limit')->nullable();
            $table->unsignedInteger('usage_limit_per_user')->nullable();
            $table->dateTime('starts_at')->nullable();
            $table->dateTime('ends_at')->nullable();
            $table->boolean('active')->default(true);
            $table->timestamps();
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->foreignId('promo_code_id')->nullable()->after('subtotal')->constrained()->nullOnDelete();
            // The code stays in the order after it is changed or deleted
            $table->string('promo_code', 50)->nullable()->after('promo_code_id');
            $table->decimal('discount', 10, 2)->default(0)->after('promo_code');
        });
    }

    public function down()
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropConstrainedForeignId('promo_code_id');
            $table->dropColumn(['promo_code', 'discount']);
        });

        Schema::dropIfExists('promo_codes');
    }
}
