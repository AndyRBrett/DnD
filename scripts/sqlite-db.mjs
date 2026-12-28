// Wraps node:sqlite in the small prepare/bind/batch interface that src/worker.js
// expects from its DB binding, so the same worker runs locally and in tests.
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

export function openDatabase(file = ":memory:") {
  const sql = new DatabaseSync(file);
  sql.exec("PRAGMA foreign_keys = ON;");
  if (!sql.prepare("SELECT 1 FROM sqlite_master WHERE name = 'rooms'").get()) {
    sql.exec(readFileSync(new URL("../drizzle/0000_rooms.sql", import.meta.url), "utf8"));
  }
  sql.exec(readFileSync(new URL("../drizzle/0001_combat.sql", import.meta.url), "utf8"));
  sql.exec(readFileSync(new URL("../drizzle/0002_party_hp.sql", import.meta.url), "utf8"));
  sql.exec(readFileSync(new URL("../drizzle/0003_party_resources.sql", import.meta.url), "utf8"));
  sql.exec(readFileSync(new URL("../drizzle/0006_journal.sql", import.meta.url), "utf8"));
  sql.exec(readFileSync(new URL("../drizzle/0007_map.sql", import.meta.url), "utf8"));
  sql.exec(readFileSync(new URL("../drizzle/0009_actions.sql", import.meta.url), "utf8"));
  if (!sql.prepare("SELECT 1 FROM pragma_table_info('map') WHERE name = 'terrain'").get()) sql.exec(readFileSync(new URL("../drizzle/0008_map_terrain.sql", import.meta.url), "utf8"));
  if (!sql.prepare("SELECT 1 FROM pragma_table_info('map') WHERE name = 'lights'").get()) sql.exec(readFileSync(new URL("../drizzle/0010_map_lights.sql", import.meta.url), "utf8"));
  if (!sql.prepare("SELECT 1 FROM pragma_table_info('party_hp') WHERE name = 'ac'").get()) sql.exec("ALTER TABLE party_hp ADD COLUMN ac INTEGER");
  if (!sql.prepare("SELECT 1 FROM pragma_table_info('rooms') WHERE name = 'last_active'").get()) {
    sql.exec(readFileSync(new URL("../drizzle/0004_room_activity.sql", import.meta.url), "utf8").replace(/--> statement-breakpoint/g, ""));
  }
  if (!sql.prepare("SELECT 1 FROM pragma_table_info('rooms') WHERE name = 'practice'").get()) {
    sql.exec(readFileSync(new URL("../drizzle/0005_room_practice.sql", import.meta.url), "utf8"));
  }

  function wrap(statement, bindings = []) {
    return {
      bind: (...values) => wrap(statement, values),
      all: () => ({ results: statement.all(...bindings) }),
      first: () => statement.get(...bindings),
      run: () => statement.run(...bindings)
    };
  }

  return {
    sql,
    prepare: query => wrap(sql.prepare(query)),
    batch(statements) {
      sql.exec("BEGIN");
      try {
        const results = statements.map(statement => statement.run());
        sql.exec("COMMIT");
        return results;
      } catch (error) {
        sql.exec("ROLLBACK");
        throw error;
      }
    }
  };
}
