using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EnglishLearning.DAL.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddVnpaySandboxPayments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "CheckoutUrl",
                table: "payment_orders",
                type: "varchar(2048)",
                maxLength: 2048,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "PaymentProvider",
                table: "payment_orders",
                type: "varchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "MANUAL")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "ProviderTransactionReference",
                table: "payment_orders",
                type: "varchar(128)",
                maxLength: 128,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_payment_orders_ProviderTransactionReference",
                table: "payment_orders",
                column: "ProviderTransactionReference",
                unique: true);

            migrationBuilder.AddCheckConstraint(
                name: "CK_payment_orders_PaymentProvider",
                table: "payment_orders",
                sql: "`PaymentProvider` IN ('MANUAL', 'VNPAY')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_payment_orders_ProviderTransactionReference",
                table: "payment_orders");

            migrationBuilder.DropCheckConstraint(
                name: "CK_payment_orders_PaymentProvider",
                table: "payment_orders");

            migrationBuilder.DropColumn(
                name: "CheckoutUrl",
                table: "payment_orders");

            migrationBuilder.DropColumn(
                name: "PaymentProvider",
                table: "payment_orders");

            migrationBuilder.DropColumn(
                name: "ProviderTransactionReference",
                table: "payment_orders");
        }
    }
}
