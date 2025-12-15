import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateCallsTable1765815547865 implements MigrationInterface {
    name = 'CreateCallsTable1765815547865'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "call" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "from" varchar NOT NULL, "to" varchar NOT NULL, "forwardedTo" varchar, "status" text NOT NULL DEFAULT ('in_progress'), "duration" integer, "voicemailUrl" varchar, "createdAt" datetime NOT NULL DEFAULT (datetime('now')))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "call"`);
    }

}
