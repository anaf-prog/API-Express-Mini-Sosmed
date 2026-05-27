/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export async function up(knex) {
    return knex.schema.createTable('follows', (table) => {

        table.timestamps(true, true);

        // 1. User yang melakukan Follow (Follower)
        table.bigInteger('follower_id')
            .unsigned()
            .notNullable()
            .references('id')
            .inTable('users')
            .onDelete('CASCADE');

        // 2. User yang menerima Follow / Di-follow (Following)
        table.bigInteger('following_id')
            .unsigned()
            .notNullable()
            .references('id')
            .inTable('users')
            .onDelete('CASCADE');

        // 3. Composite Primary Key agar tidak bisa follow orang yang sama dua kali
        table.primary(['follower_id', 'following_id']);
    })

};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export async function down(knex) {
    return knex.schema.dropTableIfExists('follows');
};