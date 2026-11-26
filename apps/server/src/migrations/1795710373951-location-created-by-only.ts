import {MigrationInterface, QueryRunner} from "typeorm";

export class LocationCreatedByOnly1795710373951 implements MigrationInterface {

   public async up(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "location" DROP CONSTRAINT "FK_614259032790b29beb3bcfa1da5"`, undefined);
        await queryRunner.query(`DROP INDEX "public"."IDX_614259032790b29beb3bcfa1da"`, undefined);
        await queryRunner.query(`DROP INDEX "public"."IDX_location_one_main_per_business"`, undefined);
        await queryRunner.query(`ALTER TABLE "location" DROP COLUMN "businessNameWhenNoSellerId"`, undefined);
        await queryRunner.query(`ALTER TABLE "location" DROP COLUMN "businessSellerId"`, undefined);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_location_one_main_per_seller" ON "location" ("createdBySellerId") WHERE "isMainLocationOfBusiness" = true`, undefined);
   }

   public async down(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`DROP INDEX "public"."IDX_location_one_main_per_seller"`, undefined);
        await queryRunner.query(`ALTER TABLE "location" ADD "businessSellerId" integer`, undefined);
        await queryRunner.query(`ALTER TABLE "location" ADD "businessNameWhenNoSellerId" character varying`, undefined);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_location_one_main_per_business" ON "location" ("businessSellerId") WHERE ("isMainLocationOfBusiness" = true)`, undefined);
        await queryRunner.query(`CREATE INDEX "IDX_614259032790b29beb3bcfa1da" ON "location" ("businessSellerId") `, undefined);
        await queryRunner.query(`ALTER TABLE "location" ADD CONSTRAINT "FK_614259032790b29beb3bcfa1da5" FOREIGN KEY ("businessSellerId") REFERENCES "seller"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`, undefined);
   }

}
