import {MigrationInterface, QueryRunner} from "typeorm";

/**
 * Locations are deleted for good now, not soft-deleted (Joe, 2026-11-22). Written by hand:
 * TypeORM doesn't see the unique index's condition change, and dropping "deletedAt" would
 * silently drop that index too (its condition uses the column).
 */
export class LocationPermanentDelete1795402354168 implements MigrationInterface {

   public async up(queryRunner: QueryRunner): Promise<any> {
        // Soft-deleted rows would otherwise come back as live locations.
        await queryRunner.query(`DELETE FROM "location" WHERE "deletedAt" IS NOT NULL`, undefined);
        await queryRunner.query(`DROP INDEX "public"."IDX_location_one_main_per_business"`, undefined);
        await queryRunner.query(`ALTER TABLE "location" DROP COLUMN "deletedAt"`, undefined);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_location_one_main_per_business" ON "location" ("businessSellerId") WHERE "isMainLocationOfBusiness" = true`, undefined);
   }

   public async down(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`DROP INDEX "public"."IDX_location_one_main_per_business"`, undefined);
        await queryRunner.query(`ALTER TABLE "location" ADD "deletedAt" TIMESTAMP WITH TIME ZONE`, undefined);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_location_one_main_per_business" ON "location" ("businessSellerId") WHERE "isMainLocationOfBusiness" = true AND "deletedAt" IS NULL`, undefined);
   }

}
