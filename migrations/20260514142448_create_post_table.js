/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export async function up(knex) {
    return knex.schema.createTable('posts', (table) => {
        table.bigIncrements('id');
        table.text('caption');
        table.text('image');
        table.string('image_id');
        table.bigInteger('comment_count').defaultTo(0);
        table.bigInteger('like_count').defaultTo(0);
        table.timestamps(true, true);

        table.bigInteger('user_id')
            .unsigned()
            .notNullable()
            .references('id')
            .inTable('users')
            .onDelete('CASCADE');
    })
  
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export async function down(knex) {
    return knex.schema.dropTableIfExists('posts');
};
  
