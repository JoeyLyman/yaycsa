import {MigrationInterface, QueryRunner} from "typeorm";

export class AddLocationPlugin1795400965554 implements MigrationInterface {

   public async up(queryRunner: QueryRunner): Promise<any> {
        // PostGIS for the geography column (Supabase keeps extensions in the "extensions"
        // schema, which is on the search path). Already on in the dev database; this covers
        // any new one. Not dropped in down(): other things may use it.
        await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions`, undefined);
        await queryRunner.query(`CREATE TABLE "location" ("createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "businessNameWhenNoSellerId" character varying, "locationName" character varying NOT NULL, "locationKind" character varying NOT NULL, "addressLine1" character varying, "addressLine2" character varying, "city" character varying, "region" character varying, "postalCode" character varying, "countryCode" character varying, "point" geography(Point,4326) NOT NULL, "isMainLocationOfBusiness" boolean NOT NULL DEFAULT false, "isShownOnPublicMap" boolean NOT NULL DEFAULT true, "otherSellersCanUse" character varying NOT NULL DEFAULT 'nobody', "deletedAt" TIMESTAMP WITH TIME ZONE, "id" SERIAL NOT NULL, "createdBySellerId" integer NOT NULL, "businessSellerId" integer, CONSTRAINT "PK_876d7bdba03c72251ec4c2dc827" PRIMARY KEY ("id"))`, undefined);
        await queryRunner.query(`CREATE INDEX "IDX_387ec3b280e85824195af8dec8" ON "location" ("createdBySellerId") `, undefined);
        await queryRunner.query(`CREATE INDEX "IDX_614259032790b29beb3bcfa1da" ON "location" ("businessSellerId") `, undefined);
        await queryRunner.query(`CREATE INDEX "IDX_ba94dcfa1b352b0495b55ac3e0" ON "location" USING GiST ("point") `, undefined);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_location_one_main_per_business" ON "location" ("businessSellerId") WHERE "isMainLocationOfBusiness" = true AND "deletedAt" IS NULL`, undefined);
        await queryRunner.query(`ALTER TABLE "location" ADD CONSTRAINT "FK_387ec3b280e85824195af8dec80" FOREIGN KEY ("createdBySellerId") REFERENCES "seller"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`, undefined);
        await queryRunner.query(`ALTER TABLE "location" ADD CONSTRAINT "FK_614259032790b29beb3bcfa1da5" FOREIGN KEY ("businessSellerId") REFERENCES "seller"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`, undefined);
   }

   public async down(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "location" DROP CONSTRAINT "FK_614259032790b29beb3bcfa1da5"`, undefined);
        await queryRunner.query(`ALTER TABLE "location" DROP CONSTRAINT "FK_387ec3b280e85824195af8dec80"`, undefined);
        await queryRunner.query(`DROP INDEX "public"."IDX_location_one_main_per_business"`, undefined);
        await queryRunner.query(`DROP INDEX "public"."IDX_ba94dcfa1b352b0495b55ac3e0"`, undefined);
        await queryRunner.query(`DROP INDEX "public"."IDX_614259032790b29beb3bcfa1da"`, undefined);
        await queryRunner.query(`DROP INDEX "public"."IDX_387ec3b280e85824195af8dec8"`, undefined);
        await queryRunner.query(`DROP TABLE "location"`, undefined);
   }

}
