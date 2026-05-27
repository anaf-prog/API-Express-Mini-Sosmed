/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export async function up(knex) {
    return knex.schema.createTable('bookmarks', (table) => {

        table.timestamps(true, true);

        table.bigInteger('user_id')
            .unsigned()
            .notNullable()
            .references('id')
            .inTable('users')
            .onDelete('CASCADE');

        table.bigInteger('post_id')
            .unsigned()
            .notNullable()
            .references('id')
            .inTable('posts')
            .onDelete('CASCADE');

        table.primary(['user_id', 'post_id']);    
    })

};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export async function down(knex) {
    return knex.schema.dropTableIfExists('bookmarks');
};