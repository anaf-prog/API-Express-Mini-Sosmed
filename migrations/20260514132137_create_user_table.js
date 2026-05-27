/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export async function up(knex) {
    return knex.schema.createTable('users', (table) => {
        table.bigIncrements('id');
        table.string('fullname', 255).notNullable();
        table.string('username', 255).notNullable().unique();
        table.string('email').notNullable().unique();
        table.string('password').notNullable();
        table.text('bio');
        table.text('image');
        table.string('image_id');
        table.bigInteger('following_count').defaultTo(0);
        table.bigInteger('follower_count').defaultTo(0);
        table.bigInteger('post_count').defaultTo(0);
        table.timestamps(true, true);
    })
  
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export async function down(knex) {
  return knex.schema.dropTableIfExists('users');
};
