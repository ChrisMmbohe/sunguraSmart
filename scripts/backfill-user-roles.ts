import fs from "node:fs"
import path from "node:path"
import mongoose from "mongoose"
import { User } from "../database/models/User.model"
import { requireWriteConfirmation, describeDatabaseTarget } from "./script-safety"

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local")
  if (!fs.existsSync(envPath)) return
  for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith("#")) continue
    const separator = line.indexOf("=")
    if (separator < 1) continue
    const key = line.slice(0, separator).trim()
    let value = line.slice(separator + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) value = value.slice(1, -1)
    if (!process.env[key]) process.env[key] = value
  }
}

async function main() {
  loadEnvLocal()
  const mongoUri = process.env.MONGODB_URI
  if (!mongoUri) throw new Error("MONGODB_URI is not configured.")
  console.log(`Database target: ${describeDatabaseTarget(mongoUri)}`)
  requireWriteConfirmation("user role backfill", "all users")
  await mongoose.connect(mongoUri)
  const result = await User.updateMany(
    { role: { $exists: false } },
    { $set: { role: "farmer" } },
  )

  const allowlist = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)

  let promoted = 0
  if (allowlist.length > 0) {
    const promotedResult = await User.updateMany(
      { email: { $in: allowlist }, role: { $ne: "super_admin" } },
      { $set: { role: "super_admin" } },
    )
    promoted = promotedResult.modifiedCount
  }

  console.log(`Backfilled ${result.modifiedCount} user roles; promoted ${promoted} allowlisted users.`)
  await mongoose.disconnect()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
