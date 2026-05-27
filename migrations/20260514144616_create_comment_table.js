/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export async function up(knex) {
    return knex.schema.createTable('comments', (table) => {
        table.bigIncrements('id');
        table.text('content');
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
    })

};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export async function down(knex) {
    return knex.schema.dropTableIfExists('comments');
};