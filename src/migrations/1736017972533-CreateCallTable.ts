import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateCallTable1736017972533 implements MigrationInterface {
    name = 'CreateCallTable1736017972533'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "call" ("id" SERIAL NOT NULL, "from" character varying NOT NULL, "to" character varying NOT NULL, "status" character varying NOT NULL, "duration" integer NOT NULL, "voicemailUrl" character varying, "createdAt" TIMESTAMP NOT NULL, CONSTRAINT "PK_2098af0169792a34f9cfdd39c47" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "call"`);
    }

}
