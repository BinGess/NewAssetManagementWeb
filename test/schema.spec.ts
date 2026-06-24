import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Prisma domain schema", () => {
  const schemaPath = resolve(__dirname, "../prisma/schema.prisma");

  it("uses durable IDs, exact money, ownership, versioning and soft deletion", () => {
    const schema = readFileSync(schemaPath, "utf8");

    expect(schema).toMatch(/model User\s*{/);
    expect(schema).toMatch(/model RefreshToken\s*{/);
    expect(schema).toMatch(/model Asset\s*{/);
    expect(schema).toMatch(/id\s+String\s+@id @default\(uuid\(\)\) @db\.Uuid/);
    expect(schema).toMatch(/amount\s+Decimal\s+@db\.Decimal\(20, 4\)/);
    expect(schema).toMatch(/userId\s+String\s+@map\("user_id"\) @db\.Uuid/);
    expect(schema).toMatch(/version\s+Int\s+@default\(1\)/);
    expect(schema).toMatch(/deletedAt\s+DateTime\?\s+@map\("deleted_at"\)/);
  });
});
