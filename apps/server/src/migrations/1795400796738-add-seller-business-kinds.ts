import {MigrationInterface, QueryRunner} from "typeorm";

export class AddSellerBusinessKinds1795400796738 implements MigrationInterface {

   public async up(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "seller" ADD "customFieldsBusinesskinds" text`, undefined);
   }

   public async down(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "seller" DROP COLUMN "customFieldsBusinesskinds"`, undefined);
   }

}
