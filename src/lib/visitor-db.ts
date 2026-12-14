import { ensureKiryusSchema, getKiryusSql } from "@/lib/postgres";

export async function queryVisits<T extends Record<string, unknown>>(statement: string, values: string[] = []) {
  await ensureKiryusSchema();
  let index = 0;
  const query = statement.replaceAll("?", () => "$" + ++index);
  return getKiryusSql().unsafe<T[]>(query, values);
}
